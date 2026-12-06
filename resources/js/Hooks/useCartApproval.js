import { useMemo } from 'react';

/**
 * Derives approval state from a list of cart items.
 *
 * Returns:
 *   pendingCount     — number of items awaiting approval
 *   rejectedCount    — number of items rejected
 *   approvedCount    — number of items approved
 *   hasBlockers      — true if any item needs attention
 *   canCheckout      — true only when no selected item is pending/rejected
 *   blockerMessage   — human-readable string explaining why checkout is blocked (or null)
 *
 * Pass `selectedIds` (array) to gate only the items the customer has ticked.
 * If omitted, all items in the cart are considered.
 */
export default function useCartApproval(items = [], selectedIds = null) {
    return useMemo(() => {
        const scoped = selectedIds === null
            ? items
            : items.filter((i) => selectedIds.includes(i.id));

        const pendingCount  = scoped.filter((i) => i.customization_status === 'pending').length;
        const rejectedCount = scoped.filter((i) => i.customization_status === 'rejected').length;
        const approvedCount = scoped.filter((i) => i.customization_status === 'approved').length;

        const hasBlockers = pendingCount > 0 || rejectedCount > 0;

        let blockerMessage = null;
        if (hasBlockers) {
            const parts = [];
            if (pendingCount > 0) {
                parts.push(`${pendingCount} item${pendingCount === 1 ? '' : 's'} awaiting admin approval`);
            }
            if (rejectedCount > 0) {
                parts.push(`${rejectedCount} item${rejectedCount === 1 ? '' : 's'} rejected — edit or remove to continue`);
            }
            blockerMessage = parts.join(' · ');
        }

        return {
            pendingCount,
            rejectedCount,
            approvedCount,
            hasBlockers,
            canCheckout: !hasBlockers,
            blockerMessage,
        };
    }, [items, selectedIds]);
}
