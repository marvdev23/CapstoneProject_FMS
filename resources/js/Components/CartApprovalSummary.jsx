import { ClockIcon, CheckCircleIcon, XCircleIcon, InformationCircleIcon } from '@heroicons/react/24/outline';

/**
 * Summary card showing counts of pending / approved / rejected customized items.
 * Shows nothing when the cart has no customized items.
 */
export default function CartApprovalSummary({ items = [] }) {
    const pending  = items.filter((i) => i.customization_status === 'pending').length;
    const approved = items.filter((i) => i.customization_status === 'approved').length;
    const rejected = items.filter((i) => i.customization_status === 'rejected').length;

    if (pending === 0 && approved === 0 && rejected === 0) {
        return null;
    }

    // All approved → friendly "you're good to go" message
    if (pending === 0 && rejected === 0 && approved > 0) {
        return (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 px-4 py-3">
                <div className="flex items-start gap-2">
                    <CheckCircleIcon className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                    <div className="text-sm text-emerald-900">
                        <strong>All customized items approved.</strong>{' '}
                        <span className="text-emerald-800">You can proceed to checkout.</span>
                    </div>
                </div>
            </div>
        );
    }

    // Mixed → show counts
    return (
        <div className="rounded-xl border border-amber-200 bg-amber-50/60 px-4 py-3">
            <div className="flex items-start gap-2">
                <InformationCircleIcon className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-sm text-amber-900 leading-relaxed">
                    <p className="font-semibold mb-1.5">Customization status</p>
                    <div className="flex flex-wrap gap-2">
                        {pending > 0 && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-xs font-medium text-amber-900 ring-1 ring-amber-300">
                                <ClockIcon className="h-3 w-3" />
                                {pending} pending
                            </span>
                        )}
                        {approved > 0 && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-xs font-medium text-emerald-900 ring-1 ring-emerald-300">
                                <CheckCircleIcon className="h-3 w-3" />
                                {approved} approved
                            </span>
                        )}
                        {rejected > 0 && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-xs font-medium text-rose-900 ring-1 ring-rose-300">
                                <XCircleIcon className="h-3 w-3" />
                                {rejected} rejected
                            </span>
                        )}
                    </div>
                    <p className="text-xs text-amber-800/80 mt-2">
                        Items marked "Pending" need admin approval before you can check out.
                        {rejected > 0 && ' Rejected items must be edited or removed.'}
                    </p>
                </div>
            </div>
        </div>
    );
}
