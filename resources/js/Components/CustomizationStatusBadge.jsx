import { ClockIcon, CheckCircleIcon, XCircleIcon } from '@heroicons/react/24/outline';

/**
 * Badge showing the approval state of a customized cart item.
 * Renders nothing when the item doesn't require approval.
 */
export default function CustomizationStatusBadge({ status, rejectionReason = null }) {
    if (!status || status === 'not_required') return null;

    if (status === 'pending') {
        return (
            <span
                className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 ring-1 ring-amber-200"
                title="Waiting for admin to review your customization"
            >
                <ClockIcon className="h-3 w-3" />
                Pending approval
            </span>
        );
    }

    if (status === 'approved') {
        return (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 ring-1 ring-emerald-200">
                <CheckCircleIcon className="h-3 w-3" />
                Approved
            </span>
        );
    }

    if (status === 'rejected') {
        return (
            <span
                className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-800 ring-1 ring-rose-200"
                title={rejectionReason || 'This customization was rejected'}
            >
                <XCircleIcon className="h-3 w-3" />
                Rejected
            </span>
        );
    }

    return null;
}
