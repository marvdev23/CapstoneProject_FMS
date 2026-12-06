<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Cart;
use App\Services\NotificationService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;

class CustomizationApprovalController extends Controller
{
    public function __construct(
        protected NotificationService $notifier
    ) {}

    public function index()
    {
        $pending = Cart::with([
            'product.images',
            'product.parts.designs',
            'product.finishMaterial',
            'variant.material',
            'variant.images',
            'user',
        ])
            ->where('customization_status', 'pending')
            ->orderBy('created_at', 'asc')
            ->get();

        $recentlyReviewed = Cart::with([
            'product.images',
            'product.parts.designs',
            'product.finishMaterial',
            'variant.material',
            'variant.images',
            'user',
            'reviewedBy',
        ])
            ->whereIn('customization_status', ['approved', 'rejected'])
            ->where('reviewed_at', '>=', now()->subDays(14))
            ->orderBy('reviewed_at', 'desc')
            ->limit(30)
            ->get();

        return Inertia::render('Admin/CustomizationApprovals/Index', [
            'pending'          => $this->shapeItems($pending),
            'recentlyReviewed' => $this->shapeItems($recentlyReviewed),
            'counts' => [
                'pending'  => $pending->count(),
                'approved' => Cart::where('customization_status', 'approved')->count(),
                'rejected' => Cart::where('customization_status', 'rejected')->count(),
            ],
        ]);
    }

    public function pendingCount() { return response()->json([ 'count' => (int) Cart::where('customization_status', 'pending')->count(), ]); }

    public function approve(Cart $cart)
    {
        abort_unless(
            $cart->customization_status === 'pending',
            422,
            'This item is not pending approval.'
        );

        $cart->load('product.parts');

        $cart->update([
            'customization_status' => 'approved',
            'approved_snapshot'    => $this->buildSnapshot($cart),
            'reviewed_at'          => now(),
            'reviewed_by'          => Auth::id(),
            'rejection_reason'     => null,
        ]);

        // ── Notify the customer ──
        $this->notifier->notifyCustomizationApproved($cart);

        Log::info('[APPROVAL] Cart item approved', [
            'cart_id'    => $cart->id,
            'product_id' => $cart->product_id,
            'admin_id'   => Auth::id(),
        ]);

        return back()->with('success', 'Customization approved.');
    }

    public function reject(Request $request, Cart $cart)
    {
        abort_unless(
            $cart->customization_status === 'pending',
            422,
            'This item is not pending approval.'
        );

        $validated = $request->validate([
            'rejection_reason' => 'required|string|min:3|max:500',
        ]);

        $cart->update([
            'customization_status' => 'rejected',
            'rejection_reason'     => $validated['rejection_reason'],
            'reviewed_at'          => now(),
            'reviewed_by'          => Auth::id(),
            'approved_snapshot'    => null,
        ]);

        // ── Notify the customer ──
        $this->notifier->notifyCustomizationRejected($cart, $validated['rejection_reason']);

        Log::info('[APPROVAL] Cart item rejected', [
            'cart_id'    => $cart->id,
            'product_id' => $cart->product_id,
            'admin_id'   => Auth::id(),
            'reason'     => $validated['rejection_reason'],
        ]);

        return back()->with('success', 'Customization rejected.');
    }

    /* ───────────────────────────────────────────────────────────
     *  HELPERS (unchanged)
     * ─────────────────────────────────────────────────────────── */

    private function buildSnapshot(Cart $cart): array
    {
        $customization = $cart->customization_data ?? [];
        $spec = [];

        foreach ($cart->product->parts ?? [] as $part) {
            $partData = $customization[$part->id] ?? [];
            $entry    = ['design_id' => (int) ($partData['design_id'] ?? 0)];

            foreach ($part->dimension_fields ?? [] as $field) {
                $entry[$field] = (float) ($partData[$field] ?? 0);
            }
            $spec[(string) $part->id] = $entry;
        }

        return [
            'variant_id'    => $cart->variant_id,
            'finish_option' => $customization['finish_option'] ?? 'ordinary',
            'parts'         => $spec,
        ];
    }

    private function shapeItems($carts)
    {
        return $carts->map(function (Cart $cart) {
            $product       = $cart->product;
            $variant       = $cart->variant;
            $customization = $cart->customization_data ?? [];
            $finishOption  = $customization['finish_option'] ?? 'ordinary';
            $quantity      = (int) $cart->quantity;

            $dimensionSurchargePerUnit = 0.0;
            $designSurchargePerUnit    = 0.0;
            $designLaborPerUnit        = 0.0;
            $changedFieldCount         = 0;
            $partsWithChanges          = 0;

            $parts = [];
            foreach ($product->parts ?? [] as $part) {
                $partData = $customization[$part->id] ?? [];
                $pricing  = is_array($part->dimension_pricing) ? $part->dimension_pricing : [];
                $bounds   = is_array($part->dimension_bounds) ? $part->dimension_bounds : [];

                $design = !empty($partData['design_id'])
                    ? $part->designs->firstWhere('id', (int) $partData['design_id'])
                    : null;

                if (!$design) {
                    $design = $part->designs->firstWhere('is_default', true)
                        ?? $part->designs->first();
                }

                $dims        = [];
                $partChanged = false;
                foreach ($part->dimension_fields ?? [] as $field) {
                    $std          = (float) ($part["standard_{$field}"] ?? 0);
                    $cur          = (float) ($partData[$field] ?? $std);
                    $pricePerInch = (float) ($pricing[$field] ?? 0);
                    $delta        = $cur - $std;
                    $changed      = abs($delta) > 0.001;
                    $surcharge    = $changed ? abs($delta) * $pricePerInch : 0.0;

                    if ($changed) {
                        $changedFieldCount++;
                        $partChanged = true;
                        $dimensionSurchargePerUnit += $surcharge;
                    }

                    $dims[] = [
                        'field'          => $field,
                        'label'          => ucfirst($field),
                        'standard'       => $std,
                        'current'        => $cur,
                        'delta'          => round($delta, 4),
                        'changed'        => $changed,
                        'price_per_inch' => $pricePerInch,
                        'surcharge'      => round($surcharge, 2),
                        'bounds'         => $bounds[$field] ?? null,
                    ];
                }
                if ($partChanged) $partsWithChanges++;

                $designCost  = $design ? (float) $design->additional_cost : 0.0;
                $designLabor = $design ? (float) ($design->additional_labor_cost ?? 0) : 0.0;
                $designSurchargePerUnit += $designCost;
                $designLaborPerUnit     += $designLabor;

                $availableDesigns = $part->designs->map(fn ($d) => [
                    'id'                    => $d->id,
                    'name'                  => $d->name,
                    'image_url'             => $d->image_url,
                    'additional_cost'       => (float) $d->additional_cost,
                    'additional_labor_cost' => (float) ($d->additional_labor_cost ?? 0),
                    'is_default'            => (bool) $d->is_default,
                ])->values();

                $parts[] = [
                    'id'                     => $part->id,
                    'name'                   => $part->name,
                    'is_customizable'        => (bool) $part->is_customizable,
                    'allow_design_selection' => (bool) $part->allow_design_selection,
                    'has_changes'            => $partChanged,
                    'design' => $design ? [
                        'id'                    => $design->id,
                        'name'                  => $design->name,
                        'image_url'             => $design->image_url,
                        'additional_cost'       => (float) $design->additional_cost,
                        'additional_labor_cost' => (float) ($design->additional_labor_cost ?? 0),
                        'is_default'            => (bool) $design->is_default,
                    ] : null,
                    'available_designs' => $availableDesigns,
                    'dimensions'        => $dims,
                ];
            }

            $basePricePerUnit       = (float) ($variant->price ?? 0);
            $finishSurchargePerUnit = $finishOption === 'standard'
                ? (float) ($product->standard_finish_surcharge ?? 0)
                : 0.0;
            $baseLaborPerUnit       = (float) ($product->labor_cost ?? 0);

            $unitTotal = $basePricePerUnit
                + $finishSurchargePerUnit
                + $dimensionSurchargePerUnit
                + $designSurchargePerUnit
                + $baseLaborPerUnit
                + $designLaborPerUnit;

            $pricing = [
                'base_price_per_unit'           => round($basePricePerUnit, 2),
                'finish_surcharge_per_unit'     => round($finishSurchargePerUnit, 2),
                'dimension_surcharge_per_unit'  => round($dimensionSurchargePerUnit, 2),
                'design_surcharge_per_unit'     => round($designSurchargePerUnit, 2),
                'base_labor_per_unit'           => round($baseLaborPerUnit, 2),
                'design_labor_per_unit'         => round($designLaborPerUnit, 2),
                'unit_total'                    => round($unitTotal, 2),
                'quantity'           => $quantity,
                'base_total'         => round($basePricePerUnit * $quantity, 2),
                'finish_total'       => round($finishSurchargePerUnit * $quantity, 2),
                'dimension_total'    => round($dimensionSurchargePerUnit * $quantity, 2),
                'design_total'       => round($designSurchargePerUnit * $quantity, 2),
                'base_labor_total'   => round($baseLaborPerUnit * $quantity, 2),
                'design_labor_total' => round($designLaborPerUnit * $quantity, 2),
                'grand_total'        => round($unitTotal * $quantity, 2),
                'stored_surcharge'   => (float) ($cart->customization_surcharge ?? 0),
            ];

            $hasDesignChange = $parts && collect($parts)->contains(
                fn ($p) => $p['design'] && !$p['design']['is_default']
            );

            return [
                'id' => $cart->id,
                'product' => [
                    'id'            => $product->id,
                    'name'          => $product->name,
                    'description'   => $product->description,
                    'image_url'     => $product->images->first()
                        ? asset('storage/' . $product->images->first()->path)
                        : null,
                    'canvas_width'  => (int) ($product->canvas_width  ?? 1200),
                    'canvas_height' => (int) ($product->canvas_height ?? 900),
                    'standard_finish_surcharge' => (float) ($product->standard_finish_surcharge ?? 0),
                    'labor_cost' => (float) ($product->labor_cost ?? 0),
                    'finish_material' => $product->finishMaterial ? [
                        'id'   => $product->finishMaterial->id,
                        'name' => $product->finishMaterial->name,
                        'unit' => $product->finishMaterial->unit,
                        'cost' => (float) $product->finishMaterial->cost,
                    ] : null,
                ],
                'variant' => $variant ? [
                    'id'              => $variant->id,
                    'name'            => $variant->name,
                    'price'           => (float) $variant->price,
                    'base_image_path' => $variant->base_image_path,
                    'base_image_url'  => $variant->base_image_path
                        ? asset('storage/' . $variant->base_image_path)
                        : null,
                    'material' => $variant->material ? [
                        'id'   => $variant->material->id,
                        'name' => $variant->material->name,
                    ] : null,
                ] : null,
                'customer' => $cart->user ? [
                    'id'    => $cart->user->id,
                    'name'  => $cart->user->name,
                    'email' => $cart->user->email,
                ] : [
                    'id'    => null,
                    'name'  => 'Guest session ' . substr((string) $cart->session_id, 0, 8),
                    'email' => null,
                ],
                'quantity'                => $quantity,
                'finish_option'           => $finishOption,
                'preview_image_path'      => $cart->preview_image_path,
                'preview_image_url'       => $cart->preview_image_path
                    ? asset('storage/' . $cart->preview_image_path)
                    : null,
                'customization_surcharge' => (float) ($cart->customization_surcharge ?? 0),
                'parts'                   => $parts,
                'pricing'                 => $pricing,
                'has_any_changes'        => $changedFieldCount > 0
                                            || $designSurchargePerUnit > 0
                                            || $designLaborPerUnit > 0
                                            || $finishOption === 'standard'
                                            || $hasDesignChange,
                'has_dimension_changes'  => $changedFieldCount > 0,
                'has_design_changes'     => $hasDesignChange,
                'has_finish_upgrade'     => $finishOption === 'standard',
                'changed_field_count'    => $changedFieldCount,
                'changed_part_count'     => $partsWithChanges,
                'customization_status' => $cart->customization_status,
                'rejection_reason'     => $cart->rejection_reason,
                'created_at'           => $cart->created_at?->toIso8601String(),
                'created_at_human'     => $cart->created_at?->diffForHumans(),
                'reviewed_at'          => $cart->reviewed_at?->toIso8601String(),
                'reviewed_at_human'    => $cart->reviewed_at?->diffForHumans(),
                'reviewed_by' => $cart->reviewedBy ? [
                    'id'   => $cart->reviewedBy->id,
                    'name' => $cart->reviewedBy->name,
                ] : null,
            ];
        })->values();
    }
}