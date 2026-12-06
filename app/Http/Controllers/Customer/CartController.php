<?php

namespace App\Http\Controllers\Customer;

use App\Http\Controllers\Controller;
use App\Models\Cart;
use App\Models\Product;
use App\Models\Material;
use App\Services\CustomizationPricingService;
use App\Services\MaterialCalculationService;
use App\Services\OrderMaterialService; // <--- NEW
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class CartController extends Controller
{
    protected CustomizationPricingService $pricingService;
    protected OrderMaterialService $orderMaterialService; // <--- NEW

   public function __construct()
{
    // Pricing still uses the legacy MaterialCalculationService.
    $pricingCalculator = new MaterialCalculationService();
    $this->pricingService = new CustomizationPricingService($pricingCalculator);

    // Order deduction uses the new MaterialRequirementCalculator internally.
    // Passing nothing lets OrderMaterialService create its own instance.
    $this->orderMaterialService = new OrderMaterialService();
}

    // ─────────────────────────────────────────────────────────────
    // INDEX — shows cart + total (reads stored breakdown JSON)
    // ─────────────────────────────────────────────────────────────
  public function index()
{
    $cartItems = $this->getCartItems();
    $cartItems->load([
        'product.images',
        'product.parts.designs',
        'product.finishMaterial',
        'variant.images',
    ]);
    $cartItems = $cartItems->filter(fn ($item) => $item->product !== null);

    foreach ($cartItems as $item) {
        // ── Finish label ──
        $finishOption = $item->customization_data['finish_option'] ?? 'ordinary';
        if ($finishOption === 'standard') {
            $finishMat = $item->product->finishMaterial?->name ?? 'Varnish';
            $item->finish_name = "Standard ($finishMat)";
        } else {
            $item->finish_name = "Ordinary (No varnish)";
        }

        // ── Breakdown fields ──
        $stored = $item->customization_breakdown ?? [];
        $item->customization_breakdown = $stored['rows'] ?? null;
        $item->finish_surcharge        = (float) ($stored['finish_surcharge'] ?? 0);
        $item->design_surcharge        = (float) ($stored['design_surcharge'] ?? 0);
        $item->design_labor_surcharge  = (float) ($stored['design_labor_surcharge'] ?? 0);
        $item->material_cost_standard  = (float) ($stored['material_cost_standard'] ?? 0);
        $item->material_cost_custom    = (float) ($stored['material_cost_custom'] ?? 0);
        $item->material_cost_diff      = (float) ($stored['material_cost_diff'] ?? 0);
        $item->markup_percent          = (float) ($stored['markup_percent'] ?? 0);

        // Dimension surcharge — prefer stored value; derive for legacy rows
        $storedDimension = (float) ($stored['dimension_surcharge'] ?? 0);
        if ($storedDimension <= 0 && ($item->customization_surcharge ?? 0) > 0) {
            $derived = (float) $item->customization_surcharge
                - (float) ($stored['finish_surcharge'] ?? 0)
                - (float) ($stored['design_surcharge'] ?? 0)
                - (float) ($stored['design_labor_surcharge'] ?? 0);
            $storedDimension = max(0, $derived);
        }
        $item->dimension_surcharge = $storedDimension;

        // ── Price info (wood vs. labor as separate lines) ──
        $productBasePrice = (float) ($item->variant?->price ?? $item->product->price);
        $laborCost        = (float) ($item->product->labor_cost ?? 0);

        $item->variant_base_price = $productBasePrice;
        $item->labor_cost         = $laborCost;
        $item->base_price         = $productBasePrice + $laborCost;
        $item->variant_name       = $item->variant?->name;
        $item->variant_slug       = $item->variant?->slug;
        $item->variant_images     = $item->variant?->images ?? [];
        $item->display_image_path = $item->variant?->primary_image
            ?? $item->product->images->first()?->path
            ?? null;

        // ── NEW (Phase 1): approval fields for the customer cart UI ──
        $item->customization_status = $item->customization_status ?? 'not_required';
        $item->rejection_reason     = $item->rejection_reason;
        $item->reviewed_at_display  = $item->reviewed_at
            ? $item->reviewed_at->toDateTimeString()
            : null;
    }

    $total = $cartItems->sum(function ($item) {
        $unit = (float) ($item->variant?->price ?? $item->product->price)
              + (float) ($item->product->labor_cost ?? 0);
        return $unit * $item->quantity + (float) ($item->customization_surcharge ?? 0);
    });

    return Inertia::render('Customer/Cart/CartIndex', [
        'cartItems' => $cartItems->values()->toArray(),
        'total'     => (float) $total,
    ]);
}





    // ─────────────────────────────────────────────────────────────
    // STORE — legacy direct-order creation (no PayMongo)
    // ─────────────────────────────────────────────────────────────


        /**
     * PLACE ORDER (legacy direct-order path, no PayMongo)
     * 1. Read the selected cart item IDs from the request.
     * 2. Fetch the user's cart and keep only the selected items.
     * 3. (Product stock check is skipped — made-to-order model.)
     * 4. Compute subtotal + customization surcharge + delivery fee = total.
     * 5. In a DB transaction:
     *      - Create the Order row,
     *      - Create each OrderItem snapshotting price, customization data/breakdown, labor,
     *      - Deduct RAW MATERIALS via OrderMaterialService (not product stock),
     *      - Delete the purchased cart items.
     * Then redirect to the customer's orders page.
     */
public function store(Request $request)
{
    // 1. Get selected IDs
    $selectedIds = $request->input('selected_ids', []);
    if (is_string($selectedIds)) {
        $selectedIds = $selectedIds ? explode(',', $selectedIds) : [];
    }

    // 2. Retrieve cart items
    $cartItems = $this->getCartItems();
    $cartItems->load('product');

    if (!empty($selectedIds)) {
        $cartItems = $cartItems->filter(function ($item) use ($selectedIds) {
            return in_array($item->id, $selectedIds);
        });
    }

    if ($cartItems->isEmpty()) {
        return back()->withErrors(['error' => 'No items selected for purchase.']);
    }

    // ── NEW (Phase 1): approval gate ──
    // Nothing can proceed to checkout while any selected item is
    // pending admin review or has been rejected.
    $blockedPending  = $cartItems->where('customization_status', 'pending');
    $blockedRejected = $cartItems->where('customization_status', 'rejected');

    if ($blockedPending->isNotEmpty() || $blockedRejected->isNotEmpty()) {
        $parts = [];
        if ($blockedPending->isNotEmpty()) {
            $parts[] = $blockedPending->count()
                . ' item(s) awaiting admin approval';
        }
        if ($blockedRejected->isNotEmpty()) {
            $parts[] = $blockedRejected->count()
                . ' item(s) rejected — please edit or remove';
        }

        Log::info('[CART STORE] Checkout blocked by approval gate', [
            'user_id'            => Auth::id(),
            'session_id'         => session()->getId(),
            'pending_count'      => $blockedPending->count(),
            'rejected_count'     => $blockedRejected->count(),
            'blocked_cart_ids'   => $cartItems
                ->whereIn('customization_status', ['pending', 'rejected'])
                ->pluck('id')
                ->toArray(),
        ]);

        return back()->withErrors([
            'error' => 'Cannot checkout yet: ' . implode('; ', $parts) . '.',
        ]);
    }

    // 3. Compute totals
    $subtotal = $cartItems->sum(function ($item) {
        $unit = (float) ($item->variant?->price ?? $item->product->price)
              + (float) ($item->product->labor_cost ?? 0);
        return $unit * $item->quantity;
    });

    $customizationSurcharge = $cartItems->sum(function ($item) {
        return (float) ($item->customization_surcharge ?? 0);
    });

    $deliveryFee = 100;
    $total = $subtotal + $customizationSurcharge + $deliveryFee;

    // 4. Create order + order items inside a transaction
    $order = null;

    DB::transaction(function () use ($cartItems, $total, $deliveryFee, $subtotal, $customizationSurcharge, &$order) {
        $order = \App\Models\Order::create([
            'user_id'        => Auth::id(),
            'order_number'   => \App\Models\Order::generateOrderNumber(),
            'total'          => $total,
            'status'         => 'pending',
            'payment_status' => 'pending',
            'delivery_fee'   => $deliveryFee,
        ]);

        Log::info('[CART STORE] Order created', [
            'order_id'                => $order->id,
            'subtotal'                => $subtotal,
            'customization_surcharge' => $customizationSurcharge,
            'delivery_fee'            => $deliveryFee,
            'total'                   => $total,
        ]);

        // Create Order Items
        foreach ($cartItems as $item) {
            $unit = (float) ($item->variant?->price ?? $item->product->price)
                  + (float) ($item->product->labor_cost ?? 0);

            $order->items()->create([
                'product_id'              => $item->product_id,
                'variant_id'              => $item->variant_id,
                'quantity'                => $item->quantity,
                'price'                   => $unit,
                'customization_surcharge' => (float) ($item->customization_surcharge ?? 0),
                'customization_breakdown' => $item->customization_breakdown,
                'customization_data'      => $item->customization_data,
                'labor_cost'              => (float) ($item->product->labor_cost ?? 0),
                'labor_status'            => 'pending',
                'finish_option'           => $item->customization_data['finish_option'] ?? 'ordinary',
                'preview_image_path'      => $item->preview_image_path,
            ]);
        }

        // Deduct raw materials (made-to-order model)
        $this->orderMaterialService->deductForOrder($order);

        // Delete purchased items from cart
        $cartItemIds = $cartItems->pluck('id')->toArray();
        Cart::whereIn('id', $cartItemIds)
            ->where('user_id', Auth::id())
            ->delete();
    });

    return redirect()->route('customer.orders.index')
        ->with('success', 'Order placed successfully!');
}




public function edit(Cart $cart)
{
    $this->authorizeCartItem($cart);

    $product = Product::where('id', $cart->product_id)
        ->with([
            'category',
            'images' => fn ($q) => $q->whereNull('variant_id')->orderBy('sort_order'),
            'parts'  => fn ($q) => $q->orderBy('sort_order'),
            'parts.designs' => fn ($q) => $q->where('is_active', true)->orderBy('sort_order'),
            'variants' => fn ($q) => $q->where('is_active', true)->orderBy('sort_order'),
            'variants.images',
            'finishMaterial',
        ])
        ->firstOrFail();

    return Inertia::render('Customer/Shop/Show', [
        'product'  => $product,
        'units'    => $this->unitProps(),
        'cartItem' => [
            'id'                      => $cart->id,
            'variant_id'              => $cart->variant_id,
            'quantity'                => $cart->quantity,
            'customization_data'      => $cart->customization_data ?? [],
            'customization_surcharge' => (float) ($cart->customization_surcharge ?? 0),
        ],
    ]);
}




    /**
     * UPDATE CUSTOMIZATION
     * Authorizes the cart item, validates the new quantity / variant / customization,
     * recomputes the surcharge + breakdown via computePricing(), then saves all
     * of that back onto the cart row.
     */

public function updateCustomization(Request $request, Cart $cart)
{
    $this->authorizeCartItem($cart);

    $validated = $request->validate([
        'quantity'      => 'required|integer|min:1',
        'variant_id'    => 'required|exists:product_variants,id',
        'customization' => 'nullable|array',
    ]);

    if ($request->hasFile('preview_image')) {
        $request->validate(['preview_image' => 'image|max:10240']);
    }
    $previewPath = null;
    if ($request->hasFile('preview_image')) {
        $previewPath = $request->file('preview_image')->store('cart-previews', 'public');
    }

    $product = $cart->product;
    if (!$product) {
        return back()->withErrors(['error' => 'Product no longer available.']);
    }

    $customization = $validated['customization'] ?? [];
    $pricing       = $this->computePricing($product, $customization, $validated['quantity']);

    $updateData = [
        'quantity'                => $validated['quantity'],
        'variant_id'              => $validated['variant_id'],
        'customization_data'      => $customization,
        'customization_surcharge' => $pricing['surcharge'],
        'customization_breakdown' => $pricing['breakdown'],
    ];

    // ── NEW: status re-evaluation on edit ──
    $newInitialStatus = $this->determineInitialStatus($product, $customization);

    if ($cart->customization_status === 'approved' || $cart->customization_status === 'rejected') {
        // Quantity-only edit → keep status. Spec edit → reset.
        if ($this->specChangedAfterApproval(
            $product,
            $customization,
            $validated['variant_id'],
            $cart->approved_snapshot
        )) {
            $updateData['customization_status'] = $newInitialStatus;
            $updateData['approved_snapshot']    = null;
            $updateData['reviewed_at']          = null;
            $updateData['reviewed_by']          = null;
            $updateData['rejection_reason']     = null;
        }
    } elseif ($cart->customization_status === 'not_required' && $newInitialStatus !== 'not_required') {
        // Switched from Standard/non-customizable to Ordinary → must queue
        $updateData['customization_status'] = $newInitialStatus;
    } elseif ($cart->customization_status === 'pending' && $newInitialStatus === 'not_required') {
        // Switched back to Standard/non-customizable → no queue needed
        $updateData['customization_status'] = 'not_required';
    }

    if ($previewPath) {
        if ($cart->preview_image_path) {
            \Illuminate\Support\Facades\Storage::disk('public')
                ->delete($cart->preview_image_path);
        }
        $updateData['preview_image_path'] = $previewPath;
    }

    $cart->update($updateData);

    return redirect()
        ->route('customer.cart.index')
        ->with('success', 'Cart item updated.');
}


    // ─────────────────────────────────────────────────────────────
    // ADD — main entry point from product page
    // ─────────────────────────────────────────────────────────────


        /**
     * ADD TO CART (main entry point from product page)
     * Parses the raw JSON payload (or falls back to $request->all()),
     * validates the input, checks product stock, then:
     *   - If the same product + variant + customization already exists for this
     *     user/session → increment its quantity and recompute pricing.
     *   - Otherwise → create a new cart row with the computed surcharge + breakdown.
     * Guest users are keyed by session_id; logged-in users by user_id.
     */
    /**
 * ADD TO CART (main entry point from product page)
 * Parses the raw JSON payload (or falls back to $request->all()),
 * validates the input, checks product stock, then:
 *   - If the same product + variant + customization already exists for this
 *     user/session → increment its quantity and recompute pricing.
 *   - Otherwise → create a new cart row with the computed surcharge + breakdown.
 * Guest users are keyed by session_id; logged-in users by user_id.
 *
 * NEW: also accepts an optional `preview_image` file (composite PNG) and
 * stores its path on the cart row.
 */
/**
 * ADD TO CART (main entry point from product page)
 *
 * Parses the raw JSON payload (or falls back to $request->all()), validates,
 * checks stock, computes pricing, and either increments an existing matching
 * cart row or creates a new one.
 *
 * Phase 1 approval-workflow additions:
 *   - Determines the initial approval status based on finish option:
 *       Standard / non-customizable → 'not_required'
 *       Ordinary customized         → 'pending'
 *   - When an existing row is incremented, re-evaluates the status if the
 *     incoming payload changed the SPEC (design, dimension, finish, wood).
 *     Quantity-only changes preserve an existing 'approved' status.
 *   - Accepts an optional `preview_image` upload (composite PNG) and stores
 *     its path on the cart row.
 */
public function add(Request $request)
{
    // ── Log raw body safely. Multipart requests (with files) skip it. ──
    $rawContent  = $request->getContent();
    $contentType = $request->header('Content-Type', '');
    $isMultipart = str_starts_with($contentType, 'multipart/');

    if ($isMultipart) {
        Log::info('[CART ADD] Multipart request (file upload) — raw body not logged');
        $data = $request->all();
    } else {
        $rawPreview = strlen($rawContent) > 500
            ? substr($rawContent, 0, 500) . '...[truncated]'
            : $rawContent;
        Log::info('Raw request content:', ['raw' => $rawPreview]);

        $decoded = json_decode($rawContent, true);
        if (json_last_error() === JSON_ERROR_NONE && is_array($decoded)) {
            Log::info('Decoded JSON payload:', $decoded);
            $data = $decoded;
        } else {
            $data = $request->all();
            Log::info('Fallback to $request->all():', $data);
        }
    }

    $validator = validator($data, [
        'product_id'    => 'required|exists:products,id',
        'quantity'      => 'required|integer|min:1',
        'customization' => 'nullable',
        'variant_id'    => 'nullable|exists:product_variants,id',
    ]);

    if ($validator->fails()) {
        Log::error('Validation failed:', $validator->errors()->toArray());
        return back()->withErrors($validator->errors())->withInput();
    }

    $validated = $validator->validated();

    // ── Composite preview upload (optional) ──
    if ($request->hasFile('preview_image')) {
        $request->validate(['preview_image' => 'image|max:10240']);
    }
    $previewPath = null;
    if ($request->hasFile('preview_image')) {
        $previewPath = $request->file('preview_image')->store('cart-previews', 'public');
    }

    $product = Product::find($validated['product_id']);

    if ($product->stock_quantity < $validated['quantity']) {
        Log::info('[CART] Ordering beyond current stock — will make to order', [
            'product_id'         => $product->id,
            'requested_quantity' => $validated['quantity'],
            'current_stock'      => $product->stock_quantity,
        ]);
    }

    $userId    = Auth::id();
    $sessionId = session()->getId();

    $customization = $validated['customization'] ?? [];
    if (is_object($customization)) {
        $customization = (array) $customization;
    }
    $customizationJson = json_encode($customization);

    $variantId = $validated['variant_id'] ?? null;

    // ── Approval: initial status for THIS payload ──
    $initialStatus = $this->determineInitialStatus($product, $customization);

    $cartItem = Cart::where('product_id', $validated['product_id'])
        ->where('customization_data', $customizationJson)
        ->where('variant_id', $variantId)
        ->when($userId, function ($query) use ($userId) {
            return $query->where('user_id', $userId);
        }, function ($query) use ($sessionId) {
            return $query->where('session_id', $sessionId);
        })
        ->first();

    if ($cartItem) {
        $cartItem->quantity += $validated['quantity'];

        $pricing = $this->computePricing($product, $customization, $cartItem->quantity);
        $cartItem->customization_surcharge = $pricing['surcharge'];
        $cartItem->customization_breakdown = $pricing['breakdown'];

        // ── Approval: re-evaluate status on increment ──
        if (in_array($cartItem->customization_status, ['approved', 'rejected'], true)) {
            if ($this->specChangedAfterApproval(
                $product,
                $customization,
                $variantId,
                $cartItem->approved_snapshot
            )) {
                $cartItem->customization_status = $initialStatus;
                $cartItem->approved_snapshot    = null;
                $cartItem->reviewed_at          = null;
                $cartItem->reviewed_by          = null;
                $cartItem->rejection_reason     = null;
            }
        } elseif ($cartItem->customization_status === 'not_required'
            && $initialStatus !== 'not_required') {
            // Same row, but spec now requires approval (finish flipped)
            $cartItem->customization_status = $initialStatus;
        }

        // Refresh the composite if the customer uploaded a new one.
        if ($previewPath) {
            if ($cartItem->preview_image_path) {
                \Illuminate\Support\Facades\Storage::disk('public')
                    ->delete($cartItem->preview_image_path);
            }
            $cartItem->preview_image_path = $previewPath;
        }

        $cartItem->save();

        Log::info('Updated existing cart item', [
            'cart_id'             => $cartItem->id,
            'variant_id'          => $variantId,
            'new_quantity'        => $cartItem->quantity,
            'surcharge'           => $cartItem->customization_surcharge,
            'preview_image_path'  => $cartItem->preview_image_path,
            'customization_status'=> $cartItem->customization_status,
        ]);
    } else {
        $pricing = $this->computePricing($product, $customization, $validated['quantity']);

        Cart::create([
            'user_id'                 => $userId,
            'session_id'              => $userId ? null : $sessionId,
            'product_id'              => $validated['product_id'],
            'variant_id'              => $variantId,
            'quantity'                => $validated['quantity'],
            'customization_data'      => $customization,
            'customization_surcharge' => $pricing['surcharge'],
            'customization_breakdown' => $pricing['breakdown'],
            'preview_image_path'      => $previewPath,
            'customization_status'    => $initialStatus,   // ← Phase 1
        ]);

        Log::info('Created new cart item', [
            'variant_id'          => $variantId,
            'surcharge'           => $pricing['surcharge'],
            'preview_image_path'  => $previewPath,
            'customization_status'=> $initialStatus,
        ]);
    }

    return redirect()->back()->with('success', 'Product added to cart!');
}




    // ─────────────────────────────────────────────────────────────
    // UPDATE — quantity change
    // ─────────────────────────────────────────────────────────────
    public function update(Request $request)
    {
        $validated = $request->validate([
            'cart_id'  => 'required|exists:carts,id',
            'quantity' => 'required|integer|min:0',
        ]);

        $cartItem = $this->getCartItem($validated['cart_id']);
        if (!$cartItem) {
            return back()->withErrors(['error' => 'Cart item not found.']);
        }

        if ($validated['quantity'] <= 0) {
            $cartItem->delete();
        } else {
            $cartItem->quantity = $validated['quantity'];

            $product = $cartItem->product;
            if ($product && $product->is_customizable && !empty($cartItem->customization_data)) {
                $pricing = $this->computePricing(
                    $product,
                    $cartItem->customization_data,
                    $validated['quantity']
                );
                $cartItem->customization_surcharge = $pricing['surcharge'];
                $cartItem->customization_breakdown = $pricing['breakdown'];
            }

            $cartItem->save();
        }

        return redirect()->route('customer.cart.index')->with('success', 'Cart updated.');
    }

    // ─────────────────────────────────────────────────────────────
    // REMOVE
    // ─────────────────────────────────────────────────────────────
    public function remove(Request $request)
    {
        $validated = $request->validate([
            'cart_id' => 'required|exists:carts,id',
        ]);

        $cartItem = $this->getCartItem($validated['cart_id']);
        if ($cartItem) {
            $cartItem->delete();
        }

        return redirect()->route('customer.cart.index')->with('success', 'Item removed.');
    }

    // ─────────────────────────────────────────────────────────────
    // QUICK ADD — from product card
    // ─────────────────────────────────────────────────────────────


        /**
     * QUICK ADD
     * Same logic as add() but without the manual JSON parsing — used when
     * clicking "Add to cart" from a product card. Validates, checks stock,
     * then either increments an existing matching cart row or creates a new one.
     */
    public function quickAdd(Request $request)
    {
        $validated = $request->validate([
            'product_id'    => 'required|exists:products,id',
            'quantity'      => 'required|integer|min:1',
            'customization' => 'nullable|array',
            'variant_id'    => 'nullable|exists:product_variants,id',
        ]);

              $product = Product::find($validated['product_id']);

        // Phase 3: stock cap removed — made-to-order is allowed.
        if ($product->stock_quantity < $validated['quantity']) {
            Log::info('[CART] Ordering beyond current stock (quick add)', [
                'product_id'         => $product->id,
                'requested_quantity' => $validated['quantity'],
                'current_stock'      => $product->stock_quantity,
            ]);
        }

        $userId        = Auth::id();
        $sessionId     = session()->getId();
        $customization = $validated['customization'] ?? [];
        $variantId     = $validated['variant_id'] ?? null;

        $cartItem = Cart::where('product_id', $validated['product_id'])
            ->where('customization_data', json_encode($customization))
            ->where('variant_id', $variantId)
            ->when($userId, function ($query) use ($userId) {
                return $query->where('user_id', $userId);
            }, function ($query) use ($sessionId) {
                return $query->where('session_id', $sessionId);
            })
            ->first();

        if ($cartItem) {
            $cartItem->quantity += $validated['quantity'];

            $pricing = $this->computePricing($product, $customization, $cartItem->quantity);
            $cartItem->customization_surcharge = $pricing['surcharge'];
            $cartItem->customization_breakdown = $pricing['breakdown'];

            $cartItem->save();
        } else {
            $pricing = $this->computePricing($product, $customization, $validated['quantity']);

            Cart::create([
                'user_id'                 => $userId,
                'session_id'              => $userId ? null : $sessionId,
                'product_id'              => $validated['product_id'],
                'variant_id'              => $variantId,
                'quantity'                => $validated['quantity'],
                'customization_data'      => $customization,
                'customization_surcharge' => $pricing['surcharge'],
                'customization_breakdown' => $pricing['breakdown'],
            ]);
        }

        return back()->with('success', 'Product added to cart!');
    }

    // ─────────────────────────────────────────────────────────────
    // HELPERS
    // ─────────────────────────────────────────────────────────────

        /**
     * GET CURRENT CART ITEMS
     * Returns all cart rows for the current user, or (for guests) the current
     * session. Only includes items whose product still exists.
     */
    private function getCartItems()
    {
        $userId    = Auth::id();
        $sessionId = session()->getId();

        $query = Cart::with(['product', 'variant.images'])
            ->whereHas('product')
            ->when($userId, function ($query) use ($userId) {
                return $query->where('user_id', $userId);
            }, function ($query) use ($sessionId) {
                return $query->where('session_id', $sessionId);
            });

        return $query->get();
    }

    private function getCartItem($id)
    {
        $userId    = Auth::id();
        $sessionId = session()->getId();

        return Cart::where('id', $id)
            ->when($userId, function ($q) use ($userId) {
                return $q->where('user_id', $userId);
            }, function ($q) use ($sessionId) {
                return $q->where('session_id', $sessionId);
            })
            ->first();
    }

    /**
     * Compute pricing (surcharge + breakdown snapshot) for a product.
     */



        /**
     * COMPUTE PRICING
     * Central pricing routine — returns ['surcharge' => float, 'breakdown' => array|null].
     *
     * Non-customizable products → zero surcharge, no breakdown.
     * Customizable products:
     *   1. Get the dimension surcharge from CustomizationPricingService
     *      (which uses MaterialCalculationService under the hood).
     *   2. Add the finish surcharge (product.standard_finish_surcharge)
     *      when finish_option === 'standard'.
     *   3. Add design surcharges for any non-default design picked per part.
     *   4. Merge everything into a breakdown snapshot that gets stored on the
     *      cart row and later copied to the order item.
     *
     * Any exception → log + fall back to zero surcharge so adding to cart
     * never hard-fails on a pricing bug.
     */
  private function computePricing(Product $product, array $customization, int $quantity): array
{
    if (!$product->is_customizable) {
        return ['surcharge' => 0.0, 'breakdown' => null];
    }

    $partsData = !empty($customization['parts'])
        ? $customization['parts']
        : $customization;

    $product->loadMissing(['parts.designs', 'materials']);

    try {
        // ── 1. Material-based dimension surcharge ──
        $result = $this->pricingService->calculateSurcharge($product, $partsData, $quantity);
        $materialBasedSurcharge = (float) ($result['surcharge'] ?? 0);

        // ── 2. Per-inch dimension surcharge ──
        $perInchSurcharge = 0;
        if (is_array($partsData)) {
            foreach ($partsData as $partId => $partData) {
                $part = $product->parts->firstWhere('id', $partId);
                if (!$part || !$part->is_customizable) continue;

                $fields     = is_array($part->dimension_fields)  ? $part->dimension_fields  : [];
                $pricingMap = is_array($part->dimension_pricing) ? $part->dimension_pricing : [];

                foreach ($fields as $field) {
                    $std  = (float) ($part->{"standard_{$field}"} ?? 0);
                    $cur  = (float) ($partData[$field]           ?? $std);
                    $rate = (float) ($pricingMap[$field]         ?? 0);

                    if ($cur > $std && $rate > 0) {
                        $perInchSurcharge += ($cur - $std) * $rate;
                    }
                }
            }
        }

        // ── 3. Take the larger (never undercharge) ──
        $dimensionSurcharge = max($materialBasedSurcharge, $perInchSurcharge);

        // ── 4. Finish surcharge ──
        $finishOption    = $customization['finish_option'] ?? 'ordinary';
        $finishSurcharge = 0;
        if ($finishOption === 'standard') {
            $finishSurcharge = (float) ($product->standard_finish_surcharge ?? 0);
        }

        // ── 5. Design + design labor ──
        $designSurcharge      = 0;
        $designLaborSurcharge = 0;

        if (is_array($partsData)) {
            foreach ($partsData as $partId => $data) {
                if (empty($data['design_id'])) continue;

                $part = $product->parts->firstWhere('id', $partId);
                if (!$part) continue;

                $design = $part->designs->firstWhere('id', $data['design_id']);
                if (!$design || $design->is_default) continue;

                $designSurcharge      += (float) $design->additional_cost;
                $designLaborSurcharge += (float) ($design->additional_labor_cost ?? 0);
            }
        }

        // ── 5b. NEW: Standard-mode hardening ──
        // Standard build = fixed. Never charge for dimension / design changes,
        // even if the request payload contains them (defense in depth).
        if ($finishOption === 'standard') {
            $dimensionSurcharge   = 0;
            $designSurcharge      = 0;
            $designLaborSurcharge = 0;
        }

        $totalSurcharge = $dimensionSurcharge
            + $finishSurcharge
            + $designSurcharge
            + $designLaborSurcharge;

        return [
            'surcharge' => $totalSurcharge,
            'breakdown' => [
                'rows'                    => $result['breakdown'] ?? [],
                'standard_dimensions'     => $result['standard_dimensions'] ?? null,
                'markup_percent'          => $result['markup_percent'] ?? 0,
                'material_cost_standard'  => $result['material_cost_standard'] ?? 0,
                'material_cost_custom'    => $result['material_cost_custom'] ?? 0,
                'material_cost_diff'      => $result['material_cost_diff'] ?? 0,
                'dimension_surcharge'     => $dimensionSurcharge,
                'finish_surcharge'        => $finishSurcharge,
                'design_surcharge'        => $designSurcharge,
                'design_labor_surcharge'  => $designLaborSurcharge,
            ],
        ];
    } catch (\Exception $e) {
        Log::error('[CART PRICING] Failed', [
            'product_id' => $product->id,
            'error'      => $e->getMessage(),
        ]);
        return ['surcharge' => 0.0, 'breakdown' => null];
    }
}


    private function authorizeCartItem(Cart $cart): void
{
    $userId = Auth::id();

    if ($cart->user_id !== null) {
        abort_unless((int) $cart->user_id === (int) $userId, 403);
    } else {
        abort_unless($cart->session_id === session()->getId(), 403);
    }
}

private function unitProps(): array
{
    return [
        'dimension'      => config('units.dimension'),
        'dimensionShort' => config('units.dimension_short'),
        'dimensionLabel' => config('units.dimension_label'),
    ];
}



/**
 * Build the approval snapshot for a cart item. Captures only the "spec"
 * dimensions of the customization (design IDs, dimension values, finish,
 * variant) — NOT quantity. Used to detect whether a customer's edit
 * changed what the admin approved.
 */
private function buildApprovalSnapshot(Product $product, array $customization, ?int $variantId): array
{
    $product->loadMissing('parts');

    $spec = [];
    foreach ($product->parts ?? [] as $part) {
        $partData = $customization[$part->id] ?? [];
        $entry = ['design_id' => (int) ($partData['design_id'] ?? 0)];
        foreach ($part->dimension_fields ?? [] as $field) {
            $entry[$field] = (float) ($partData[$field] ?? 0);
        }
        $spec[(string) $part->id] = $entry;
    }

    return [
        'variant_id'    => $variantId,
        'finish_option' => $customization['finish_option'] ?? 'ordinary',
        'parts'         => $spec,
    ];
}

/**
 * Determine the initial approval status when a customer adds to cart.
 * - Non-customizable products → not_required
 * - Standard finish           → not_required
 * - Ordinary finish           → pending
 */
private function determineInitialStatus(Product $product, array $customization): string
{
    if (!$product->is_customizable) {
        return 'not_required';
    }

    $finish = $customization['finish_option'] ?? 'ordinary';
    return $finish === 'standard' ? 'not_required' : 'pending';
}

/**
 * Has the customer changed the spec (design, dimensions, finish, or wood)
 * compared to what was approved? Quantity is not part of the snapshot.
 */
private function specChangedAfterApproval(
    Product $product,
    array $currentCustomization,
    ?int $currentVariantId,
    ?array $approvedSnapshot
): bool {
    if ($approvedSnapshot === null) {
        return true; // no snapshot → treat as a fresh change
    }
    $current = $this->buildApprovalSnapshot($product, $currentCustomization, $currentVariantId);
    return $current != $approvedSnapshot;   // loose compare tolerates int/string
}
}




