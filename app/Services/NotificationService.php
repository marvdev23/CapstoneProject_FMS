<?php

namespace App\Services;

use App\Models\Cart;
use App\Models\Delivery;
use App\Models\Notification;
use App\Models\Order;
use App\Models\Payment;
use App\Models\User;
use Illuminate\Support\Facades\Log;

class NotificationService
{
    /**
     * Single write path for every notification — resolves the user,
     * fills in the reference columns, and silently no-ops on guests.
     */
    public function notify(
        User|int|null $user,
        string $type,
        string $title,
        string $message,
        array $data = [],
        ?string $referenceType = null,
        ?int $referenceId = null
    ): ?Notification {
        $userId = $user instanceof User ? (int) $user->id : (int) ($user ?? 0);
        if ($userId <= 0) {
            return null; // guest / kiosk — nothing to notify
        }

        try {
            return Notification::create([
                'user_id'        => $userId,
                'type'           => $type,
                'title'          => $title,
                'message'        => $message,
                'reference_type' => $referenceType,
                'reference_id'   => $referenceId,
                'data'           => $data,
                'is_read'        => false,
            ]);
        } catch (\Throwable $e) {
            Log::warning('[NOTIFY] Failed to create notification', [
                'user_id' => $userId,
                'type'    => $type,
                'error'   => $e->getMessage(),
            ]);
            return null;
        }
    }

    /* ─────────────────────────── Customization ─────────────────────────── */

    public function notifyCustomizationApproved(Cart $cart): ?Notification
    {
        if (!$cart->user_id) return null;

        $name = $cart->product?->name ?? 'your item';

        return $this->notify(
            $cart->user_id,
            'customization_approved',
            'Customization Approved',
            "Your customization for \"{$name}\" was approved. You can now proceed to checkout.",
            [
                'route'            => route('customer.cart.index'),
                'cart_id'          => $cart->id,
                'product_id'       => $cart->product_id,
                'reference_number' => 'Cart #' . $cart->id,
            ],
            'cart',
            $cart->id
        );
    }

    public function notifyCustomizationRejected(Cart $cart, string $reason): ?Notification
    {
        if (!$cart->user_id) return null;

        $name = $cart->product?->name ?? 'your item';

        return $this->notify(
            $cart->user_id,
            'customization_rejected',
            'Customization Rejected',
            "Your customization for \"{$name}\" was rejected: {$reason}",
            [
                'route'            => route('customer.cart.index'),
                'cart_id'          => $cart->id,
                'product_id'       => $cart->product_id,
                'reason'           => $reason,
                'reference_number' => 'Cart #' . $cart->id,
            ],
            'cart',
            $cart->id
        );
    }

    /* ─────────────────────────── Order lifecycle ────────────────────────── */

    public function notifyOrderStatusChanged(Order $order, string $oldStatus, string $newStatus): void
    {
        if ($oldStatus === $newStatus) return;
        if (!$order->user_id) return;

        $type = null;
        $title = null;
        $message = null;

        switch ($newStatus) {
            case 'processing':
                $type    = 'order_processing';
                $title   = 'Order In Production';
                $message = "Your order #{$order->order_number} is now being processed.";
                break;
            case 'shipped':
                $type    = 'order_shipped';
                $title   = 'Order Shipped';
                $message = "Your order #{$order->order_number} has been shipped and is on its way.";
                break;
            case 'delivered':
                $type    = 'order_delivered';
                $title   = 'Order Delivered';
                $message = "Your order #{$order->order_number} has been delivered.";
                break;
            case 'completed':
                $type    = 'order_completed';
                $title   = 'Order Completed';
                $message = "Your order #{$order->order_number} is complete. Thank you!";
                break;
            default:
                return; // pending / cancelled / accepted — not customer-facing
        }

        $this->notify(
            $order->user_id,
            $type,
            $title,
            $message,
            [
                'route'            => route('customer.orders.show', $order->id),
                'order_id'         => $order->id,
                'order_number'     => $order->order_number,
                'reference_number' => '#' . $order->order_number,
                'old_status'       => $oldStatus,
                'new_status'       => $newStatus,
            ],
            'order',
            $order->id
        );
    }

    public function notifyProductionCompleted(Order $order): ?Notification
    {
        if (!$order->user_id) return null;

        return $this->notify(
            $order->user_id,
            'production_completed',
            'Production Completed',
            "All production stages for your order #{$order->order_number} are complete. It will be shipped soon.",
            [
                'route'            => route('customer.orders.show', $order->id),
                'order_id'         => $order->id,
                'order_number'     => $order->order_number,
                'reference_number' => '#' . $order->order_number,
            ],
            'order',
            $order->id
        );
    }

    /* ─────────────────────────── Delivery lifecycle ─────────────────────── */

    public function notifyDeliveryStatusChanged(Delivery $delivery, string $oldStatus, string $newStatus): void
    {
        if ($oldStatus === $newStatus) return;

        $order = $delivery->order;
        if (!$order || !$order->user_id) return;

        $type = null;
        $title = null;
        $message = null;

        switch ($newStatus) {
            case 'picked_up':
                $type    = 'delivery_picked_up';
                $title   = 'Order Picked Up';
                $message = "Your order #{$order->order_number} has been picked up by our delivery team.";
                break;
            case 'in_transit':
                $type    = 'delivery_in_transit';
                $title   = 'Order In Transit';
                $message = "Your order #{$order->order_number} is on its way to you.";
                break;
            case 'delivered':
                $type    = 'delivery_delivered';
                $title   = 'Order Delivered';
                $message = "Your order #{$order->order_number} has arrived.";
                break;
            case 'completed':
                $type    = 'delivery_completed';
                $title   = 'Delivery Complete';
                $message = "Your order #{$order->order_number} is fully delivered and complete.";
                break;
            default:
                return; // 'failed' or unknown — not customer-facing here
        }

        $this->notify(
            $order->user_id,
            $type,
            $title,
            $message,
            [
                'route'            => route('customer.orders.show', $order->id),
                'order_id'         => $order->id,
                'delivery_id'      => $delivery->id,
                'order_number'     => $order->order_number,
                'tracking_number'  => $delivery->tracking_number,
                'reference_number' => $delivery->tracking_number ?: ('#' . $order->order_number),
                'old_status'       => $oldStatus,
                'new_status'       => $newStatus,
            ],
            'delivery',
            $delivery->id
        );
    }

    /* ─────────────────────────── Payment ───────────────────────────────── */

    public function notifyPaymentConfirmed(Order $order, Payment $payment): ?Notification
    {
        if (!$order->user_id) return null;

        $paid       = (float) $order->payments()->where('status', 'paid')->sum('amount');
        $remaining  = max(0, (float) $order->total - $paid);

        return $this->notify(
            $order->user_id,
            'payment',
            'Payment Confirmed',
            'Payment of ₱' . number_format($payment->amount, 2)
                . " received for order #{$order->order_number}.",
            [
                'route'            => route('customer.orders.show', $order->id),
                'order_id'         => $order->id,
                'payment_id'       => $payment->id,
                'order_number'     => $order->order_number,
                'status'           => $order->payment_status,
                'remaining_balance'=> $remaining,
                'reference_number' => '#' . $order->order_number,
            ],
            'payment',
            $payment->id
        );
    }
}