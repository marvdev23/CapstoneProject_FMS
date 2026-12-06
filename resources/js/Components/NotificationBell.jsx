import { useState, useEffect, useRef } from 'react';
import { Link, usePage, router } from '@inertiajs/react';
import {
    BellIcon,
    BellAlertIcon,
    DocumentTextIcon,
    ClipboardDocumentListIcon,
    ArchiveBoxIcon,
    ArrowPathIcon,
    InboxIcon,
    BanknotesIcon,
    CheckBadgeIcon,
    XCircleIcon,
    ClockIcon,
    TruckIcon,
    CheckCircleIcon,
    WrenchScrewdriverIcon,
} from '@heroicons/react/24/outline';
import { Transition } from '@headlessui/react';
import axios from 'axios';

const POLL_INTERVAL_MS = 30_000;

export default function NotificationBell({ theme = 'dark' }) {
    const { auth, unreadNotifications } = usePage().props;
    const user = auth?.user;
    const isDark = theme === 'dark';

    const [isOpen, setIsOpen]               = useState(false);
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount]     = useState(unreadNotifications || 0);
    const [loading, setLoading]             = useState(false);
    const dropdownRef                       = useRef(null);

    /* ── Role-aware "View all" route ── */
    const viewAllRoute = (() => {
        const role = user?.role?.slug;
        if (role === 'admin')   return route('admin.notifications.index');
        if (role === 'manager') return route('manager.notifications.index');
        return route('notifications.index'); // customer + fallback
    })();

    /* ── Sync from shared prop when the page re-renders ── */
    useEffect(() => {
        if (typeof unreadNotifications === 'number') {
            setUnreadCount(unreadNotifications);
        }
    }, [unreadNotifications]);

    /* ── Polling ── */
    useEffect(() => {
        if (!user) return;

        let cancelled = false;

        const fetchUnreadCount = async () => {
            if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
            try {
                const { data } = await axios.get('/notifications/unread-count');
                if (!cancelled) setUnreadCount(Number(data.count) || 0);
            } catch (_) {
                /* silent */
            }
        };

        const interval = setInterval(fetchUnreadCount, POLL_INTERVAL_MS);

        const onVisibility = () => {
            if (document.visibilityState === 'visible') fetchUnreadCount();
        };
        document.addEventListener('visibilitychange', onVisibility);

        const offNavigate = router.on('navigate', () => {
            setTimeout(fetchUnreadCount, 300);
        });

        return () => {
            cancelled = true;
            clearInterval(interval);
            document.removeEventListener('visibilitychange', onVisibility);
            offNavigate();
        };
    }, [user?.id]);

    /* ── Click outside ── */
    useEffect(() => {
        function handleClickOutside(event) {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const fetchNotifications = async () => {
        setLoading(true);
        try {
            const { data } = await axios.get('/notifications/json');
            const list = Array.isArray(data) ? data : [];
            setNotifications(list);
            setUnreadCount(list.filter((n) => !n.is_read).length);
        } catch (err) {
            console.error('Failed to fetch notifications', err);
            setNotifications([]);
        } finally {
            setLoading(false);
        }
    };

    const toggleDropdown = async () => {
        if (!isOpen) await fetchNotifications();
        setIsOpen((v) => !v);
    };

    const markAsRead = async (id) => {
        try {
            await axios.post(`/notifications/${id}/read`);
            setNotifications((prev) =>
                prev.map((n) =>
                    n.id === id
                        ? { ...n, is_read: true, read_at: new Date().toISOString() }
                        : n
                )
            );
            setUnreadCount((prev) => Math.max(0, prev - 1));
        } catch (err) {
            console.error('Failed to mark as read', err);
        }
    };

    const markAllRead = async () => {
        try {
            await axios.post('/notifications/mark-all-read');
            setNotifications((prev) =>
                prev.map((n) => ({ ...n, is_read: true, read_at: new Date().toISOString() }))
            );
            setUnreadCount(0);
        } catch (err) {
            console.error('Failed to mark all as read', err);
        }
    };

    const handleNotificationClick = async (notification) => {
        const url = notification.data?.route || notification.data?.url;
        if (!notification.is_read) {
            await markAsRead(notification.id);
        }
        setIsOpen(false);
        if (url) {
            router.visit(url);
        }
    };

    const formatDate = (dateString) => {
        if (!dateString) return '';
        const date = new Date(dateString);
        const now = new Date();
        const diff = now - date;
        if (diff < 60_000)       return 'Just now';
        if (diff < 3_600_000)    return `${Math.floor(diff / 60_000)} min ago`;
        if (diff < 86_400_000)   return `${Math.floor(diff / 3_600_000)}h ago`;
        if (diff < 172_800_000)  return 'Yesterday';
        return date.toLocaleDateString('en-PH', { month: 'short', day: 'numeric' });
    };

    /* ── Icon + colour map ── */
    const getIcon = (type) => ({
        // existing
        material_request:           DocumentTextIcon,
        purchase_order:             ClipboardDocumentListIcon,
        goods_receipt:              ArchiveBoxIcon,
        replacement_request:        ArrowPathIcon,
        payment:                    BanknotesIcon,
        remaining_balance_payment:  BanknotesIcon,
        // customization
        customization_approved:     CheckBadgeIcon,
        customization_rejected:     XCircleIcon,
        // order lifecycle
        order_processing:           ClockIcon,
        order_shipped:              TruckIcon,
        order_delivered:            CheckCircleIcon,
        order_completed:            CheckBadgeIcon,
        production_completed:       WrenchScrewdriverIcon,
        // delivery lifecycle
        delivery_picked_up:         TruckIcon,
        delivery_in_transit:        TruckIcon,
        delivery_delivered:         CheckCircleIcon,
        delivery_completed:         CheckBadgeIcon,
    }[type] || InboxIcon);

    const getIconColor = (type) => ({
        // existing
        material_request:           'text-[#6F4E37]',
        purchase_order:             'text-[#6F4E37]',
        goods_receipt:              'text-[#6F4E37]',
        replacement_request:        'text-[#6F4E37]',
        payment:                    'text-green-600',
        remaining_balance_payment:  'text-emerald-600',
        // customization
        customization_approved:     'text-emerald-600',
        customization_rejected:     'text-rose-600',
        // order lifecycle
        order_processing:           'text-amber-600',
        order_shipped:              'text-blue-600',
        order_delivered:            'text-emerald-600',
        order_completed:            'text-emerald-600',
        production_completed:       'text-amber-600',
        // delivery lifecycle
        delivery_picked_up:         'text-amber-600',
        delivery_in_transit:        'text-blue-600',
        delivery_delivered:         'text-emerald-600',
        delivery_completed:         'text-emerald-600',
    }[type] || 'text-[#6F4E37]');

    const renderPaymentBadge = (notification) => {
        if (notification.type !== 'payment' || !notification.data?.status) return null;

        const status    = notification.data.status;
        const remaining = Number(notification.data.remaining_balance || 0);

        const badgeClasses =
            status === 'paid'
                ? 'bg-green-100 text-green-800'
                : status === 'partially_paid'
                    ? 'bg-blue-100 text-blue-800'
                    : 'bg-gray-100 text-gray-800';

        const label =
            status === 'paid'
                ? 'Fully Paid'
                : status === 'partially_paid'
                    ? `Partially Paid — ₱${remaining.toFixed(2)} due`
                    : status;

        return (
            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium mt-1 ${badgeClasses}`}>
                {label}
            </span>
        );
    };

    const displayNotifications = Array.isArray(notifications) ? notifications.slice(0, 20) : [];

    const buttonClass = isDark
        ? 'relative p-1.5 rounded-full text-white hover:text-gray-200 hover:bg-white/10 transition-colors duration-200 focus:outline-none'
        : 'relative p-2 rounded-full text-stone-500 hover:text-stone-800 hover:bg-stone-100/80 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-[#C4A484]/40';

    return (
        <div className="relative" ref={dropdownRef}>
            <button onClick={toggleDropdown} className={buttonClass} aria-label="Notifications">
                {unreadCount > 0 ? (
                    <BellAlertIcon className="h-5 w-5" />
                ) : (
                    <BellIcon className="h-5 w-5" />
                )}
                {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center ring-2 ring-white shadow-sm tabular-nums">
                        {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                )}
            </button>

            <Transition
                show={isOpen}
                enter="transition ease-out duration-200"
                enterFrom="opacity-0 scale-95"
                enterTo="opacity-100 scale-100"
                leave="transition ease-in duration-150"
                leaveFrom="opacity-100 scale-100"
                leaveTo="opacity-0 scale-95"
            >
                <div className="absolute right-0 mt-2 w-[calc(100vw-2rem)] max-w-sm sm:w-96 bg-white rounded-xl shadow-lg border border-gray-100/50 overflow-hidden z-50 max-h-[500px] flex flex-col">
                    {/* Header */}
                    <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 bg-gray-50/50">
                        <h3 className="text-sm font-semibold text-gray-900">Notifications</h3>
                        <div className="flex items-center gap-3">
                            {unreadCount > 0 && (
                                <button
                                    onClick={markAllRead}
                                    className="text-xs font-medium text-[#6F4E37] hover:text-[#5A3E2B] transition-colors"
                                >
                                    Mark all read
                                </button>
                            )}
                            <Link
                                href={viewAllRoute}
                                className="text-xs font-medium text-gray-500 hover:text-gray-700 transition-colors"
                            >
                                View all
                            </Link>
                        </div>
                    </div>

                    {/* List */}
                    <div className="overflow-y-auto flex-1 divide-y divide-gray-50">
                        {loading ? (
                            <div className="flex items-center justify-center py-8">
                                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#6F4E37]"></div>
                            </div>
                        ) : displayNotifications.length === 0 ? (
                            <div className="text-center py-8">
                                <InboxIcon className="h-10 w-10 mx-auto text-gray-300" />
                                <p className="mt-2 text-sm text-gray-400">No notifications</p>
                            </div>
                        ) : (
                            displayNotifications.map((notification) => {
                                const Icon      = getIcon(notification.type);
                                const iconColor = getIconColor(notification.type);
                                return (
                                    <div
                                        key={notification.id}
                                        className={`px-4 py-3 hover:bg-gray-50/80 transition-colors cursor-pointer ${
                                            !notification.is_read
                                                ? 'bg-blue-50/30 border-l-2 border-blue-500'
                                                : ''
                                        }`}
                                        onClick={() => handleNotificationClick(notification)}
                                    >
                                        <div className="flex items-start gap-3">
                                            <div className="flex-shrink-0 mt-0.5">
                                                <Icon className={`h-5 w-5 ${iconColor}`} />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <p className="text-sm font-medium text-gray-900">
                                                    {notification.title}
                                                </p>
                                                <p className="text-xs text-gray-600 mt-0.5">
                                                    {notification.message}
                                                </p>
                                                {notification.data?.reference_number && (
                                                    <p className="text-xs text-gray-400 mt-0.5">
                                                        {notification.data.reference_number}
                                                    </p>
                                                )}
                                                {renderPaymentBadge(notification)}
                                                <p className="text-xs text-gray-400 mt-1">
                                                    {formatDate(notification.created_at)}
                                                </p>
                                            </div>
                                            {!notification.is_read && (
                                                <span className="flex-shrink-0 mt-1 ml-1 w-2 h-2 rounded-full bg-blue-500" />
                                            )}
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>

                    {notifications.length > 20 && (
                        <div className="px-4 py-2 border-t border-gray-100 text-center">
                            <Link
                                href={viewAllRoute}
                                className="text-xs font-medium text-[#6F4E37] hover:text-[#5A3E2B] transition-colors"
                            >
                                View all {notifications.length} notifications
                            </Link>
                        </div>
                    )}
                </div>
            </Transition>
        </div>
    );
}