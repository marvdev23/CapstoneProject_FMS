import AdminLayout from '@/Layouts/AdminLayout';
import { Head, router } from '@inertiajs/react';
import { useState } from 'react';
import {
    CheckCircleIcon,
    XCircleIcon,
    MagnifyingGlassPlusIcon,
    BanknotesIcon,
    CubeIcon,
    UserCircleIcon,
    ClockIcon,
    PaintBrushIcon,
    Squares2X2Icon,
    ArrowsPointingOutIcon,
    ExclamationTriangleIcon,
    XMarkIcon,
    ChevronDownIcon,
    ChevronUpIcon,
    InformationCircleIcon,
    WrenchScrewdriverIcon,
    TruckIcon,
} from '@heroicons/react/24/outline';

/* ─── Helpers ─────────────────────────────────────────── */

function formatMoney(n) {
    const v = Number(n) || 0;
    return `₱${v.toLocaleString('en-PH', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;
}

function formatNum(n, dp = 2) {
    const v = Number(n) || 0;
    return v.toLocaleString('en-PH', {
        minimumFractionDigits: dp,
        maximumFractionDigits: dp,
    });
}

/* ─── Small building blocks ───────────────────────────── */

function StatCard({ label, value, tone = 'stone' }) {
    const tones = {
        amber:   'bg-amber-50 border-amber-200 text-amber-900',
        emerald: 'bg-emerald-50 border-emerald-200 text-emerald-900',
        rose:    'bg-rose-50 border-rose-200 text-rose-900',
        stone:   'bg-stone-50 border-stone-200 text-stone-900',
    };
    return (
        <div className={`rounded-xl border px-4 py-3 ${tones[tone]}`}>
            <div className="text-[11px] font-medium uppercase tracking-wider opacity-70">
                {label}
            </div>
            <div className="text-2xl font-bold tabular-nums mt-0.5">{value}</div>
        </div>
    );
}

function ZoomableImage({ src, alt, className, onZoom }) {
    if (!src) {
        return (
            <div className={`flex items-center justify-center bg-stone-100 text-stone-400 text-xs rounded-lg ${className}`}>
                No image
            </div>
        );
    }
    return (
        <button
            type="button"
            onClick={() => onZoom({ src, alt })}
            className={`relative group/img overflow-hidden rounded-lg border border-stone-200 bg-stone-50 ${className}`}
        >
            <img src={src} alt={alt || ''} className="w-full h-full object-contain" />
            <span className="absolute inset-0 bg-black/0 group-hover/img:bg-black/30 transition-colors flex items-center justify-center">
                <MagnifyingGlassPlusIcon className="h-5 w-5 text-white opacity-0 group-hover/img:opacity-100 transition-opacity" />
            </span>
        </button>
    );
}

function Badge({ children, tone = 'stone' }) {
    const tones = {
        stone:   'bg-stone-100 text-stone-700 ring-stone-200',
        amber:   'bg-amber-50 text-amber-800 ring-amber-200',
        emerald: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
        rose:    'bg-rose-50 text-rose-800 ring-rose-200',
        blue:    'bg-blue-50 text-blue-800 ring-blue-200',
        purple:  'bg-purple-50 text-purple-800 ring-purple-200',
        brown:   'bg-[#6F4E37]/10 text-[#6F4E37] ring-[#6F4E37]/20',
    };
    return (
        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium ring-1 ${tones[tone]}`}>
            {children}
        </span>
    );
}

/* ─── Lightbox ────────────────────────────────────────── */

function Lightbox({ open, onClose }) {
    if (!open) return null;
    return (
        <div
            className="fixed inset-0 z-[100] bg-black/85 flex items-center justify-center p-6"
            onClick={onClose}
        >
            <img
                src={open.src}
                alt={open.alt || ''}
                className="max-w-full max-h-full object-contain rounded-lg shadow-2xl"
                onClick={(e) => e.stopPropagation()}
            />
            <button
                onClick={onClose}
                className="absolute top-4 right-4 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
                aria-label="Close"
            >
                <XMarkIcon className="h-6 w-6" />
            </button>
        </div>
    );
}

/* ─── Reject Modal ────────────────────────────────────── */

function RejectModal({ open, onClose, onSubmit, itemLabel, processing }) {
    const [reason, setReason] = useState('');
    const [error, setError] = useState('');

    const handleSubmit = () => {
        if (reason.trim().length < 3) {
            setError('Please provide a reason (at least 3 characters).');
            return;
        }
        onSubmit(reason.trim());
    };

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-[100] bg-black/50 flex items-center justify-center p-4" onClick={onClose}>
            <div
                className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between">
                    <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-stone-900">Reject customization</h3>
                        <p className="text-xs text-stone-500 truncate">{itemLabel}</p>
                    </div>
                    <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-stone-100 text-stone-400 shrink-0">
                        <XMarkIcon className="h-4 w-4" />
                    </button>
                </div>
                <div className="p-5 space-y-2">
                    <label className="block text-xs font-medium text-stone-700">
                        Reason for rejection <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                        value={reason}
                        onChange={(e) => { setReason(e.target.value); setError(''); }}
                        rows={4}
                        maxLength={500}
                        className="w-full rounded-lg border-stone-200 bg-stone-50/50 px-3 py-2 text-sm focus:border-rose-400 focus:ring-2 focus:ring-rose-100 resize-none"
                        placeholder="Explain what the customer needs to change…"
                    />
                    <div className="flex items-center justify-between text-[11px] text-stone-500">
                        <span>{error ? <span className="text-rose-600">{error}</span> : null}</span>
                        <span>{reason.length}/500</span>
                    </div>
                </div>
                <div className="px-5 py-3 bg-stone-50/60 border-t border-stone-100 flex items-center justify-end gap-2">
                    <button
                        onClick={onClose}
                        className="px-3 py-1.5 text-xs font-medium rounded-lg border border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleSubmit}
                        disabled={processing}
                        className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-60 inline-flex items-center gap-1.5"
                    >
                        <XCircleIcon className="h-3.5 w-3.5" />
                        {processing ? 'Rejecting…' : 'Reject'}
                    </button>
                </div>
            </div>
        </div>
    );
}

/* ─── Per-part display ────────────────────────────────── */

function PartCard({ part, onZoom }) {
    const [expanded, setExpanded] = useState(false);
    const changedDims = part.dimensions.filter((d) => d.changed);
    const hasDesign = part.design && !part.design.is_default;
    const hasCost = part.design && (part.design.additional_cost > 0 || part.design.additional_labor_cost > 0);

    return (
        <div className={`rounded-xl border ${part.has_changes || hasDesign || hasCost ? 'border-amber-200 bg-amber-50/30' : 'border-stone-200 bg-white'}`}>
            <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                className="w-full flex items-center gap-3 px-3 py-2.5 text-left"
            >
                <div className={`h-8 w-8 rounded-lg flex items-center justify-center text-xs font-semibold shrink-0 ${
                    part.has_changes || hasDesign
                        ? 'bg-amber-200 text-amber-900'
                        : 'bg-stone-100 text-stone-600'
                }`}>
                    <CubeIcon className="h-4 w-4" />
                </div>
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-sm font-semibold text-stone-900 truncate">{part.name}</span>
                        {part.has_changes && (
                            <Badge tone="amber">
                                <ArrowsPointingOutIcon className="h-2.5 w-2.5" />
                                {changedDims.length} dim change{changedDims.length === 1 ? '' : 's'}
                            </Badge>
                        )}
                        {hasDesign && (
                            <Badge tone="purple">
                                <Squares2X2Icon className="h-2.5 w-2.5" />
                                Custom design
                            </Badge>
                        )}
                    </div>
                    <p className="text-[11px] text-stone-500 truncate">
                        {part.design ? part.design.name : 'No design'}
                        {part.design && part.design.additional_cost > 0 && ` · +${formatMoney(part.design.additional_cost)}`}
                        {part.design && part.design.additional_labor_cost > 0 && ` · +${formatMoney(part.design.additional_labor_cost)} labor`}
                    </p>
                </div>
                <ChevronDownIcon className={`h-4 w-4 text-stone-400 transition-transform shrink-0 ${expanded ? 'rotate-180' : ''}`} />
            </button>

            {expanded && (
                <div className="px-3 pb-3 pt-1 space-y-3 border-t border-stone-100">
                    {/* Design row */}
                    {part.design && (
                        <div className="flex items-start gap-3">
                            <ZoomableImage
                                src={part.design.image_url}
                                alt={part.design.name}
                                onZoom={onZoom}
                                className="w-20 h-20 shrink-0"
                            />
                            <div className="flex-1 min-w-0">
                                <div className="text-[11px] font-medium text-stone-500 uppercase tracking-wide mb-0.5">
                                    Chosen design
                                </div>
                                <div className="text-sm font-semibold text-stone-900 truncate">
                                    {part.design.name}
                                    {part.design.is_default && (
                                        <Badge tone="stone">Default</Badge>
                                    )}
                                </div>
                                <div className="text-xs text-stone-600 mt-1 space-y-0.5">
                                    <div>Design upcharge: <span className="font-medium tabular-nums">{formatMoney(part.design.additional_cost)}</span></div>
                                    <div>Design labor: <span className="font-medium tabular-nums">{formatMoney(part.design.additional_labor_cost)}</span></div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Dimensions table */}
                    {part.dimensions.length > 0 && (
                        <div className="rounded-lg border border-stone-200 bg-white overflow-hidden">
                            <table className="w-full text-xs">
                                <thead className="bg-stone-50 text-stone-500">
                                    <tr>
                                        <th className="text-left px-2.5 py-1.5 font-medium">Dimension</th>
                                        <th className="text-right px-2.5 py-1.5 font-medium">Standard</th>
                                        <th className="text-right px-2.5 py-1.5 font-medium">Chosen</th>
                                        <th className="text-right px-2.5 py-1.5 font-medium">Δ</th>
                                        <th className="text-right px-2.5 py-1.5 font-medium">₱ / in</th>
                                        <th className="text-right px-2.5 py-1.5 font-medium">Surcharge</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-stone-100 tabular-nums">
                                    {part.dimensions.map((d) => (
                                        <tr key={d.field} className={d.changed ? 'bg-amber-50/50' : ''}>
                                            <td className="px-2.5 py-1.5 text-stone-700">{d.label}</td>
                                            <td className="px-2.5 py-1.5 text-right text-stone-600">{formatNum(d.standard, 2)}″</td>
                                            <td className={`px-2.5 py-1.5 text-right font-medium ${d.changed ? 'text-amber-900' : 'text-stone-800'}`}>
                                                {formatNum(d.current, 2)}″
                                            </td>
                                            <td className={`px-2.5 py-1.5 text-right ${d.delta > 0 ? 'text-emerald-700' : d.delta < 0 ? 'text-rose-600' : 'text-stone-400'}`}>
                                                {d.delta === 0 ? '—' : `${d.delta > 0 ? '+' : ''}${formatNum(d.delta, 2)}″`}
                                            </td>
                                            <td className="px-2.5 py-1.5 text-right text-stone-500">{formatMoney(d.price_per_inch)}</td>
                                            <td className={`px-2.5 py-1.5 text-right font-semibold ${d.surcharge > 0 ? 'text-amber-900' : 'text-stone-400'}`}>
                                                {d.surcharge > 0 ? formatMoney(d.surcharge) : '—'}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {/* Available designs (reference) */}
                    {part.available_designs.length > 1 && (
                        <div>
                            <div className="text-[10px] uppercase tracking-wider font-semibold text-stone-500 mb-1.5">
                                Other available designs
                            </div>
                            <div className="flex gap-2 overflow-x-auto pb-1">
                                {part.available_designs.map((d) => (
                                    <div
                                        key={d.id}
                                        className={`shrink-0 w-20 rounded-lg border p-1 ${
                                            d.id === part.design?.id
                                                ? 'border-[#6F4E37] bg-[#6F4E37]/5'
                                                : 'border-stone-200 bg-white'
                                        }`}
                                    >
                                        <ZoomableImage
                                            src={d.image_url}
                                            alt={d.name}
                                            onZoom={onZoom}
                                            className="w-full h-14"
                                        />
                                        <div className="mt-1 text-[10px] font-medium text-stone-700 truncate">{d.name}</div>
                                        <div className="text-[10px] text-stone-500 tabular-nums">
                                            {formatMoney(d.additional_cost)}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

/* ─── Pricing breakdown table ─────────────────────────── */

function PricingTable({ item }) {
    const { pricing, finish_option, quantity } = item;

    const rows = [
        { label: `Base price (${item.variant?.name || 'product'})`, perUnit: pricing.base_price_per_unit, total: pricing.base_total },
        finish_option === 'standard' && {
            label: 'Standard finish upgrade',
            perUnit: pricing.finish_surcharge_per_unit,
            total: pricing.finish_total,
        },
        pricing.dimension_surcharge_per_unit > 0 && {
            label: 'Dimension customization',
            perUnit: pricing.dimension_surcharge_per_unit,
            total: pricing.dimension_total,
        },
        pricing.design_surcharge_per_unit > 0 && {
            label: 'Design upcharge',
            perUnit: pricing.design_surcharge_per_unit,
            total: pricing.design_total,
        },
        { label: 'Base labor', perUnit: pricing.base_labor_per_unit, total: pricing.base_labor_total },
        pricing.design_labor_per_unit > 0 && {
            label: 'Additional design labor',
            perUnit: pricing.design_labor_per_unit,
            total: pricing.design_labor_total,
        },
    ].filter(Boolean);

    const reconciliationShown =
        Math.abs(Number(pricing.stored_surcharge) - Number(pricing.dimension_total + pricing.design_total + pricing.finish_total)) > 0.5;

    return (
        <div className="rounded-xl border border-stone-200 bg-white overflow-hidden">
            <div className="px-3 py-2 bg-stone-50 border-b border-stone-100 flex items-center gap-2">
                <BanknotesIcon className="h-4 w-4 text-stone-600" />
                <h4 className="text-xs font-semibold text-stone-800">Price breakdown</h4>
            </div>
            <table className="w-full text-xs">
                <thead className="text-stone-500 bg-stone-50/40">
                    <tr>
                        <th className="text-left px-3 py-1.5 font-medium">Component</th>
                        <th className="text-right px-3 py-1.5 font-medium">Per unit</th>
                        <th className="text-right px-3 py-1.5 font-medium">Qty</th>
                        <th className="text-right px-3 py-1.5 font-medium">Total</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 tabular-nums">
                    {rows.map((r, i) => (
                        <tr key={i}>
                            <td className="px-3 py-1.5 text-stone-700">{r.label}</td>
                            <td className="px-3 py-1.5 text-right text-stone-600">{formatMoney(r.perUnit)}</td>
                            <td className="px-3 py-1.5 text-right text-stone-500">×{quantity}</td>
                            <td className="px-3 py-1.5 text-right text-stone-800 font-medium">{formatMoney(r.total)}</td>
                        </tr>
                    ))}
                    <tr className="bg-[#6F4E37]/5">
                        <td className="px-3 py-2 text-sm font-bold text-[#6F4E37]">Grand total</td>
                        <td className="px-3 py-2 text-right text-sm font-semibold text-[#6F4E37] tabular-nums">
                            {formatMoney(pricing.unit_total)}
                        </td>
                        <td className="px-3 py-2 text-right text-stone-600">×{quantity}</td>
                        <td className="px-3 py-2 text-right text-base font-bold text-[#6F4E37] tabular-nums">
                            {formatMoney(pricing.grand_total)}
                        </td>
                    </tr>
                </tbody>
            </table>
            {reconciliationShown && (
                <div className="px-3 py-2 text-[11px] text-amber-800 bg-amber-50 border-t border-amber-100 flex items-start gap-1.5">
                    <InformationCircleIcon className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                    <span>
                        Note: the stored <span className="font-medium">customization_surcharge</span> on this cart is{' '}
                        <span className="font-semibold tabular-nums">{formatMoney(pricing.stored_surcharge)}</span>,
                        while the computed surcharges above total{' '}
                        <span className="font-semibold tabular-nums">
                            {formatMoney(pricing.dimension_total + pricing.design_total + pricing.finish_total)}
                        </span>. Check the CartController pricing logic if this looks off.
                    </span>
                </div>
            )}
        </div>
    );
}

/* ─── Pending item card ───────────────────────────────── */

function PendingCard({ item, onZoom, onApprove, onReject, processing }) {
    const isProcessing = processing === item.id;

    return (
        <div className="rounded-2xl border border-stone-200 bg-white shadow-sm overflow-hidden">
            {/* Header */}
            <div className="px-4 py-3 border-b border-stone-100 bg-gradient-to-r from-stone-50 to-white">
                <div className="flex items-start gap-3 flex-wrap">
                    <ZoomableImage
                        src={item.product.image_url}
                        alt={item.product.name}
                        onZoom={onZoom}
                        className="w-14 h-14 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-base font-bold text-stone-900 truncate">
                                {item.product.name}
                            </h3>
                            <Badge tone="brown">#{item.id}</Badge>
                            {item.has_finish_upgrade && (
                                <Badge tone="blue">
                                    <PaintBrushIcon className="h-2.5 w-2.5" /> Standard finish
                                </Badge>
                            )}
                            {item.has_dimension_changes && (
                                <Badge tone="amber">
                                    <ArrowsPointingOutIcon className="h-2.5 w-2.5" />
                                    {item.changed_field_count} dimension change{item.changed_field_count === 1 ? '' : 's'}
                                </Badge>
                            )}
                            {item.has_design_changes && (
                                <Badge tone="purple">
                                    <Squares2X2Icon className="h-2.5 w-2.5" /> Custom design
                                </Badge>
                            )}
                            {!item.has_any_changes && (
                                <Badge tone="stone">
                                    <CheckCircleIcon className="h-2.5 w-2.5" /> Standard configuration
                                </Badge>
                            )}
                        </div>
                        <div className="mt-1 flex items-center gap-3 text-[11px] text-stone-500 flex-wrap">
                            <span className="inline-flex items-center gap-1">
                                <UserCircleIcon className="h-3 w-3" />
                                {item.customer.name}
                                {item.customer.email && ` · ${item.customer.email}`}
                            </span>
                            <span className="inline-flex items-center gap-1">
                                <ClockIcon className="h-3 w-3" />
                                {item.created_at_human}
                            </span>
                            <span className="inline-flex items-center gap-1">
                                <CubeIcon className="h-3 w-3" />
                                Qty {item.quantity}
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Body: two columns */}
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 p-4">
                {/* Left — visuals */}
                <div className="lg:col-span-2 space-y-3">
                    <div>
                        <div className="text-[10px] uppercase tracking-wider font-semibold text-stone-500 mb-1.5">
                            Customer's preview
                        </div>
                        <ZoomableImage
                            src={item.preview_image_url}
                            alt="Customer preview"
                            onZoom={onZoom}
                            className="w-full aspect-[4/3]"
                        />
                    </div>
                    <div>
                        <div className="text-[10px] uppercase tracking-wider font-semibold text-stone-500 mb-1.5">
                            Wood type base
                        </div>
                        <div className="rounded-lg border border-stone-200 bg-white p-2 flex items-center gap-2">
                            <ZoomableImage
                                src={item.variant?.base_image_url}
                                alt="Base"
                                onZoom={onZoom}
                                className="w-16 h-16 shrink-0"
                            />
                            <div className="min-w-0">
                                <div className="text-sm font-semibold text-stone-900 truncate">
                                    {item.variant?.material?.name || item.variant?.name || '—'}
                                </div>
                                <div className="text-[11px] text-stone-500">
                                    Base price {formatMoney(item.variant?.price || 0)}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right — parts + pricing */}
                <div className="lg:col-span-3 space-y-3">
                    <div>
                        <div className="text-[10px] uppercase tracking-wider font-semibold text-stone-500 mb-1.5 flex items-center gap-1.5">
                            <WrenchScrewdriverIcon className="h-3 w-3" />
                            Furniture parts ({item.parts.length})
                        </div>
                        <div className="space-y-2">
                            {item.parts.map((p) => (
                                <PartCard key={p.id} part={p} onZoom={onZoom} />
                            ))}
                        </div>
                    </div>

                    <PricingTable item={item} />
                </div>
            </div>

            {/* Actions */}
            <div className="px-4 py-3 border-t border-stone-100 bg-stone-50/60 flex items-center justify-end gap-2">
                <button
                    type="button"
                    onClick={() => onReject(item)}
                    disabled={isProcessing}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-rose-200 bg-white text-rose-700 hover:bg-rose-50 disabled:opacity-60"
                >
                    <XCircleIcon className="h-4 w-4" />
                    Reject
                </button>
                <button
                    type="button"
                    onClick={() => onApprove(item)}
                    disabled={isProcessing}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm disabled:opacity-60"
                >
                    <CheckCircleIcon className="h-4 w-4" />
                    {isProcessing ? 'Approving…' : 'Approve'}
                </button>
            </div>
        </div>
    );
}

/* ─── Reviewed row ────────────────────────────────────── */

function ReviewedRow({ item, onZoom }) {
    const [expanded, setExpanded] = useState(false);
    const approved = item.customization_status === 'approved';

    return (
        <div className="rounded-xl border border-stone-200 bg-white overflow-hidden">
            <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                className="w-full flex items-center gap-3 px-3 py-2.5 text-left hover:bg-stone-50/60"
            >
                <ZoomableImage
                    src={item.product.image_url}
                    alt={item.product.name}
                    onZoom={onZoom}
                    className="w-10 h-10 shrink-0"
                />
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-stone-900 truncate">
                            {item.product.name}
                        </span>
                        <Badge tone="brown">#{item.id}</Badge>
                        {approved ? (
                            <Badge tone="emerald">
                                <CheckCircleIcon className="h-2.5 w-2.5" /> Approved
                            </Badge>
                        ) : (
                            <Badge tone="rose">
                                <XCircleIcon className="h-2.5 w-2.5" /> Rejected
                            </Badge>
                        )}
                    </div>
                    <div className="text-[11px] text-stone-500 truncate">
                        {item.customer.name} · reviewed {item.reviewed_at_human}
                        {item.reviewed_by && ` by ${item.reviewed_by.name}`}
                        {!approved && item.rejection_reason && ` · “${item.rejection_reason}”`}
                    </div>
                </div>
                <div className="text-right shrink-0">
                    <div className="text-sm font-bold text-stone-900 tabular-nums">
                        {formatMoney(item.pricing.grand_total)}
                    </div>
                    <ChevronDownIcon className={`h-4 w-4 text-stone-400 inline-block transition-transform ${expanded ? 'rotate-180' : ''}`} />
                </div>
            </button>

            {expanded && (
                <div className="px-3 pb-3 pt-1 border-t border-stone-100 grid grid-cols-1 lg:grid-cols-5 gap-3">
                    <div className="lg:col-span-2 space-y-2">
                        <ZoomableImage
                            src={item.preview_image_url}
                            alt="Preview"
                            onZoom={onZoom}
                            className="w-full aspect-[4/3]"
                        />
                    </div>
                    <div className="lg:col-span-3 space-y-2">
                        <div className="space-y-2">
                            {item.parts.map((p) => (
                                <PartCard key={p.id} part={p} onZoom={onZoom} />
                            ))}
                        </div>
                        <PricingTable item={item} />
                    </div>
                </div>
            )}
        </div>
    );
}

/* ─── Main page ───────────────────────────────────────── */

export default function Index({ pending = [], recentlyReviewed = [], counts = {} }) {
    const [tab, setTab] = useState('pending');
    const [lightbox, setLightbox] = useState(null);
    const [rejectTarget, setRejectTarget] = useState(null);
    const [processing, setProcessing] = useState(null);
    const [flash, setFlash] = useState(null);

    const openLightbox = (payload) => setLightbox(payload);
    const closeLightbox = () => setLightbox(null);

    const handleApprove = (item) => {
        if (!confirm(`Approve customization for ${item.product.name} (${item.customer.name})?`)) return;
        setProcessing(item.id);
        router.post(
            route('admin.customization-approvals.approve', item.id),
            {},
            {
                preserveScroll: true,
                onSuccess: () => setFlash({ tone: 'emerald', message: 'Customization approved.' }),
                onFinish: () => setProcessing(null),
            }
        );
    };

    const handleReject = (reason) => {
        if (!rejectTarget) return;
        setProcessing(rejectTarget.id);
        router.post(
            route('admin.customization-approvals.reject', rejectTarget.id),
            { rejection_reason: reason },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setFlash({ tone: 'rose', message: 'Customization rejected.' });
                    setRejectTarget(null);
                },
                onFinish: () => setProcessing(null),
            }
        );
    };

    return (
        <AdminLayout>
            <Head title="Customization Approvals" />

            <div className="py-6">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
                    {/* Header */}
                    <div className="flex items-start justify-between gap-3 flex-wrap">
                        <div>
                            <h1 className="text-2xl font-bold text-stone-900 tracking-tight">
                                Customization Approvals
                            </h1>
                            <p className="mt-1 text-sm text-stone-500">
                                Review every wood type, design choice, dimension change and cost before approving or rejecting.
                            </p>
                        </div>
                    </div>

                    {/* Stats */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <StatCard label="Pending" value={counts.pending ?? 0} tone="amber" />
                        <StatCard label="Approved (14d)" value={counts.approved ?? 0} tone="emerald" />
                        <StatCard label="Rejected (14d)" value={counts.rejected ?? 0} tone="rose" />
                    </div>

                    {/* Flash */}
                    {flash && (
                        <div
                            className={`rounded-xl border px-4 py-3 text-sm flex items-start justify-between gap-3 ${
                                flash.tone === 'rose'
                                    ? 'bg-rose-50 border-rose-200 text-rose-800'
                                    : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                            }`}
                        >
                            <span>{flash.message}</span>
                            <button onClick={() => setFlash(null)} className="opacity-60 hover:opacity-100">
                                <XMarkIcon className="h-4 w-4" />
                            </button>
                        </div>
                    )}

                    {/* Tabs */}
                    <div className="border-b border-stone-200">
                        <nav className="flex gap-1">
                            <button
                                onClick={() => setTab('pending')}
                                className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
                                    tab === 'pending'
                                        ? 'border-[#6F4E37] text-[#6F4E37]'
                                        : 'border-transparent text-stone-500 hover:text-stone-800'
                                }`}
                            >
                                Pending
                                <span className="ml-2 inline-flex items-center justify-center min-w-[1.25rem] h-5 px-1.5 rounded-full bg-[#6F4E37]/10 text-[11px] font-semibold text-[#6F4E37] tabular-nums">
                                    {pending.length}
                                </span>
                            </button>
                            <button
                                onClick={() => setTab('reviewed')}
                                className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
                                    tab === 'reviewed'
                                        ? 'border-[#6F4E37] text-[#6F4E37]'
                                        : 'border-transparent text-stone-500 hover:text-stone-800'
                                }`}
                            >
                                Recently reviewed
                                <span className="ml-2 inline-flex items-center justify-center min-w-[1.25rem] h-5 px-1.5 rounded-full bg-stone-100 text-[11px] font-semibold text-stone-600 tabular-nums">
                                    {recentlyReviewed.length}
                                </span>
                            </button>
                        </nav>
                    </div>

                    {/* Pending list */}
                    {tab === 'pending' && (
                        <div className="space-y-4">
                            {pending.length === 0 && (
                                <div className="rounded-2xl border-2 border-dashed border-stone-200 bg-stone-50/40 px-6 py-12 text-center">
                                    <CheckCircleIcon className="h-10 w-10 mx-auto text-emerald-400" />
                                    <p className="mt-3 text-sm font-medium text-stone-700">All caught up</p>
                                    <p className="text-xs text-stone-500">No customizations waiting for approval.</p>
                                </div>
                            )}
                            {pending.map((item) => (
                                <PendingCard
                                    key={item.id}
                                    item={item}
                                    onZoom={openLightbox}
                                    onApprove={handleApprove}
                                    onReject={setRejectTarget}
                                    processing={processing}
                                />
                            ))}
                        </div>
                    )}

                    {/* Reviewed list */}
                    {tab === 'reviewed' && (
                        <div className="space-y-2">
                            {recentlyReviewed.length === 0 && (
                                <div className="rounded-2xl border-2 border-dashed border-stone-200 bg-stone-50/40 px-6 py-12 text-center">
                                    <ClockIcon className="h-10 w-10 mx-auto text-stone-300" />
                                    <p className="mt-3 text-sm font-medium text-stone-700">No recent reviews</p>
                                    <p className="text-xs text-stone-500">Approved or rejected customizations appear here for 14 days.</p>
                                </div>
                            )}
                            {recentlyReviewed.map((item) => (
                                <ReviewedRow key={item.id} item={item} onZoom={openLightbox} />
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Overlays */}
            <Lightbox open={lightbox} onClose={closeLightbox} />
            <RejectModal
                open={!!rejectTarget}
                onClose={() => setRejectTarget(null)}
                onSubmit={handleReject}
                processing={processing === rejectTarget?.id}
                itemLabel={
                    rejectTarget
                        ? `${rejectTarget.product.name} · ${rejectTarget.customer.name}`
                        : ''
                }
            />
        </AdminLayout>
    );
}
