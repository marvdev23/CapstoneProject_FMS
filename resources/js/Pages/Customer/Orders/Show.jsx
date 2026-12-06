import CustomerLayout from '@/Layouts/CustomerLayout';
import { Head, Link } from '@inertiajs/react';
import { useState } from 'react';
import { formatPrice } from '@/Utils/formatPrice';
import {
    ShoppingBagIcon,
    CurrencyDollarIcon,
    MapPinIcon,
    DocumentTextIcon,
    XMarkIcon,
    PrinterIcon,
    TruckIcon,
    CheckCircleIcon,
    ClockIcon,
    ArrowRightIcon,
    BanknotesIcon,
    CreditCardIcon,
    PencilSquareIcon,
    UserIcon,
    UserGroupIcon,
} from '@heroicons/react/24/outline';
import { CheckCircleIcon as SolidCheckCircle } from '@heroicons/react/24/solid';
import DeliveryRouteMap from '@/Components/DeliveryRouteMap';

/* ──────────────────────────────────────────────────────────────
 * Display-only haversine — used only when the delivery record
 * doesn't yet exist (i.e., before the order ships). Never used for
 * charging; the charged fee is always the snapshot in
 * order.delivery_fee, written from server-side metadata.
 * ────────────────────────────────────────────────────────────── */
function haversineKm(lat1, lng1, lat2, lng2) {
    const R = 6371;
    const toRad = (d) => (d * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
        Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/* ──────────────────────────────────────────────────────────────
 * Variant badge styles — Ordinary (neutral) vs Standard (accent)
 * ────────────────────────────────────────────────────────────── */
const VARIANT_BADGE_CLASSES = {
    ordinary: 'bg-stone-100 text-stone-700 border-stone-200',
    standard: 'bg-amber-50 text-amber-800 border-amber-200',
    default: 'bg-[#6F4E37]/10 text-[#6F4E37] border-[#6F4E37]/20',
};

function getVariantBadgeClass(slug) {
    return VARIANT_BADGE_CLASSES[slug] || VARIANT_BADGE_CLASSES.default;
}

/* ──────────────────────────────────────────────────────────────
 * Payment method label helper
 * ────────────────────────────────────────────────────────────── */
function getPaymentMethodLabel(method) {
    switch (method) {
        case 'paymongo':
        case 'gcash':
            return 'GCash / PayMongo';
        case 'cash':
        case 'cash_on_delivery':
            return 'Cash on Delivery';
        case 'paymaya':
            return 'PayMaya';
        case 'card':
            return 'Credit / Debit Card';
        default:
            return method
                ? method.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
                : 'N/A';
    }
}

function getPaymentTypeLabel(type) {
    switch (type) {
        case 'down_payment':
            return 'Down Payment';
        case 'full_payment':
            return 'Full Payment';
        case 'remaining_balance':
            return 'Remaining Balance';
        default:
            return type
                ? type.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
                : 'Payment';
    }
}

/* ──────────────────────────────────────────────────────────────
 * Presentation-only icon map. Looked up by stage key, so the ORDER
 * comes entirely from the backend (productionStages prop).
 * ────────────────────────────────────────────────────────────── */
const STAGE_ICONS = {
    carpentry:    TruckIcon,
    wood_filling: DocumentTextIcon,
    sanding:      PencilSquareIcon,
    varnishing:   CheckCircleIcon,
};

/* ──────────────────────────────────────────────────────────────
 * Receipt body — now includes tier + distance
 * ────────────────────────────────────────────────────────────── */
function ReceiptBody({
    order,
    payments = [],
    itemsSubtotal = 0,
    customizationTotal = 0,
    deliveryFee = 0,
    deliveryTier = null,
    deliveryDistanceKm = null,
    orderTotal = 0,
    totalPaid = 0,
    remainingBalance = 0,
    paymentMethod = 'N/A',
    paymentDate = null,
}) {
    const row = {
        display: 'flex',
        justifyContent: 'space-between',
        fontSize: '13px',
        padding: '4px 0',
    };
    const label = { color: '#57534e' };
    const value = { color: '#1c1917', fontWeight: 500 };
    const divider = { borderTop: '1px solid #e7e5e4', margin: '12px 0' };
    const sectionTitle = {
        fontSize: '12px',
        fontWeight: 700,
        color: '#57534e',
        textTransform: 'uppercase',
        letterSpacing: '0.05em',
        margin: '0 0 6px 0',
    };

    return (
        <div style={{ fontFamily: 'Arial, Helvetica, sans-serif', color: '#1c1917' }}>
            <div style={{ textAlign: 'center', paddingBottom: '16px', borderBottom: '1px solid #e7e5e4' }}>
                <h2 style={{ fontSize: '22px', fontWeight: 700, margin: 0 }}>Payment Receipt</h2>
                <p style={{ fontSize: '12px', color: '#78716c', margin: '4px 0 0' }}>Official Receipt of Payment</p>
            </div>

            <div style={{ marginTop: '20px' }}>
                <div style={row}>
                    <span style={label}>Order Number</span>
                    <span style={value}>#{order.order_number}</span>
                </div>
                <div style={row}>
                    <span style={label}>Customer</span>
                    <span style={value}>{order.user?.name || 'N/A'}</span>
                </div>
                <div style={row}>
                    <span style={label}>Email</span>
                    <span style={value}>{order.user?.email || 'N/A'}</span>
                </div>
                {paymentDate && (
                    <div style={row}>
                        <span style={label}>Receipt Date</span>
                        <span style={value}>{paymentDate.toLocaleString()}</span>
                    </div>
                )}

                <div style={divider} />
                <div style={{ marginBottom: '8px' }}>
                    <p style={sectionTitle}>Items</p>
                    {order.items?.map((item) => (
                        <div
                            key={item.id}
                            style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                fontSize: '13px',
                                padding: '4px 0',
                                borderBottom: '1px dashed #e7e5e4',
                            }}
                        >
                            <span style={{ color: '#1c1917' }}>
                                {item.product?.name || 'Product'}
                                {item.variant?.name && (
                                    <span
                                        style={{
                                            marginLeft: '6px',
                                            fontSize: '11px',
                                            fontWeight: 600,
                                            padding: '1px 6px',
                                            borderRadius: '999px',
                                            background: item.variant.slug === 'standard' ? '#fef3c7' : '#f5f5f4',
                                            color: item.variant.slug === 'standard' ? '#92400e' : '#44403c',
                                        }}
                                    >
                                        {item.variant.name}
                                    </span>
                                )}
                                <span style={{ color: '#78716c' }}> × {item.quantity}</span>
                                {Number(item.customization_surcharge || 0) > 0 && (
                                    <span style={{ display: 'block', fontSize: '11px', color: '#6F4E37', marginTop: '2px' }}>
                                        + customization surcharge {formatPrice(item.customization_surcharge)}
                                    </span>
                                )}
                            </span>
                            <span style={{ ...value, whiteSpace: 'nowrap' }}>
                                {formatPrice(item.price * item.quantity)}
                            </span>
                        </div>
                    ))}
                </div>

                <div style={divider} />
                <div style={row}>
                    <span style={label}>Subtotal</span>
                    <span style={value}>{formatPrice(itemsSubtotal)}</span>
                </div>
                {customizationTotal > 0 && (
                    <div style={row}>
                        <span style={label}>Customization</span>
                        <span style={value}>+ {formatPrice(customizationTotal)}</span>
                    </div>
                )}
                {deliveryDistanceKm != null && (
                    <div style={row}>
                        <span style={label}>Delivery Distance</span>
                        <span style={value}>{Number(deliveryDistanceKm).toFixed(2)} km</span>
                    </div>
                )}
                <div style={row}>
                    <span style={label}>
                        Delivery Fee{deliveryTier ? ` — ${deliveryTier}` : ''}
                    </span>
                    <span style={value}>
                        {Number(deliveryFee) === 0 ? 'Free' : `+ ${formatPrice(deliveryFee)}`}
                    </span>
                </div>
                <div style={{ ...row, borderTop: '1px solid #e7e5e4', marginTop: '6px', paddingTop: '8px' }}>
                    <span style={{ ...label, fontWeight: 700, color: '#1c1917' }}>Order Total</span>
                    <span style={{ ...value, fontWeight: 700 }}>{formatPrice(orderTotal)}</span>
                </div>

                <div style={divider} />
                <p style={sectionTitle}>Payments Made</p>

                {payments.length === 0 && (
                    <p style={{ fontSize: '12px', color: '#78716c', margin: 0 }}>No payments recorded yet.</p>
                )}

                {payments.map((p) => (
                    <div
                        key={p.id}
                        style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            fontSize: '13px',
                            padding: '6px 0',
                            borderBottom: '1px dashed #e7e5e4',
                        }}
                    >
                        <span style={{ color: '#1c1917' }}>
                            <span style={{ fontWeight: 600 }}>{getPaymentTypeLabel(p.type)}</span>
                            <span style={{ display: 'block', fontSize: '11px', color: '#78716c', marginTop: '2px' }}>
                                {getPaymentMethodLabel(p.method)}
                                {p.paid_at &&
                                    ` · ${new Date(p.paid_at).toLocaleDateString('en-PH', {
                                        month: 'short',
                                        day: 'numeric',
                                        year: 'numeric',
                                    })}`}
                                {p.reference_number && ` · Ref ${p.reference_number}`}
                            </span>
                        </span>
                        <span style={{ ...value, color: '#059669', fontWeight: 600, whiteSpace: 'nowrap' }}>
                            {formatPrice(p.amount)}
                        </span>
                    </div>
                ))}

                <div style={{ ...row, marginTop: '8px' }}>
                    <span style={{ ...label, fontWeight: 700, color: '#1c1917' }}>Total Paid</span>
                    <span style={{ ...value, color: '#059669', fontWeight: 700 }}>{formatPrice(totalPaid)}</span>
                </div>

                <div style={{ ...row, borderTop: '1px solid #e7e5e4', marginTop: '6px', paddingTop: '8px' }}>
                    <span style={{ ...label, fontWeight: 700, color: remainingBalance > 0 ? '#d97706' : '#059669' }}>
                        {remainingBalance > 0 ? 'Remaining Balance' : 'Fully Paid'}
                    </span>
                    <span style={{ ...value, fontWeight: 700, color: remainingBalance > 0 ? '#d97706' : '#059669' }}>
                        {remainingBalance > 0 ? formatPrice(remainingBalance) : '✓'}
                    </span>
                </div>

                <div style={{ ...row, marginTop: '6px' }}>
                    <span style={label}>Payment Method</span>
                    <span style={value}>{paymentMethod}</span>
                </div>

                <div style={divider} />
            </div>

            <div
                style={{
                    marginTop: '24px',
                    paddingTop: '12px',
                    borderTop: '1px solid #e7e5e4',
                    textAlign: 'center',
                    fontSize: '11px',
                    color: '#a8a29e',
                }}
            >
                <p style={{ margin: 0 }}>Thank you for your order!</p>
                <p style={{ margin: '2px 0 0' }}>This receipt serves as proof of payment.</p>
            </div>
        </div>
    );
}

export default function Show({ order, storeLocation, delivery, productionStages = [] }) {
    const [showReceipt, setShowReceipt] = useState(false);

    /* ══════════════════════════════════════════════════════════════
     *  PRODUCTION STAGES — sourced from the backend
     * ══════════════════════════════════════════════════════════════ */
    const stages = productionStages.map((s) => s.key);
    const stageLabels = Object.fromEntries(
        productionStages.map((s) => [s.key, s.label])
    );

    const formatDimensions = (dims) => {
        const parts = [];
        if (dims.length)    parts.push(`${dims.length} in L`);
        if (dims.width)     parts.push(`${dims.width} in W`);
        if (dims.height)    parts.push(`${dims.height} in H`);
        if (dims.thickness) parts.push(`${dims.thickness} in T`);
        return parts.join(' × ') || 'N/A';
    };

    /* ─── Payment resolution ─── */
    const paidPayments = (order.payments || []).filter((p) => p.status === 'paid');
    const primaryPayment = paidPayments[0] || order.payments?.[0] || null;
    const totalPaid = paidPayments.reduce((sum, p) => sum + Number(p.amount || 0), 0);

    const isDownPayment = primaryPayment?.type === 'down_payment';
    const remainingBalance = Math.max(0, Number(order.total || 0) - totalPaid);

    const paymentMethodLabel = primaryPayment ? getPaymentMethodLabel(primaryPayment.method) : 'N/A';

    const paymentDate = primaryPayment?.paid_at
        ? new Date(primaryPayment.paid_at)
        : primaryPayment?.created_at
        ? new Date(primaryPayment.created_at)
        : null;

    /* ─── Pricing breakdown ─── */
    const itemsSubtotal = (order.items || []).reduce(
        (sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 0),
        0
    );
    const customizationTotal = (order.items || []).reduce(
        (sum, item) => sum + Number(item.customization_surcharge || 0),
        0
    );
    const deliveryFee = Number(order.delivery_fee || 0);
    const orderTotal = Number(order.total || 0);

    /* ─── Distance-based delivery info ───
     * Prefer the delivery snapshot (created at ship-time). Fall back
     * to a display-only haversine calc from the pinned coords for
     * orders that haven't shipped yet. Never used for charging.
     */
    const tierLabel = delivery?.tier?.label
        ?? order.delivery_zone
        ?? null;

    let distanceKm = delivery?.distance_km != null
        ? Number(delivery.distance_km)
        : null;

    if (
        distanceKm == null &&
        order.latitude != null &&
        order.longitude != null &&
        storeLocation?.latitude != null &&
        storeLocation?.longitude != null
    ) {
        distanceKm = haversineKm(
            Number(storeLocation.latitude),
            Number(storeLocation.longitude),
            Number(order.latitude),
            Number(order.longitude)
        );
    }

    /* ─── Print handler ─── */
    const handlePrint = () => {
        const printWindow = window.open('', '_blank', 'width=800,height=900');
        if (!printWindow) {
            alert('Please allow pop-ups to print the receipt.');
            return;
        }

        const holder = document.createElement('div');
        holder.innerHTML = document.getElementById('receipt-source')?.innerHTML || '';

        printWindow.document.write(`
            <!doctype html>
            <html>
                <head>
                    <meta charset="utf-8" />
                    <title>Receipt - Order #${order.order_number}</title>
                    <style>
                        * { box-sizing: border-box; }
                        body {
                            margin: 0;
                            padding: 40px;
                            background: #ffffff;
                            color: #1c1917;
                            font-family: Arial, Helvetica, sans-serif;
                        }
                        @page { margin: 20mm; }
                    </style>
                </head>
                <body>${holder.innerHTML}</body>
            </html>
        `);
        printWindow.document.close();

        printWindow.onload = () => {
            printWindow.focus();
            printWindow.print();
        };
    };

    /* ─── Production progress ─── */
    const currentStage = order.production_stage;
    const isProductionComplete = currentStage === 'completed';

    const getStageIndex = (stage) => stages.indexOf(stage);
    const currentIndex = currentStage ? getStageIndex(currentStage) : -1;

    const isStageCompleted = (stage) => {
        if (isProductionComplete) return true;
        const idx = getStageIndex(stage);
        return idx < currentIndex;
    };
    const isStageCurrent = (stage) => currentStage === stage;

    const showProgress = ['processing', 'shipped', 'delivered', 'completed'].includes(order.status);

    let progressLabel = '';
    if (isProductionComplete) {
        progressLabel = 'Production Completed';
    } else if (currentStage) {
        progressLabel = `In Progress: ${stageLabels[currentStage] || currentStage}`;
    } else {
        progressLabel = 'Awaiting Production';
    }

    /* ─── Delivery map helpers ─── */
    const customerLocation =
        order.latitude && order.longitude
            ? {
                  latitude: Number(order.latitude),
                  longitude: Number(order.longitude),
                  address: order.shipping_address,
              }
            : null;

    const getTruckPlacement = (status) => {
        switch (status) {
            case 'picked_up': return 'start';
            case 'in_transit': return 'middle';
            case 'delivered': return 'end';
            case 'completed': return 'end';
            case 'failed': return 'start';
            default: return 'start';
        }
    };

    const getDeliveryLabel = (status) => {
        switch (status) {
            case 'picked_up': return 'Picked Up — awaiting dispatch';
            case 'in_transit': return 'In Transit — on the way to you';
            case 'delivered': return 'Delivered — arrived at your location';
            case 'completed': return 'Completed — delivered and paid';
            case 'failed': return 'Delivery Failed';
            default: return 'Preparing for delivery';
        }
    };

    const getDeliveryBadgeColor = (status) => {
        switch (status) {
            case 'delivered':
            case 'completed':
                return 'bg-emerald-100 text-emerald-800';
            case 'in_transit':
                return 'bg-blue-100 text-blue-800';
            case 'picked_up':
                return 'bg-amber-100 text-amber-800';
            case 'failed':
                return 'bg-rose-100 text-rose-800';
            default:
                return 'bg-stone-100 text-stone-700';
        }
    };

    const effectiveDeliveryStatus = order.status === 'completed' ? 'completed' : delivery?.status;
    const truckPlacement = getTruckPlacement(effectiveDeliveryStatus);

    /* ── Delivery Team visibility ──
       Show the driver + assistant card only once the order has been shipped.
       The driver must exist on the delivery record. */
    const showDeliveryTeam =
        ['shipped', 'delivered', 'completed'].includes(order.status)
        && !!delivery?.driver;

    const getItemImage = (item) => {
        if (item.variant?.images?.length > 0) return `/storage/${item.variant.images[0].path}`;
        if (item.product?.images?.length > 0) return `/storage/${item.product.images[0].path}`;
        return null;
    };

    const statusBadgeClass =
        order.status === 'completed'  ? 'bg-emerald-100 text-emerald-800'
        : order.status === 'delivered'? 'bg-emerald-100 text-emerald-800'
        : order.status === 'cancelled'? 'bg-rose-100 text-rose-800'
        : order.status === 'processing'? 'bg-amber-100 text-amber-800'
        : order.status === 'shipped'  ? 'bg-blue-100 text-blue-800'
        : order.status === 'accepted' ? 'bg-blue-100 text-blue-800'
        : 'bg-stone-100 text-stone-700';

    const paymentStatusBadgeClass =
        order.payment_status === 'paid'          ? 'bg-emerald-100 text-emerald-800'
        : order.payment_status === 'partially_paid'? 'bg-amber-100 text-amber-800'
        : 'bg-yellow-100 text-yellow-800';

    return (
        <CustomerLayout>
            <Head title={`Order #${order.order_number}`} />

            <div className="py-4 sm:py-6">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="bg-white rounded-xl shadow-sm border border-stone-200/60 overflow-hidden">
                        {/* HEADER */}
                        <div className="p-4 sm:p-6 border-b border-stone-200/60">
                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <ShoppingBagIcon className="h-5 w-5 text-[#6F4E37]" />
                                        <h1 className="text-xl font-bold text-stone-900">
                                            Order #{order.order_number}
                                        </h1>
                                    </div>
                                    <p className="text-sm text-stone-500 mt-1">
                                        Placed on{' '}
                                        {new Date(order.created_at).toLocaleDateString('en-PH', {
                                            month: 'long', day: 'numeric', year: 'numeric',
                                        })}{' '}
                                        at{' '}
                                        {new Date(order.created_at).toLocaleTimeString('en-PH', {
                                            hour: '2-digit', minute: '2-digit',
                                        })}
                                    </p>
                                </div>
                                <button
                                    onClick={() => setShowReceipt(true)}
                                    className="inline-flex items-center px-4 py-2 bg-[#6F4E37] text-white text-sm font-medium rounded-lg hover:bg-[#5A3E2B] transition shadow-sm focus:outline-none focus:ring-2 focus:ring-[#6F4E37]/50 self-start sm:self-auto"
                                >
                                    <DocumentTextIcon className="h-4 w-4 mr-1.5" />
                                    View Receipt
                                </button>
                            </div>

                            <div className="mt-4 flex flex-wrap items-center gap-2">
                                <span className={`inline-flex items-center px-3 py-1.5 rounded-full text-xs font-semibold ${statusBadgeClass}`}>
                                    Order: {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                                </span>
                                <span className={`inline-flex items-center px-3 py-1.5 rounded-full text-xs font-semibold ${paymentStatusBadgeClass}`}>
                                    Payment:{' '}
                                    {order.payment_status === 'partially_paid'
                                        ? 'Partially Paid'
                                        : order.payment_status.charAt(0).toUpperCase() + order.payment_status.slice(1)}
                                </span>
                                {primaryPayment && (
                                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-stone-100 text-stone-700">
                                        {primaryPayment.method === 'paymongo' || primaryPayment.method === 'gcash' ? (
                                            <CreditCardIcon className="h-3.5 w-3.5" />
                                        ) : (
                                            <BanknotesIcon className="h-3.5 w-3.5" />
                                        )}
                                        {paymentMethodLabel}
                                    </span>
                                )}
                            </div>
                        </div>

                        {/* PRODUCTION PROGRESS */}
                        {showProgress && (
                            <div className="p-4 sm:p-6 border-b border-stone-200/60 bg-stone-50/40">
                                <div className="flex items-center justify-between mb-3">
                                    <h2 className="text-base font-semibold text-stone-900 flex items-center gap-2">
                                        <TruckIcon className="h-5 w-5 text-[#6F4E37]" />
                                        Production Progress
                                    </h2>
                                    <span className="text-sm font-medium text-stone-600">{progressLabel}</span>
                                </div>

                                <div className="flex items-center gap-2 overflow-x-auto py-1">
                                    {stages.map((stage, idx) => {
                                        const completed = isStageCompleted(stage);
                                        const current = isStageCurrent(stage);
                                        const Icon = STAGE_ICONS[stage] || CheckCircleIcon;
                                        const label = stageLabels[stage] || stage;
                                        const isLast = idx === stages.length - 1;

                                        return (
                                            <div key={stage} className="flex items-center flex-shrink-0">
                                                <div
                                                    className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                                                        completed
                                                            ? 'bg-emerald-100 text-emerald-800'
                                                            : current
                                                            ? 'bg-blue-100 text-blue-800 ring-2 ring-blue-300'
                                                            : 'bg-stone-100 text-stone-400'
                                                    }`}
                                                >
                                                    {completed ? (
                                                        <SolidCheckCircle className="h-4 w-4" />
                                                    ) : current ? (
                                                        <ClockIcon className="h-4 w-4 animate-pulse" />
                                                    ) : (
                                                        <Icon className="h-4 w-4 opacity-40" />
                                                    )}
                                                    <span className="whitespace-nowrap">{label}</span>
                                                </div>
                                                {!isLast && (
                                                    <ArrowRightIcon className="h-4 w-4 text-stone-300 mx-1 flex-shrink-0" />
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>

                                {order.status === 'processing' && (
                                    <div className="mt-3 text-sm text-stone-600">
                                        {isProductionComplete ? (
                                            <p className="text-emerald-700 font-medium flex items-center gap-1">
                                                <SolidCheckCircle className="h-4 w-4" />
                                                Production completed! Your order will be shipped soon.
                                            </p>
                                        ) : currentStage ? (
                                            <p>
                                                Current: <strong>{stageLabels[currentStage] || currentStage}</strong>
                                                {(() => {
                                                    const nextIdx = currentIndex + 1;
                                                    if (nextIdx < stages.length) {
                                                        return ` → Next: ${stageLabels[stages[nextIdx]] || stages[nextIdx]}`;
                                                    }
                                                    return ' (final stage)';
                                                })()}
                                            </p>
                                        ) : (
                                            <p>Production will begin shortly.</p>
                                        )}
                                    </div>
                                )}
                                {(order.status === 'shipped' ||
                                    order.status === 'delivered' ||
                                    order.status === 'completed') && (
                                    <div className="mt-3 text-sm text-emerald-700 font-medium flex items-center gap-1">
                                        <SolidCheckCircle className="h-4 w-4" />
                                        All production stages completed – order has been{' '}
                                        {order.status === 'completed' ? 'completed' : order.status}.
                                    </div>
                                )}
                            </div>
                        )}

                        {/* ── YOUR DELIVERY TEAM ── */}
                        {showDeliveryTeam && (
                            <div className="p-4 sm:p-6 border-b border-stone-200/60 bg-emerald-50/30">
                                <h2 className="text-base font-semibold text-stone-900 mb-3 flex items-center gap-2">
                                    <UserGroupIcon className="h-5 w-5 text-[#6F4E37]" />
                                    Your Delivery Team
                                </h2>
                                <p className="text-sm text-stone-600 mb-4">
                                    These are the people delivering your order. Please verify their identity when they arrive.
                                </p>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    {/* Driver card */}
                                    <div className="bg-white rounded-xl border border-stone-200 p-4 flex items-center gap-4">
                                        <div className="h-16 w-16 rounded-full overflow-hidden border-2 border-[#6F4E37]/30 bg-stone-100 flex items-center justify-center flex-shrink-0">
                                            {delivery.driver.photo_path ? (
                                                <img
                                                    src={`/storage/${delivery.driver.photo_path}`}
                                                    alt={delivery.driver.name}
                                                    className="h-full w-full object-cover"
                                                />
                                            ) : (
                                                <UserIcon className="h-8 w-8 text-stone-400" />
                                            )}
                                        </div>
                                        <div className="min-w-0">
                                            <p className="text-[10px] font-bold uppercase tracking-wider text-[#6F4E37]">
                                                Driver
                                            </p>
                                            <p className="text-base font-bold text-stone-900 truncate">
                                                {delivery.driver.name}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Assistant card — only if the driver has an assistant set */}
                                    {delivery.driver.assistant_name && (
                                        <div className="bg-white rounded-xl border border-stone-200 p-4 flex items-center gap-4">
                                            <div className="h-16 w-16 rounded-full overflow-hidden border-2 border-stone-300 bg-stone-100 flex items-center justify-center flex-shrink-0">
                                                {delivery.driver.assistant_photo_path ? (
                                                    <img
                                                        src={`/storage/${delivery.driver.assistant_photo_path}`}
                                                        alt={delivery.driver.assistant_name}
                                                        className="h-full w-full object-cover"
                                                    />
                                                ) : (
                                                    <UserIcon className="h-8 w-8 text-stone-400" />
                                                )}
                                            </div>
                                            <div className="min-w-0">
                                                <p className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
                                                    Delivery Assistant
                                                </p>
                                                <p className="text-base font-bold text-stone-900 truncate">
                                                    {delivery.driver.assistant_name}
                                                </p>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* DELIVERY ROUTE MAP */}
                        {customerLocation && (
                            <div className="p-4 sm:p-6 border-b border-stone-200/60">
                                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                                    <h2 className="text-base font-semibold text-stone-900 flex items-center gap-2">
                                        <MapPinIcon className="h-5 w-5 text-[#6F4E37]" />
                                        Delivery Route
                                    </h2>
                                    <span className="text-xs text-stone-500">
                                        From our store to your pinned location
                                        {distanceKm != null && (
                                            <span className="ml-1 font-medium text-stone-700">
                                                · {distanceKm.toFixed(2)} km
                                            </span>
                                        )}
                                    </span>
                                </div>

                                {delivery && (
                                    <div className={`mb-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium ${getDeliveryBadgeColor(effectiveDeliveryStatus)}`}>
                                        <TruckIcon className="h-3.5 w-3.5" />
                                        {getDeliveryLabel(effectiveDeliveryStatus)}
                                    </div>
                                )}

                                <DeliveryRouteMap
                                    store={storeLocation}
                                    customer={customerLocation}
                                    height={360}
                                    showTruck={true}
                                    truckPosition={truckPlacement}
                                    tierLabel={tierLabel}
                                    deliveryFee={deliveryFee}
                                />
                            </div>
                        )}

                        {/* ORDER ITEMS */}
                        <div className="p-4 sm:p-6 border-b border-stone-200/60">
                            <h2 className="text-base font-semibold text-stone-900 mb-4 flex items-center gap-2">
                                <ShoppingBagIcon className="h-4 w-4 text-stone-400" />
                                Items Ordered
                            </h2>

                            <div className="border border-stone-200 rounded-lg overflow-hidden">
                                <div className="hidden sm:grid grid-cols-12 gap-3 px-4 py-2 bg-stone-50 border-b border-stone-200 text-xs font-semibold text-stone-500 uppercase tracking-wide">
                                    <div className="col-span-6">Item</div>
                                    <div className="col-span-2 text-center">Qty</div>
                                    <div className="col-span-2 text-right">Unit Price</div>
                                    <div className="col-span-2 text-right">Total</div>
                                </div>

                                <div className="divide-y divide-stone-100">
                                    {order.items.map((item) => {
                                        const imageUrl = getItemImage(item);
                                        const unitPrice = Number(item.price || 0);
                                        const qty = Number(item.quantity || 0);
                                        const lineTotal = unitPrice * qty;
                                        const surcharge = Number(item.customization_surcharge || 0);

                                        return (
                                            <div key={item.id} className="px-4 py-4">
                                                <div className="hidden sm:grid grid-cols-12 gap-3 items-start">
                                                    <div className="col-span-6 flex items-start gap-3 min-w-0">
                                                        {imageUrl && (
                                                            <img
                                                                src={imageUrl}
                                                                alt={item.product?.name}
                                                                className="h-14 w-14 object-cover rounded-lg border border-stone-200 flex-shrink-0"
                                                            />
                                                        )}
                                                        <div className="min-w-0">
                                                            <p className="text-sm font-medium text-stone-900 flex flex-wrap items-center gap-2">
                                                                <span className="truncate">{item.product?.name || 'Product'}</span>
                                                                {item.variant?.name && (
                                                                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide border ${getVariantBadgeClass(item.variant.slug)}`}>
                                                                        {item.variant.name}
                                                                    </span>
                                                                )}
                                                            </p>
                                                            {item.variant?.description && (
                                                                <p className="text-xs text-stone-500 mt-0.5 italic">{item.variant.description}</p>
                                                            )}
                                                            {item.finish_name && (
                                                                <p className="text-xs text-stone-500 mt-0.5">Finish: {item.finish_name}</p>
                                                            )}
                                                            {item.customization_data?.parts && (
                                                                <div className="mt-1">
                                                                    <p className="text-xs font-medium text-stone-600">Custom Dimensions:</p>
                                                                    <div className="ml-2 space-y-0.5">
                                                                        {Object.entries(item.customization_data.parts).map(([partId, dims]) => {
                                                                            const part = item.product?.parts?.find((p) => p.id == partId);
                                                                            return (
                                                                                <div key={partId} className="text-xs text-stone-500">
                                                                                    {part?.name || 'Part'}: {formatDimensions(dims)}
                                                                                </div>
                                                                            );
                                                                        })}
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                    <div className="col-span-2 text-center text-sm text-stone-700 self-center">{qty}</div>
                                                    <div className="col-span-2 text-right text-sm text-stone-700 self-center">{formatPrice(unitPrice)}</div>
                                                    <div className="col-span-2 text-right text-sm font-semibold text-stone-900 self-center">{formatPrice(lineTotal)}</div>
                                                </div>

                                                <div className="sm:hidden flex items-start gap-3">
                                                    {imageUrl && (
                                                        <img
                                                            src={imageUrl}
                                                            alt={item.product?.name}
                                                            className="h-14 w-14 object-cover rounded-lg border border-stone-200 flex-shrink-0"
                                                        />
                                                    )}
                                                    <div className="flex-1 min-w-0">
                                                        <p className="text-sm font-medium text-stone-900 flex flex-wrap items-center gap-2">
                                                            <span>{item.product?.name || 'Product'}</span>
                                                            {item.variant?.name && (
                                                                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide border ${getVariantBadgeClass(item.variant.slug)}`}>
                                                                    {item.variant.name}
                                                                </span>
                                                            )}
                                                        </p>
                                                        {item.finish_name && (
                                                            <p className="text-xs text-stone-500 mt-0.5">Finish: {item.finish_name}</p>
                                                        )}
                                                        <p className="text-xs text-stone-500 mt-1">{formatPrice(unitPrice)} × {qty}</p>
                                                        <p className="text-sm font-semibold text-stone-900 mt-1">{formatPrice(lineTotal)}</p>
                                                    </div>
                                                </div>

                                                {surcharge > 0 && (
                                                    <div className="mt-2 sm:ml-[68px] text-xs text-[#6F4E37] flex items-center justify-between sm:justify-start sm:gap-2">
                                                        <span>+ Customization surcharge</span>
                                                        <span className="font-medium">{formatPrice(surcharge)}</span>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>

                        {/* PRICING SUMMARY */}
                        <div className="p-4 sm:p-6 border-b border-stone-200/60">
                            <h2 className="text-base font-semibold text-stone-900 mb-4 flex items-center gap-2">
                                <CurrencyDollarIcon className="h-4 w-4 text-stone-400" />
                                Payment Summary
                            </h2>

                            <div className="max-w-md ml-auto">
                                <div className="border border-stone-200 rounded-lg overflow-hidden">
                                    <div className="divide-y divide-stone-100 text-sm">
                                        <div className="flex justify-between px-4 py-2.5">
                                            <span className="text-stone-600">Subtotal ({order.items.length} item{order.items.length === 1 ? '' : 's'})</span>
                                            <span className="text-stone-900 font-medium">{formatPrice(itemsSubtotal)}</span>
                                        </div>

                                        {customizationTotal > 0 && (
                                            <div className="flex justify-between px-4 py-2.5">
                                                <span className="text-stone-600">Customization</span>
                                                <span className="text-[#6F4E37] font-medium">+ {formatPrice(customizationTotal)}</span>
                                            </div>
                                        )}

                                        {distanceKm != null && (
                                            <div className="flex justify-between px-4 py-2.5">
                                                <span className="text-stone-600 flex items-center gap-1">
                                                    <MapPinIcon className="h-3.5 w-3.5" />
                                                    Delivery Distance
                                                </span>
                                                <span className="text-stone-900 font-mono">
                                                    {distanceKm.toFixed(2)} km
                                                </span>
                                            </div>
                                        )}

                                        <div className="flex justify-between px-4 py-2.5">
                                            <span className="text-stone-600">
                                                Delivery Fee
                                                {tierLabel && (
                                                    <span className="block text-xs text-stone-400 font-normal">
                                                        {tierLabel}
                                                    </span>
                                                )}
                                            </span>
                                            <span className="text-stone-900 font-medium">
                                                {deliveryFee === 0
                                                    ? <span className="text-emerald-600">Free</span>
                                                    : <>+ {formatPrice(deliveryFee)}</>}
                                            </span>
                                        </div>

                                        <div className="flex justify-between px-4 py-3 bg-stone-50">
                                            <span className="text-stone-900 font-semibold">Order Total</span>
                                            <span className="text-stone-900 font-bold text-base">{formatPrice(orderTotal)}</span>
                                        </div>

                                        <div className="flex justify-between px-4 py-2.5">
                                            <span className="text-stone-600">Amount Paid</span>
                                            <span className="text-emerald-700 font-semibold">− {formatPrice(totalPaid)}</span>
                                        </div>

                                        <div className={`flex justify-between px-4 py-3 ${remainingBalance > 0 ? 'bg-amber-50' : 'bg-emerald-50'}`}>
                                            <span className={`font-semibold ${remainingBalance > 0 ? 'text-amber-900' : 'text-emerald-900'}`}>
                                                {remainingBalance > 0 ? 'Remaining Balance' : 'Fully Paid'}
                                            </span>
                                            <span className={`font-bold text-base ${remainingBalance > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
                                                {remainingBalance > 0 ? formatPrice(remainingBalance) : '✓'}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {primaryPayment && (
                                    <div className="mt-3 text-xs text-stone-500 space-y-1">
                                        <p><span className="font-medium text-stone-600">Payment method: </span>{paymentMethodLabel}</p>
                                        {paymentDate && (
                                            <p>
                                                <span className="font-medium text-stone-600">Paid on: </span>
                                                {paymentDate.toLocaleString('en-PH', {
                                                    month: 'short', day: 'numeric', year: 'numeric',
                                                    hour: '2-digit', minute: '2-digit',
                                                })}
                                            </p>
                                        )}
                                        {isDownPayment && remainingBalance > 0 && (
                                            <p className="text-amber-700 font-medium mt-2">
                                                A 50% down payment was made. The remaining balance is due upon delivery.
                                            </p>
                                        )}
                                    </div>
                                )}

                                <div className="mt-4 flex justify-end">
                                    <button
                                        onClick={() => setShowReceipt(true)}
                                        className="inline-flex items-center px-4 py-2 bg-stone-100 text-stone-700 text-sm font-medium rounded-lg hover:bg-stone-200 transition"
                                    >
                                        <PrinterIcon className="h-4 w-4 mr-2" />
                                        View / Print Receipt
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* ALL PAYMENTS */}
                        {order.payments.length > 1 && (
                            <div className="p-4 sm:p-6 border-t border-stone-200/60">
                                <h2 className="text-base font-semibold text-stone-900 mb-3 flex items-center gap-2">
                                    <BanknotesIcon className="h-4 w-4 text-stone-400" />
                                    Payment History
                                </h2>
                                <div className="border border-stone-200 rounded-lg overflow-hidden">
                                    <div className="divide-y divide-stone-100 text-sm">
                                        {order.payments.map((p) => (
                                            <div key={p.id} className="flex justify-between items-center px-4 py-2.5">
                                                <div>
                                                    <p className="font-medium text-stone-900 capitalize">
                                                        {p.type === 'down_payment' ? 'Down Payment'
                                                            : p.type === 'remaining_balance' ? 'Remaining Balance'
                                                            : 'Full Payment'}
                                                    </p>
                                                    <p className="text-xs text-stone-500">
                                                        {getPaymentMethodLabel(p.method)}
                                                        {p.paid_at &&
                                                            ` · ${new Date(p.paid_at).toLocaleDateString('en-PH', {
                                                                month: 'short', day: 'numeric', year: 'numeric',
                                                            })}`}
                                                    </p>
                                                </div>
                                                <div className="text-right">
                                                    <p className="font-semibold text-stone-900">{formatPrice(p.amount)}</p>
                                                    <p className={`text-xs font-medium capitalize ${p.status === 'paid' ? 'text-emerald-600' : 'text-stone-500'}`}>
                                                        {p.status}
                                                    </p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* SHIPPING ADDRESS — now shows tier + distance + coords */}
                        <div className="p-4 sm:p-6 border-t border-stone-200/60">
                            <h2 className="text-base font-semibold text-stone-900 mb-3 flex items-center gap-2">
                                <MapPinIcon className="h-4 w-4 text-stone-400" />
                                Delivery Location
                            </h2>
                            <div className="text-sm text-stone-700 space-y-1.5">
                                <p>{order.shipping_address}</p>

                                {tierLabel && (
                                    <p className="text-stone-500">
                                        Delivery Tier:{' '}
                                        <span className="font-medium text-stone-700">{tierLabel}</span>
                                    </p>
                                )}

                                {distanceKm != null && (
                                    <p className="text-stone-500">
                                        Distance from store:{' '}
                                        <span className="font-medium text-stone-700 font-mono">
                                            {distanceKm.toFixed(2)} km
                                        </span>
                                        {order.latitude != null && order.longitude != null && (
                                            <span className="ml-2 text-xs text-stone-400 font-mono">
                                                ({Number(order.latitude).toFixed(6)}, {Number(order.longitude).toFixed(6)})
                                            </span>
                                        )}
                                    </p>
                                )}

                                {order.notes && (
                                    <div className="mt-2 flex items-start gap-1 text-stone-500">
                                        <DocumentTextIcon className="h-4 w-4 flex-shrink-0 mt-0.5" />
                                        <p>{order.notes}</p>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* BACK BUTTON */}
                        <div className="p-4 border-t border-stone-200/60">
                            <Link
                                href={route('customer.orders.index')}
                                className="inline-flex items-center text-sm text-stone-500 hover:text-[#6F4E37] transition-colors"
                            >
                                ← Back to Orders
                            </Link>
                        </div>
                    </div>
                </div>
            </div>

            {/* RECEIPT MODAL */}
            {showReceipt && (
                <div
                    className="fixed inset-0 isolate"
                    style={{ zIndex: 99999 }}
                    aria-labelledby="modal-title"
                    role="dialog"
                    aria-modal="true"
                >
                    <div
                        className="fixed inset-0 bg-stone-900/50 backdrop-blur-sm transition-opacity"
                        onClick={() => setShowReceipt(false)}
                        aria-hidden="true"
                    />

                    <div className="fixed inset-0 flex items-center justify-center p-4 sm:p-6">
                        <div
                            className="relative flex flex-col w-full max-w-3xl max-h-[90vh] sm:max-h-[85vh] bg-white rounded-2xl shadow-xl overflow-hidden"
                            style={{ zIndex: 100000 }}
                        >
                            <button
                                onClick={() => setShowReceipt(false)}
                                className="absolute top-3 right-3 z-10 p-1.5 rounded-full bg-white/90 text-stone-400 hover:text-stone-600 hover:bg-stone-100 focus:outline-none focus:ring-2 focus:ring-[#6F4E37]/40"
                                aria-label="Close receipt"
                            >
                                <XMarkIcon className="h-6 w-6" />
                            </button>

                            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-6 py-8 sm:p-8">
                                <div id="receipt-source">
                                    <ReceiptBody
                                        order={order}
                                        payments={paidPayments}
                                        itemsSubtotal={itemsSubtotal}
                                        customizationTotal={customizationTotal}
                                        deliveryFee={deliveryFee}
                                        deliveryTier={tierLabel}
                                        deliveryDistanceKm={distanceKm}
                                        orderTotal={orderTotal}
                                        totalPaid={totalPaid}
                                        remainingBalance={remainingBalance}
                                        paymentMethod={paymentMethodLabel}
                                        paymentDate={paymentDate}
                                    />
                                </div>
                            </div>

                            <div className="flex-shrink-0 border-t border-stone-200 bg-stone-50 px-6 py-4 flex justify-center gap-4">
                                <button
                                    onClick={handlePrint}
                                    className="inline-flex items-center px-4 py-2 bg-[#6F4E37] text-white text-sm font-medium rounded-lg hover:bg-[#5A3E2B] transition shadow-sm focus:outline-none focus:ring-2 focus:ring-[#6F4E37]/50"
                                >
                                    <PrinterIcon className="h-4 w-4 mr-2" />
                                    Print Receipt
                                </button>
                                <button
                                    onClick={() => setShowReceipt(false)}
                                    className="inline-flex items-center px-4 py-2 bg-stone-200 text-stone-700 text-sm font-medium rounded-lg hover:bg-stone-300 transition"
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </CustomerLayout>
    );
}
