import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, Check, Trash2, X, Info, AlertTriangle, CheckCircle, ShieldAlert } from 'lucide-react';
import { notificationStore } from '../../lib/notificationStore';
import { formatDistanceToNow } from 'date-fns';
import { vi, enUS } from 'date-fns/locale';

export default function NotificationCenter({ isOpen, onClose, language = 'vi' }) {
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const containerRef = useRef(null);
    const triggerRef = useRef(null);

    const isVi = language === 'vi';

    useEffect(() => {
        // Subscribe to store
        const unsubscribe = notificationStore.subscribe((state) => {
            setNotifications(state.notifications);
            setUnreadCount(state.unreadCount);
        });

        // Initial init
        notificationStore.init();

        return () => unsubscribe();
    }, []);

    // Close when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (isOpen &&
                containerRef.current &&
                !containerRef.current.contains(event.target) &&
                triggerRef.current &&
                !triggerRef.current.contains(event.target)) {
                onClose();
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isOpen, onClose]);

    const getIcon = (type) => {
        switch (type) {
            case 'success': return <CheckCircle size={16} className="text-green-400" />;
            case 'error': return <ShieldAlert size={16} className="text-red-400" />;
            case 'critical': return <ShieldAlert size={16} className="text-red-500 animate-pulse" />;
            case 'warning': return <AlertTriangle size={16} className="text-amber-400" />;
            default: return <Info size={16} className="text-blue-400" />;
        }
    };

    const getBgColor = (type) => {
        switch (type) {
            case 'critical': return 'bg-red-500/10 border-red-500/30';
            case 'error': return 'bg-red-500/5 border-red-500/20';
            case 'warning': return 'bg-amber-500/5 border-amber-500/20';
            case 'success': return 'bg-green-500/5 border-green-500/20';
            default: return 'bg-slate-800/50 border-white/5';
        }
    };

    if (!isOpen) return null;

    return (
        <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            ref={containerRef}
            className="h-full w-full bg-[#1a1f2e]/95 border-r border-white/10 shadow-2xl backdrop-blur-xl z-50 overflow-hidden flex flex-col"
        >
            {/* Header */}
            <div className="p-4 border-b border-white/5 flex items-center justify-between bg-slate-900/50 backdrop-blur-md sticky top-0 z-10">
                <div className="flex items-center gap-2">
                    <div className="relative">
                        <Bell size={18} className="text-slate-200" />
                        {unreadCount > 0 && (
                            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-red-500 rounded-full animate-pulse ring-2 ring-[#1a1f2e]"></span>
                        )}
                    </div>
                    <h3 className="font-bold text-white text-sm tracking-wide">
                        {isVi ? 'Thông báo' : 'Notifications'}
                    </h3>
                    {unreadCount > 0 && (
                        <span className="px-2 py-0.5 bg-blue-500/20 text-blue-400 text-[10px] font-bold rounded-full">
                            {unreadCount} {isVi ? 'mới' : 'new'}
                        </span>
                    )}
                </div>
                <div className="flex items-center gap-1">
                    <button
                        onClick={() => notificationStore.markAsRead('all')}
                        className="p-1.5 text-slate-400 hover:text-blue-400 hover:bg-white/5 rounded-lg transition-colors"
                        title={isVi ? 'Đánh dấu đã đọc tất cả' : 'Mark all as read'}
                    >
                        <Check size={16} />
                    </button>
                    <button
                        onClick={() => notificationStore.remove('all')}
                        className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-white/5 rounded-lg transition-colors"
                        title={isVi ? 'Xóa tất cả' : 'Clear all'}
                    >
                        <Trash2 size={16} />
                    </button>
                    <button
                        onClick={onClose}
                        className="p-1.5 text-slate-400 hover:text-white hover:bg-white/5 rounded-lg transition-colors"
                    >
                        <X size={16} />
                    </button>
                </div>
            </div>

            {/* List */}
            <div className="overflow-y-auto flex-1 p-2 space-y-1 custom-scrollbar">
                {notifications.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 text-slate-500">
                        <Bell size={48} className="text-slate-700 mb-3 opacity-50" />
                        <p className="text-sm font-medium">{isVi ? 'Chưa có thông báo nào' : 'No notifications yet'}</p>
                    </div>
                ) : (
                    <AnimatePresence initial={false}>
                        {notifications.map((notif) => (
                            <motion.div
                                key={notif.id}
                                layout
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                                className={`relative group p-3 rounded-xl border transition-all hover:bg-white/5 ${getBgColor(notif.type)} ${!notif.read ? 'pr-8' : ''
                                    }`}
                            >
                                <div className="flex items-start gap-3">
                                    <div className="mt-0.5">{getIcon(notif.type)}</div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between gap-2">
                                            <p className={`text-sm font-bold truncate ${notif.type === 'critical' ? 'text-red-400' :
                                                notif.type === 'warning' ? 'text-amber-400' : 'text-slate-200'
                                                }`}>
                                                {notif.message} {/* Often toast 'title' is absent so use message as main */}
                                            </p>
                                            <span className="text-[10px] text-slate-500 whitespace-nowrap">
                                                {formatDistanceToNow(new Date(notif.timestamp), {
                                                    addSuffix: true,
                                                    locale: isVi ? vi : enUS
                                                })}
                                            </span>
                                        </div>
                                        {notif.description && (
                                            <p className="text-xs text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                                                {notif.description}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                {/* Actions on Hover */}
                                <div className="absolute right-2 top-2 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col gap-1 bg-[#1a1f2e] rounded-lg shadow-lg border border-white/10 overflow-hidden">
                                    {!notif.read && (
                                        <button
                                            onClick={(e) => { e.stopPropagation(); notificationStore.markAsRead(notif.id); }}
                                            className="p-1.5 text-blue-400 hover:bg-blue-500/20"
                                            title={isVi ? 'Đánh dấu đã đọc' : 'Mark as read'}
                                        >
                                            <div className="w-1.5 h-1.5 bg-blue-500 rounded-full"></div>
                                        </button>
                                    )}
                                    <button
                                        onClick={(e) => { e.stopPropagation(); notificationStore.remove(notif.id); }}
                                        className="p-1.5 text-slate-500 hover:text-red-400 hover:bg-red-500/10"
                                        title={isVi ? 'Xóa' : 'Delete'}
                                    >
                                        <X size={12} />
                                    </button>
                                </div>

                                {/* Unread indicator dot */}
                                {!notif.read && (
                                    <div className="absolute right-3 top-1/2 -translate-y-1/2 w-2 h-2 bg-blue-500 rounded-full shadow-lg shadow-blue-500/50 pointer-events-none group-hover:opacity-0 transition-opacity"></div>
                                )}
                            </motion.div>
                        ))}
                    </AnimatePresence>
                )}
            </div>
        </motion.div>
    );
}
