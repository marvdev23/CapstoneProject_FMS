import AdminLayout from '@/Layouts/AdminLayout';
import { Head, Link, usePage } from '@inertiajs/react';
import {
    CubeIcon,
    ClockIcon,
    ExclamationTriangleIcon,
    TruckIcon,
    UserCircleIcon,
    SparklesIcon,
    ShoppingBagIcon,
    WrenchScrewdriverIcon,
    ClipboardDocumentListIcon,
    UserGroupIcon,
    BeakerIcon,
    CheckCircleIcon,
    ArrowRightIcon,
    BuildingStorefrontIcon,
} from '@heroicons/react/24/outline';

/* ─── Helpers ─── */
const STATUS_STYLES = {
    pending:    { bg: 'bg-amber-50',   text: 'text-amber-700',   dot: 'bg-amber-400',   bar: 'bg-amber-400'   },
    accepted:   { bg: 'bg-blue-50',    text: 'text-blue-700',    dot: 'bg-blue-400',    bar: 'bg-blue-500'    },
    processing: { bg: 'bg-indigo-50',  text: 'text-indigo-700',  dot: 'bg-indigo-400',  bar: 'bg-indigo-500'  },
    shipped:    { bg: 'bg-cyan-50',    text: 'text-cyan-700',    dot: 'bg-cyan-400',    bar: 'bg-cyan-500'    },
    delivered:  { bg: 'bg-emerald-50', text: 'text-emerald-700', dot: 'bg-emerald-400', bar: 'bg-emerald-500' },
    cancelled:  { bg: 'bg-rose-50',    text: 'text-rose-700',    dot: 'bg-rose-400',    bar: 'bg-rose-500'    },
    failed:     { bg: 'bg-rose-50',    text: 'text-rose-700',    dot: 'bg-rose-400',    bar: 'bg-rose-500'    },
    assigned:   { bg: 'bg-blue-50',    text: 'text-blue-700',    dot: 'bg-blue-400',    bar: 'bg-blue-500'    },
    picked_up:  { bg: 'bg-amber-50',   text: 'text-amber-700',   dot: 'bg-amber-400',   bar: 'bg-amber-400'   },
    in_transit: { bg: 'bg-indigo-50',  text: 'text-indigo-700',  dot: 'bg-indigo-400',  bar: 'bg-indigo-500'  },
    default:    { bg: 'bg-stone-100',  text: 'text-stone-700',   dot: 'bg-stone-400',   bar: 'bg-stone-400'   },
};

const prettyLabel = (s) =>
    String(s || '')
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());

const statusStyle = (s) => STATUS_STYLES[s] || STATUS_STYLES.default;

const formatNum = (n) => new Intl.NumberFormat('en-PH').format(Number(n) || 0);

const timeAgo = (iso) => {
    if (!iso) return '—';
    const then = new Date(iso).getTime();
    if (Number.isNaN(then)) return '—';
    const diff = Math.max(0, Date.now() - then);
    const mins = Math.floor(diff / 60000);
    if (mins < 1)   return 'just now';
    if (mins < 60)  return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 7)   return `${days}d ago`;
    return new Date(iso).toLocaleDateString('en-PH', { month: 'short', day: 'numeric' });
};

export default function Dashboard({
    stats = {},
    orderStatusCounts = {},
    deliveryStatusCounts = {},
    poStatusCounts = {},
    mrStatusCounts = {},
    productionPipeline = {},
    lowStockMaterials = [],
    recentOrders = [],
    recentMaterialRequests = [],
}) {
    const { auth } = usePage().props;
    const user = auth?.user;

    const hour = new Date().getHours();
    const timeGreeting =
        hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

    const todayLabel = new Date().toLocaleDateString('en-PH', {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
    });

    /* ─── Primary KPI cards ─── */
    const kpiCards = [
        {
            title: 'Pending Orders',
            value: stats.pendingOrders ?? 0,
            subtitle: `${formatNum(stats.processingOrders ?? 0)} in production`,
            href: route('admin.orders.index', { status: 'pending' }),
            icon: ClockIcon,
            accent: 'text-amber-600',
            bg: 'bg-amber-50',
            border: 'hover:border-amber-200',
        },
        {
            title: 'Orders In Production',
            value: stats.processingOrders ?? 0,
            subtitle: `${formatNum(stats.shippedOrders ?? 0)} ready to ship`,
            href: route('admin.orders.index', { status: 'processing' }),
            icon: WrenchScrewdriverIcon,
            accent: 'text-indigo-600',
            bg: 'bg-indigo-50',
            border: 'hover:border-indigo-200',
        },
        {
            title: 'Low Stock Materials',
            value: stats.lowStockCount ?? 0,
            subtitle: `${formatNum(stats.outOfStockCount ?? 0)} out of stock`,
            href: route('admin.materials.index', { filter: 'low_stock' }),
            icon: ExclamationTriangleIcon,
            accent: 'text-rose-600',
            bg: 'bg-rose-50',
            border: 'hover:border-rose-200',
        },
        {
            title: 'Pending Deliveries',
            value: stats.pendingDeliveries ?? 0,
            subtitle: `${formatNum(stats.inTransitDeliveries ?? 0)} in transit`,
            href: route('admin.orders.index'),
            icon: TruckIcon,
            accent: 'text-cyan-600',
            bg: 'bg-cyan-50',
            border: 'hover:border-cyan-200',
        },
    ];

    /* ─── Secondary quick stats ─── */
    const quickStats = [
        {
            label: 'Total Orders',
            value: formatNum(stats.totalOrders ?? 0),
            icon: ShoppingBagIcon,
            accent: 'text-stone-800',
        },
        {
            label: 'Products',
            value: `${formatNum(stats.activeProducts ?? 0)} / ${formatNum(stats.totalProducts ?? 0)}`,
            hint: 'active / total',
            icon: CubeIcon,
            accent: 'text-emerald-700',
        },
        {
            label: 'Materials',
            value: `${formatNum(stats.activeMaterials ?? 0)} / ${formatNum(stats.totalMaterials ?? 0)}`,
            hint: 'active / total',
            icon: BeakerIcon,
            accent: 'text-[#6F4E37]',
        },
        {
            label: 'Customers',
            value: formatNum(stats.totalCustomers ?? 0),
            icon: UserGroupIcon,
            accent: 'text-blue-700',
        },
        {
            label: 'Drivers',
            value: formatNum(stats.totalDrivers ?? 0),
            icon: TruckIcon,
            accent: 'text-cyan-700',
        },
        {
            label: 'Suppliers',
            value: formatNum(stats.totalSuppliers ?? 0),
            icon: BuildingStorefrontIcon,
            accent: 'text-purple-700',
        },
    ];

    /* ─── Order status breakdown ─── */
    const orderBreakdown = ['pending', 'accepted', 'processing', 'shipped', 'delivered', 'cancelled']
        .map((status) => ({
            status,
            label: prettyLabel(status),
            count: Number(orderStatusCounts[status] ?? 0),
            style: statusStyle(status),
        }))
        .filter((s) => s.count > 0 || ['pending', 'processing', 'shipped', 'delivered'].includes(s.status));

    const maxOrderCount = Math.max(1, ...orderBreakdown.map((s) => s.count));

    /* ─── Production pipeline ─── */
    const productionStages = [
        { key: 'carpentry',    label: 'Carpentry & Assembly' },
        { key: 'sanding',      label: 'Sanding'              },
        { key: 'wood_filling', label: 'Wood Filling & Prep'  },
        { key: 'varnishing',   label: 'Varnishing & Finish'  },
    ].map((s) => ({
        ...s,
        count: Number(productionPipeline[s.key] ?? 0),
    }));

    const totalInProduction = productionStages.reduce((sum, s) => sum + s.count, 0);
    const maxStageCount = Math.max(1, ...productionStages.map((s) => s.count));

    /* ─── Procurement & operations snapshots ─── */
    const procurementItems = [
        {
            label: 'Pending Material Requests',
            value: stats.pendingMaterialRequests ?? 0,
            route: 'admin.material-requests.index',
            icon: ClipboardDocumentListIcon,
            accent: 'text-amber-600',
            bg: 'bg-amber-50',
        },
        {
            label: 'Pending Purchase Orders',
            value: stats.pendingPurchaseOrders ?? 0,
            route: 'admin.purchase-orders.index',
            icon: ClipboardDocumentListIcon,
            accent: 'text-blue-600',
            bg: 'bg-blue-50',
        },
    ];

    const deliveryEntries = Object.entries(deliveryStatusCounts).filter(([, c]) => Number(c) > 0);
    const mrEntries = Object.entries(mrStatusCounts).filter(([, c]) => Number(c) > 0);
    const poEntries = Object.entries(poStatusCounts).filter(([, c]) => Number(c) > 0);

    const hasUrgentAlert =
        (stats.outOfStockCount ?? 0) > 0 ||
        recentMaterialRequests.some((r) => r.type === 'replacement');

    return (
        <AdminLayout>
            <Head title="Admin Dashboard" />

            {/* ─── Coffee Brown Greeting Banner ─── */}
            <div className="mb-6 rounded-xl bg-[#6F4E37] border border-[#5A3E2B] shadow-md overflow-hidden">
                <div className="px-6 py-6 sm:px-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="flex items-start space-x-4">
                        <div className="flex-shrink-0">
                            <div className="h-12 w-12 rounded-full bg-[#5A3E2B] flex items-center justify-center text-white text-lg font-semibold ring-2 ring-[#9C7A5C]">
                                {user?.name?.charAt(0).toUpperCase() || 'A'}
                            </div>
                        </div>
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                                <h2 className="text-2xl font-bold text-white tracking-tight">
                                    {timeGreeting}, {user?.name || 'Admin'}
                                </h2>
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#5A3E2B] text-amber-100">
                                    {todayLabel}
                                </span>
                            </div>
                            <p className="mt-1 text-sm text-stone-200">
                                Live snapshot of workshop orders, wood & hardware inventory, production stages, and deliveries.
                            </p>
                            <div className="mt-2 flex items-center space-x-2 text-xs text-stone-300">
                                <UserCircleIcon className="h-4 w-4" />
                                <span>{user?.role?.name || 'Administrator'}</span>
                            </div>
                        </div>
                    </div>

                    <div className="hidden sm:flex items-center gap-2 flex-shrink-0">
                        <Link
                            href={route('admin.orders.index')}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-white text-[#5A3E2B] hover:bg-stone-100 transition-colors shadow-sm"
                        >
                            Manage Orders <ArrowRightIcon className="h-3.5 w-3.5" />
                        </Link>
                        <div className="h-11 w-11 rounded-full bg-[#5A3E2B]/70 flex items-center justify-center">
                            <SparklesIcon className="h-5 w-5 text-amber-200" />
                        </div>
                    </div>
                </div>
            </div>

            {/* ─── Attention Banner (when out-of-stock or replacement requests exist) ─── */}
            {hasUrgentAlert && (
                <div className="mb-6 rounded-xl bg-rose-50/90 border border-rose-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 text-sm text-rose-900">
                        <ExclamationTriangleIcon className="h-5 w-5 text-rose-600 flex-shrink-0" />
                        <span>
                            {(stats.outOfStockCount ?? 0) > 0 && (
                                <>
                                    <strong>{formatNum(stats.outOfStockCount)}</strong> material
                                    {stats.outOfStockCount === 1 ? ' is' : 's are'} completely out of stock.
                                </>
                            )}{' '}
                            {recentMaterialRequests.some((r) => r.type === 'replacement') && (
                                <span>Replacement material requests are awaiting review.</span>
                            )}
                        </span>
                    </div>
                    <Link
                        href={route('admin.material-requests.index')}
                        className="text-xs font-semibold text-rose-700 hover:text-rose-900 underline underline-offset-2"
                    >
                        Review requests
                    </Link>
                </div>
            )}

            {/* ─── Primary KPI Cards ─── */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {kpiCards.map((card) => {
                    const Icon = card.icon;
                    return (
                        <Link
                            key={card.title}
                            href={card.href}
                            className={`group bg-white overflow-hidden rounded-xl shadow-sm border border-stone-200/70 ${card.border} hover:shadow-md transition-all duration-150`}
                        >
                            <div className="px-5 py-5 flex items-start justify-between gap-3">
                                <div className="flex items-start gap-4 min-w-0">
                                    <div className={`flex-shrink-0 rounded-lg ${card.bg} p-3`}>
                                        <Icon className={`h-6 w-6 ${card.accent}`} />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-xs font-medium uppercase tracking-wide text-stone-500 truncate">
                                            {card.title}
                                        </p>
                                        <p className="mt-1 text-2xl font-bold text-stone-900 tabular-nums">
                                            {formatNum(card.value)}
                                        </p>
                                        <p className="text-xs text-stone-400 mt-0.5 tabular-nums">
                                            {card.subtitle}
                                        </p>
                                    </div>
                                </div>
                                <ArrowRightIcon className="h-4 w-4 text-stone-300 group-hover:text-stone-600 group-hover:translate-x-0.5 transition-all flex-shrink-0 mt-1" />
                            </div>
                        </Link>
                    );
                })}
            </div>

            {/* ─── Quick Stats Row ─── */}
            <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {quickStats.map((q) => {
                    const Icon = q.icon;
                    return (
                        <div
                            key={q.label}
                            className="bg-white rounded-xl shadow-sm border border-stone-200/70 px-4 py-3"
                        >
                            <div className="flex items-center gap-2 text-stone-500">
                                <Icon className="h-4 w-4 flex-shrink-0" />
                                <span className="text-xs font-medium truncate">{q.label}</span>
                            </div>
                            <p className={`mt-1 text-lg font-bold tabular-nums ${q.accent}`}>
                                {q.value}
                            </p>
                            {q.hint && <p className="text-[10px] text-stone-400">{q.hint}</p>}
                        </div>
                    );
                })}
            </div>

            {/* ─── Order Status + Production Pipeline ─── */}
            <div className="mt-5 grid grid-cols-1 lg:grid-cols-3 gap-5">
                {/* Order breakdown */}
                <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-stone-200/70 p-5">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-base font-semibold text-stone-900">
                            Order Status Overview
                        </h3>
                        <Link
                            href={route('admin.orders.index')}
                            className="text-xs font-medium text-[#6F4E37] hover:text-[#5A3E2B] inline-flex items-center gap-1"
                        >
                            View all <ArrowRightIcon className="h-3 w-3" />
                        </Link>
                    </div>

                    {orderBreakdown.length === 0 ? (
                        <p className="text-sm text-stone-500">No orders yet.</p>
                    ) : (
                        <ul className="space-y-3">
                            {orderBreakdown.map((s) => (
                                <li key={s.status}>
                                    <div className="flex items-center justify-between text-sm">
                                        <div className="flex items-center gap-2">
                                            <span className={`h-2 w-2 rounded-full ${s.style.dot}`} />
                                            <span className="font-medium text-stone-700">
                                                {s.label}
                                            </span>
                                        </div>
                                        <span className="font-semibold text-stone-900 tabular-nums">
                                            {formatNum(s.count)}
                                        </span>
                                    </div>
                                    <div className="mt-1 h-1.5 bg-stone-100 rounded-full overflow-hidden">
                                        <div
                                            className={`h-full ${s.style.bar} rounded-full transition-all`}
                                            style={{ width: `${(s.count / maxOrderCount) * 100}%` }}
                                        />
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

                {/* Production pipeline */}
                <div className="bg-white rounded-xl shadow-sm border border-stone-200/70 p-5 flex flex-col justify-between">
                    <div>
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-base font-semibold text-stone-900">
                                Production Pipeline
                            </h3>
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-[#6F4E37] tabular-nums">
                                {formatNum(totalInProduction)} active
                            </span>
                        </div>

                        {totalInProduction === 0 ? (
                            <p className="text-sm text-stone-500">
                                No orders currently in production.
                            </p>
                        ) : (
                            <ul className="space-y-3">
                                {productionStages.map((stage) => (
                                    <li key={stage.key}>
                                        <div className="flex justify-between text-sm">
                                            <span className="font-medium text-stone-700">
                                                {stage.label}
                                            </span>
                                            <span className="font-semibold text-stone-900 tabular-nums">
                                                {formatNum(stage.count)}
                                            </span>
                                        </div>
                                        <div className="mt-1 h-1.5 bg-stone-100 rounded-full overflow-hidden">
                                            <div
                                                className="h-full bg-[#6F4E37] rounded-full transition-all"
                                                style={{ width: `${(stage.count / maxStageCount) * 100}%` }}
                                            />
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>

                    <div className="mt-4 pt-4 border-t border-stone-100 space-y-2">
                        {(stats.shippedOrders ?? 0) > 0 && (
                            <div className="flex items-center gap-2 text-sm">
                                <CheckCircleIcon className="h-4 w-4 text-cyan-600 flex-shrink-0" />
                                <span className="text-stone-700 tabular-nums">
                                    <strong>{formatNum(stats.shippedOrders)}</strong> ready to ship
                                </span>
                            </div>
                        )}
                        {deliveryEntries.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                                {deliveryEntries.map(([status, count]) => {
                                    const st = statusStyle(status);
                                    return (
                                        <span
                                            key={status}
                                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium ${st.bg} ${st.text} tabular-nums`}
                                        >
                                            {prettyLabel(status)}: {formatNum(count)}
                                        </span>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* ─── Low Stock + Recent Orders ─── */}
            <div className="mt-5 grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Low stock materials */}
                <div className="bg-white rounded-xl shadow-sm border border-stone-200/70 overflow-hidden">
                    <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <ExclamationTriangleIcon className="h-5 w-5 text-rose-500" />
                            <h3 className="text-base font-semibold text-stone-900">
                                Low Stock Alerts
                            </h3>
                        </div>
                        <Link
                            href={route('admin.materials.index')}
                            className="text-xs font-medium text-[#6F4E37] hover:text-[#5A3E2B] inline-flex items-center gap-1"
                        >
                            Manage <ArrowRightIcon className="h-3 w-3" />
                        </Link>
                    </div>

                    {lowStockMaterials.length === 0 ? (
                        <div className="p-5 flex items-center gap-2 text-sm text-emerald-700">
                            <CheckCircleIcon className="h-5 w-5 flex-shrink-0" />
                            All materials are above their reorder levels.
                        </div>
                    ) : (
                        <ul className="divide-y divide-stone-100">
                            {lowStockMaterials.map((m) => {
                                const reorder = Number(m.reorder_level) || 0;
                                const qty = Number(m.stock_quantity) || 0;
                                const pct = reorder > 0 ? Math.min(100, Math.max(0, (qty / reorder) * 100)) : 0;
                                const critical = qty <= 0;
                                return (
                                    <li key={m.id} className="px-5 py-3 hover:bg-stone-50/60 transition-colors">
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0">
                                                <p className="text-sm font-medium text-stone-900 truncate">
                                                    {m.name}
                                                </p>
                                                {m.category && (
                                                    <p className="text-xs text-stone-400">
                                                        {m.category}
                                                    </p>
                                                )}
                                            </div>
                                            <div className="text-right flex-shrink-0 tabular-nums">
                                                <p
                                                    className={`text-sm font-semibold ${
                                                        critical ? 'text-rose-600' : 'text-amber-600'
                                                    }`}
                                                >
                                                    {formatNum(qty)} {m.unit}
                                                </p>
                                                <p className="text-[10px] text-stone-400">
                                                    reorder at {formatNum(reorder)}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="mt-2 h-1.5 bg-stone-100 rounded-full overflow-hidden">
                                            <div
                                                className={`h-full rounded-full ${
                                                    critical ? 'bg-rose-500' : 'bg-amber-500'
                                                }`}
                                                style={{ width: `${pct}%` }}
                                            />
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </div>

                {/* Recent orders */}
                <div className="bg-white rounded-xl shadow-sm border border-stone-200/70 overflow-hidden">
                    <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <ShoppingBagIcon className="h-5 w-5 text-[#6F4E37]" />
                            <h3 className="text-base font-semibold text-stone-900">
                                Recent Orders
                            </h3>
                        </div>
                        <Link
                            href={route('admin.orders.index')}
                            className="text-xs font-medium text-[#6F4E37] hover:text-[#5A3E2B] inline-flex items-center gap-1"
                        >
                            View all <ArrowRightIcon className="h-3 w-3" />
                        </Link>
                    </div>

                    {recentOrders.length === 0 ? (
                        <p className="p-5 text-sm text-stone-500">No orders yet.</p>
                    ) : (
                        <ul className="divide-y divide-stone-100">
                            {recentOrders.map((o) => {
                                const st = statusStyle(o.status);
                                return (
                                    <li
                                        key={o.id}
                                        className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-stone-50/60 transition-colors"
                                    >
                                        <div className="min-w-0">
                                            <Link
                                                href={route('admin.orders.show', o.id)}
                                                className="text-sm font-medium text-stone-900 hover:text-[#6F4E37] transition-colors"
                                            >
                                                #{o.order_number}
                                            </Link>
                                            <p className="text-xs text-stone-500 truncate">
                                                {o.customer} · {formatNum(o.items_count)} item
                                                {o.items_count === 1 ? '' : 's'}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-2 flex-shrink-0">
                                            <span
                                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium ${st.bg} ${st.text}`}
                                            >
                                                <span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />
                                                {prettyLabel(o.status)}
                                            </span>
                                            <span className="text-[10px] text-stone-400 whitespace-nowrap tabular-nums">
                                                {timeAgo(o.created_at)}
                                            </span>
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </div>
            </div>

            {/* ─── Procurement Snapshot + Material Request Queue ─── */}
            <div className="mt-5 grid grid-cols-1 lg:grid-cols-3 gap-5">
                {/* Procurement summary */}
                <div className="bg-white rounded-xl shadow-sm border border-stone-200/70 p-5">
                    <h3 className="text-base font-semibold text-stone-900 mb-4">
                        Procurement
                    </h3>
                    <div className="space-y-2.5">
                        {procurementItems.map((item) => {
                            const Icon = item.icon;
                            return (
                                <Link
                                    key={item.label}
                                    href={route(item.route)}
                                    className="flex items-center justify-between p-3 rounded-lg border border-transparent hover:border-stone-200 hover:bg-stone-50 transition-all group"
                                >
                                    <div className="flex items-center gap-3">
                                        <div className={`h-9 w-9 rounded-lg ${item.bg} flex items-center justify-center`}>
                                            <Icon className={`h-5 w-5 ${item.accent}`} />
                                        </div>
                                        <span className="text-sm font-medium text-stone-700">
                                            {item.label}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className={`text-lg font-bold tabular-nums ${item.accent}`}>
                                            {formatNum(item.value)}
                                        </span>
                                        <ArrowRightIcon className="h-4 w-4 text-stone-300 group-hover:text-stone-600 transition-colors" />
                                    </div>
                                </Link>
                            );
                        })}
                    </div>

                    {poEntries.length > 0 && (
                        <div className="mt-4 pt-4 border-t border-stone-100">
                            <p className="text-xs font-semibold text-stone-500 uppercase tracking-wide mb-2">
                                Purchase Orders by Status
                            </p>
                            <ul className="space-y-1.5">
                                {poEntries.map(([status, count]) => (
                                    <li
                                        key={status}
                                        className="flex items-center justify-between text-xs"
                                    >
                                        <span className="text-stone-600">
                                            {prettyLabel(status)}
                                        </span>
                                        <span className="font-semibold text-stone-900 tabular-nums">
                                            {formatNum(count)}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {mrEntries.length > 0 && (
                        <div className="mt-4 pt-4 border-t border-stone-100">
                            <p className="text-xs font-semibold text-stone-500 uppercase tracking-wide mb-2">
                                Material Requests by Status
                            </p>
                            <ul className="space-y-1.5">
                                {mrEntries.map(([status, count]) => (
                                    <li
                                        key={status}
                                        className="flex items-center justify-between text-xs"
                                    >
                                        <span className="text-stone-600">
                                            {prettyLabel(status)}
                                        </span>
                                        <span className="font-semibold text-stone-900 tabular-nums">
                                            {formatNum(count)}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>

                {/* Material request queue */}
                <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-stone-200/70 overflow-hidden">
                    <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <ClipboardDocumentListIcon className="h-5 w-5 text-amber-500" />
                            <h3 className="text-base font-semibold text-stone-900">
                                Awaiting Review
                            </h3>
                        </div>
                        <Link
                            href={route('admin.material-requests.index')}
                            className="text-xs font-medium text-[#6F4E37] hover:text-[#5A3E2B] inline-flex items-center gap-1"
                        >
                            View all <ArrowRightIcon className="h-3 w-3" />
                        </Link>
                    </div>

                    {recentMaterialRequests.length === 0 ? (
                        <div className="p-5 flex items-center gap-2 text-sm text-emerald-700">
                            <CheckCircleIcon className="h-5 w-5 flex-shrink-0" />
                            No material requests waiting for review.
                        </div>
                    ) : (
                        <ul className="divide-y divide-stone-100">
                            {recentMaterialRequests.map((r) => {
                                const st = statusStyle(r.status);
                                return (
                                    <li
                                        key={r.id}
                                        className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-stone-50/60 transition-colors"
                                    >
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-2">
                                                <Link
                                                    href={route('admin.material-requests.show', r.id)}
                                                    className="text-sm font-medium text-stone-900 hover:text-[#6F4E37] transition-colors"
                                                >
                                                    {r.request_no}
                                                </Link>
                                                {r.type === 'replacement' && (
                                                    <span className="inline-flex px-1.5 py-0.5 rounded text-[10px] font-semibold bg-rose-100 text-rose-700">
                                                        REPLACEMENT
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-xs text-stone-500 truncate">
                                                by {r.requester} · {timeAgo(r.created_at)}
                                            </p>
                                        </div>
                                        <span
                                            className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-medium ${st.bg} ${st.text} whitespace-nowrap`}
                                        >
                                            {prettyLabel(r.status)}
                                        </span>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </div>
            </div>
        </AdminLayout>
    );
}
