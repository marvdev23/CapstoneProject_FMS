<?php

namespace App\Http\Controllers\Admin;
use App\Models\Payment;
use Illuminate\Support\Facades\DB;
use App\Http\Controllers\Controller;
use App\Services\NotificationService;
use App\Models\Order;
use App\Models\OrderItem;
use Inertia\Inertia;
use App\Services\DeliveryAssignmentService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class OrderController extends Controller
{
    public function index()
    {
        $orders = Order::with(['user', 'items.product', 'payments'])
            ->orderBy('created_at', 'desc')
            ->get();

        return Inertia::render('Admin/Orders/Index', ['orders' => $orders]);
    }

   public function show(Order $order)
{
    $order->load([
        'user',
        'items.product.images',
        'items.product.parts.designs',
        'items.product.finishMaterial',
        'items.product.assignedEmployee',
        'items.variant.images',
        'items.assignedEmployee',
        'payments',
        'delivery.tier',
    ]);

    foreach ($order->items as $item) {

        // ── Hero image ──
        $item->display_image_path =
            $item->variant?->images->firstWhere('is_primary', true)?->path
            ?? $item->variant?->images->first()?->path
            ?? $item->product?->images->first()?->path
            ?? null;

        // ── Finish ──
        $finishOption = $item->finish_option
            ?? ($item->customization_data['finish_option'] ?? 'ordinary');
        if ($finishOption === 'standard') {
            $matName = $item->product?->finishMaterial?->name ?? 'Varnish';
            $item->finish_label = "Standard ({$matName})";
        } else {
            $item->finish_label = 'Ordinary (No varnish)';
        }
        $item->finish_option_resolved = $finishOption;

        // ── Labor breakdown ──
        $breakdown = $item->customization_breakdown ?? [];
        $item->base_labor_cost   = (float) ($item->product?->labor_cost ?? 0);
        $item->design_labor_cost = (float) ($breakdown['design_labor_surcharge'] ?? 0);
        $item->total_labor_cost  = (float) ($item->labor_cost
            ?? ($item->base_labor_cost + $item->design_labor_cost));

        // ── Assigned employee ──
        $item->resolved_employee = $item->assignedEmployee
            ?? $item->product?->assignedEmployee
            ?? null;

        // Display status override (kiosk orders)
        $item->display_labor_status =
            ($item->labor_status === 'pending' && $item->resolved_employee)
                ? 'assigned'
                : $item->labor_status;

        // ── Price summary ──
        $item->finish_surcharge       = (float) ($breakdown['finish_surcharge']       ?? $item->finish_surcharge ?? 0);
        $item->design_surcharge       = (float) ($breakdown['design_surcharge']       ?? 0);
        $item->material_cost_diff     = (float) ($breakdown['material_cost_diff']     ?? 0);
        $item->material_cost_standard = (float) ($breakdown['material_cost_standard'] ?? 0);
        $item->material_cost_custom   = (float) ($breakdown['material_cost_custom']   ?? 0);
        $item->markup_percent         = (float) ($breakdown['markup_percent']         ?? 0);

        $item->unit_price_with_labor         = (float) $item->price;
        $item->customization_surcharge_total = (float) ($item->customization_surcharge ?? 0);
        $item->line_total = $item->unit_price_with_labor * $item->quantity
                          + $item->customization_surcharge_total;

        // ── Normalize customization_data ──
        $customData = $item->customization_data ?? [];
        $partsData  = !empty($customData['parts']) && is_array($customData['parts'])
            ? $customData['parts']
            : [];
        if (empty($partsData)) {
            foreach ($customData as $k => $v) {
                if (is_numeric($k) && is_array($v)) $partsData[$k] = $v;
            }
        }

        // ── Parts list (iterate in sort_order so the composite
        //    layer order matches what the customer saw) ──
        $partsList   = [];
        $sortedParts = collect();

        if ($item->product) {
            $sortedParts = $item->product->parts->sortBy('sort_order')->values();

            foreach ($sortedParts as $part) {
                $pData = $partsData[$part->id] ?? null;

                $designId = $pData['design_id'] ?? null;
                $design   = null;
                if ($designId) {
                    $design = $part->designs->firstWhere('id', $designId);
                }
                if (!$design && $part->designs->count() > 0) {
                    $design = $part->designs->firstWhere('is_default', true)
                        ?? $part->designs->first();
                }

                $enabledFields  = $part->dimension_fields ?? [];
                $dims           = [];
                $hasChangedDim  = false;
                $partDimCost    = 0.0;

                foreach ($enabledFields as $f) {
                    $standard = $part->{"standard_{$f}"};
                    $custom   = $pData[$f] ?? null;
                    if ($standard === null && $custom === null) continue;

                    $stdF    = $standard !== null ? (float) $standard : null;
                    $custF   = $custom   !== null ? (float) $custom   : $stdF;
                    $changed = $stdF !== null && $custF !== null && abs($stdF - $custF) > 0.001;

                    if ($changed) {
                        $hasChangedDim = true;
                        $rate = (float) ($part->dimension_pricing[$f] ?? 0);
                        if ($custF > $stdF) $partDimCost += ($custF - $stdF) * $rate;
                    }

                    $dims[] = [
                        'field'    => $f,
                        'standard' => $stdF,
                        'custom'   => $custF,
                        'changed'  => $changed,
                    ];
                }

                $designIsNonDefault = $design && !$design->is_default;
                $isCustomized       = $hasChangedDim || $designIsNonDefault;

                $partsList[] = [
                    'part_id'           => $part->id,
                    'part_name'         => $part->name,
                    'reference_image'   => $part->reference_image,
                    'design_name'       => $design?->name,
                    'design_image_path' => $design?->image_path,
                    'design_is_default' => (bool) ($design?->is_default ?? false),
                    'design_cost'       => $designIsNonDefault ? (float) $design->additional_cost : 0.0,
                    'design_labor_cost' => $designIsNonDefault ? (float) ($design->additional_labor_cost ?? 0) : 0.0,
                    'dimensions'        => $dims,
                    'dimension_cost'    => round($partDimCost, 2),
                    'is_customized'     => $isCustomized,
                    'allow_design'      => (bool) $part->allow_design_selection,
                    'is_customizable'   => (bool) $part->is_customizable,
                ];
            }
        }

        /* ─────────────────────────────────────────────────────────
         * COMPOSITE PREVIEW
         * ───────────────────────────────────────────────────────── */
        $item->canvas_width  = (int) ($item->product?->canvas_width  ?? 1200);
        $item->canvas_height = (int) ($item->product?->canvas_height ?? 900);

        $item->base_image_url = $item->variant?->base_image_path
            ? asset('storage/' . $item->variant->base_image_path)
            : null;

        $item->composite_fallback_url = $item->display_image_path
            ? asset('storage/' . $item->display_image_path)
            : null;

        $item->design_layers = $sortedParts
            ->map(function ($part) use ($partsData) {
                $pData    = $partsData[$part->id] ?? null;
                $designId = $pData['design_id'] ?? null;

                $design = $designId
                    ? $part->designs->firstWhere('id', $designId)
                    : null;

                if (!$design) {
                    $design = $part->designs->firstWhere('is_default', true)
                        ?? $part->designs->first();
                }

                return ($design && $design->image_path)
                    ? asset('storage/' . $design->image_path)
                    : null;
            })
            ->filter()
            ->values()
            ->all();

        $item->parts_breakdown        = $partsList;
        $item->customized_parts_count = collect($partsList)->where('is_customized', true)->count();
        $item->has_parts              = count($partsList) > 0;
        $item->has_any_customization  = $item->customized_parts_count > 0
            || $item->finish_option_resolved === 'standard';
    }

    /* ═══════════════════════════════════════════════════════════════
     *  PAYMENT BREAKDOWN — kiosk downpayment support
     *  Derives the paid-so-far, remaining, and amount-due-at-cashier
     *  figures so the admin UI can render a consistent summary
     *  regardless of whether the order came from web or kiosk.
     * ═══════════════════════════════════════════════════════════════ */
    $percent        = (float) ($order->downpayment_percent ?? 100);
    $isSplitPayment = $percent < 100;
    $downpaymentAmt = (float) ($order->downpayment_amount ?? 0);
    $remainingAmt   = (float) ($order->remaining_amount ?? 0);

    // Legacy fallbacks — derive from total if fields are absent
    if ($isSplitPayment && $downpaymentAmt <= 0) {
        $downpaymentAmt = round((float) $order->total * ($percent / 100), 2);
    }
    if ($isSplitPayment && $remainingAmt <= 0) {
        $remainingAmt = round((float) $order->total - $downpaymentAmt, 2);
    }

    $totalPaid = $order->payments
        ->where('status', 'paid')
        ->sum(fn ($p) => (float) $p->amount);

    $amountDueAtCashier = $order->payment_status === 'pending'
        ? ($isSplitPayment ? $downpaymentAmt : (float) $order->total)
        : 0.0;

    $order->payment_breakdown = [
        'is_split_payment'       => $isSplitPayment,
        'downpayment_percent'    => $percent,
        'downpayment_amount'     => $downpaymentAmt,
        'remaining_amount'       => $remainingAmt,
        'balance_payment_method' => $order->balance_payment_method, // 'cash' | 'gcash' | null
        'total_paid'             => (float) $totalPaid,
        'amount_due_at_cashier'  => (float) $amountDueAtCashier,
        'fully_paid'             => $order->payment_status === 'paid',
    ];

    return Inertia::render('Admin/Orders/Show', [
        'order' => $order,
    ]);
}



    /**
     * UPDATE ORDER STATUS
     */
   public function updateStatus(Request $request, Order $order, DeliveryAssignmentService $deliveryService)
{
    $request->validate([
        'status' => 'required|in:pending,accepted,processing,shipped,delivered,cancelled',
    ]);

    $newStatus = $request->status;
    $oldStatus = $order->status;

    if ($newStatus === 'shipped' && $order->status === 'processing') {
        if (!$order->isProductionComplete()) {
            return back()->withErrors(['status' => 'Cannot ship order until production is completed.']);
        }
    }

    if ($newStatus === 'processing' && !$order->production_stage) {
        $order->production_stage = 'carpentry';
    }

    $order->status = $newStatus;
    $order->save();

    // ── Notify the customer about the status change ──
    app(NotificationService::class)->notifyOrderStatusChanged(
        $order->fresh(),
        $oldStatus,
        $newStatus
    );

    if ($newStatus === 'shipped') {
        $deliveryService->assignForOrder($order);
    }

    return redirect()->back()->with('success', 'Order status updated.');
}



    /**
     * UPDATE PRODUCTION STAGE
     */
    public function updateProductionStage(Request $request, Order $order)
    {
        $request->validate([
            'stage' => 'required|in:' . implode(',', Order::getProductionStages()),
        ]);

        if ($order->status !== 'processing') {
            return back()->withErrors(['stage' => 'Production stages can only be updated when order is in Processing.']);
        }

        $newStage     = $request->stage;
        $stages       = Order::getProductionStages();
        $currentIndex = $order->getCurrentStageIndex();

        $newIndex = array_search($newStage, $stages);
        if ($newIndex === false) {
            return back()->withErrors(['stage' => 'Invalid stage.']);
        }

        if ($order->production_stage === 'completed') {
            return back()->withErrors(['stage' => 'Production is already completed.']);
        }

        if ($newIndex <= $currentIndex && $currentIndex !== -1) {
            return back()->withErrors(['stage' => 'Cannot go back to a previous stage.']);
        }

        $order->production_stage = $newStage;
        $order->save();

        return redirect()->back()->with('success', 'Production stage updated.');
    }

    /**
     * COMPLETE PRODUCTION
     */
   public function completeProduction(Order $order)
{
    if ($order->status !== 'processing') {
        return back()->withErrors(['error' => 'Order must be in Processing to complete production.']);
    }

    if ($order->production_stage === 'varnishing') {
        $order->production_stage = 'completed';
        $order->save();

        // ── Notify the customer ──
        app(NotificationService::class)->notifyProductionCompleted($order->fresh());

        return redirect()->back()->with('success', 'Production marked as completed.');
    }

    return back()->withErrors(['error' => 'Cannot complete production until all stages are done.']);
}



    /**
     * ASSIGN WORKER
     */
    public function assignWorker(Request $request, OrderItem $orderItem)
    {
        $validated = $request->validate([
            'assigned_employee_id' => 'nullable|exists:employees,id',
        ]);

        $employeeId = $validated['assigned_employee_id'] ?? null;

        $orderItem->assigned_employee_id = $employeeId;
        $orderItem->assigned_by          = $employeeId ? Auth::id() : null;
        $orderItem->assigned_at          = $employeeId ? now() : null;
        $orderItem->labor_status         = $employeeId
            ? ($orderItem->labor_status === 'completed' ? 'completed' : 'assigned')
            : 'pending';
        $orderItem->save();

        return back()->with('success', $employeeId ? 'Worker assigned.' : 'Worker unassigned.');
    }

    /**
     * UPDATE LABOR COST
     */
    public function updateLaborCost(Request $request, OrderItem $orderItem)
    {
        $validated = $request->validate([
            'labor_cost' => 'nullable|numeric|min:0',
        ]);

        $orderItem->labor_cost = $validated['labor_cost'];
        $orderItem->save();

        return back()->with('success', 'Labor cost updated.');
    }

    public function completeLabor(OrderItem $orderItem)
    {
        if (!$orderItem->assigned_employee_id) {
            return back()->withErrors(['error' => 'Cannot complete — no worker assigned.']);
        }

        $orderItem->labor_status       = 'completed';
        $orderItem->labor_completed_at = now();
        $orderItem->save();

        return back()->with('success', 'Production marked complete.');
    }

  public function confirmCash(Request $request, Order $order)
{
    abort_unless($order->source === 'kiosk' && $order->payment_status === 'pending', 422);

    // ── Resolve the amount the cashier must collect NOW ──
    // For split-payment orders this is the downpayment amount;
    // for full-payment orders it's the order total.
    $percent        = (float) ($order->downpayment_percent ?? 100);
    $isSplitPayment = $percent < 100;
    $amountDueNow   = $isSplitPayment
        ? (float) ($order->downpayment_amount ?? 0)
        : (float) $order->total;

    // If the downpayment_amount wasn't persisted (legacy order), derive it
    if ($amountDueNow <= 0 && $isSplitPayment) {
        $amountDueNow = round((float) $order->total * ($percent / 100), 2);
    }

    $validated = $request->validate([
        'amount_received' => 'required|numeric|min:' . $amountDueNow,
    ]);

    $payment = null;

    DB::transaction(function () use ($order, $validated, $amountDueNow, $isSplitPayment, $percent, &$payment) {
        $paymentType = $isSplitPayment ? 'down_payment' : 'full_payment';

        $payment = Payment::create([
            'order_id'       => $order->id,
            'amount'         => $amountDueNow,
            'method'         => 'cash',
            'status'         => 'paid',
            'type'           => $paymentType,
            'transaction_id' => 'CASH-' . $order->order_number . '-' . now()->timestamp,
            'paid_at'        => now(),
            'received_by'    => Auth::id(),
        ]);

        // Update order status
        $newPaymentStatus = $isSplitPayment ? 'partially_paid' : 'paid';

        $update = [
            'status'         => 'accepted',
            'payment_status' => $newPaymentStatus,
        ];

        // If the order didn't have the split fields, backfill them so the
        // admin view has a consistent record
        if ($isSplitPayment && $order->downpayment_percent === null) {
            $update['downpayment_percent'] = $percent;
            $update['downpayment_amount']  = $amountDueNow;
            $update['remaining_amount']    = round((float) $order->total - $amountDueNow, 2);
        }

        $order->update($update);
    });

    // Notify the customer
    if ($payment) {
        app(NotificationService::class)->notifyPaymentConfirmed($order->fresh(), $payment);
    }

    $successMessage = $isSplitPayment
        ? sprintf(
            'Downpayment of ₱%s received. Remaining ₱%s to be collected via %s.',
            number_format($amountDueNow, 2),
            number_format((float) $order->total - $amountDueNow, 2),
            ($order->balance_payment_method ?? 'cash') === 'gcash' ? 'GCash' : 'Cash on Delivery'
        )
        : 'Cash payment confirmed.';

    return back()->with([
        'success'    => $successMessage,
        'change_due' => (float) $validated['amount_received'] - $amountDueNow,
    ]);
}



}
