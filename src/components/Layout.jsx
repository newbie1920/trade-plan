import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Key,
    History,
    Settings,
    Calendar,
    TrendingUp,
    LayoutDashboard,
    Menu,
    X,
    RefreshCw,
    Sun,
    Moon,
    Command,
    ShieldAlert,
    Bot,
    Trophy,
    Bell,
    ChevronLeft,
    ChevronRight,
    LogOut,
    User
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { store } from '../lib/store';
import SeasonDecorator from './fun/SeasonDecorator';
import BullBearPet from './fun/BullBearPet';
import ToastContainer from './notifications/ToastContainer';
import { toast } from '../lib/toast';
import NotificationCenter from './notifications/NotificationCenter';
import CriticalAlertModal from './notifications/CriticalAlertModal';
import NeuralAdvisor from './ai/NeuralAdvisor';
import { notificationStore } from '../lib/notificationStore';
import { notificationService } from '../lib/notificationService';
import { APP_NAME } from '../lib/constants';
import { useOvertradingMonitor } from '../hooks/useOvertradingMonitor';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

export default function Layout({ children }) {
    const { currentUser, userProfile, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isSidebarExpanded, setIsSidebarExpanded] = useState(false);
    const [isSidebarPinned, setIsSidebarPinned] = useState(false);
    const [isActivated, setIsActivated] = useState(false);

    useEffect(() => {
        const check = async () => {
            if (window.electronAPI) {
                const license = await window.electronAPI.getLicense();
                setIsActivated(!!license);
            } else {
                setIsActivated(true);
            }
        };
        check();
    }, []);

    useEffect(() => {
        const loadPinnedState = async () => {
            const pinned = await store.get('sidebar_pinned', false);
            setIsSidebarPinned(pinned);
        };
        loadPinnedState();
    }, []);

    const togglePin = async () => {
        const newState = !isSidebarPinned;
        setIsSidebarPinned(newState);
        await store.set('sidebar_pinned', newState);
    };
    const [appConfig, setAppConfig] = useState({
        language: 'vi',
        theme: 'dark',
        currency: 'USDT',
        vndRate: 25450
    });
    const isVi = appConfig.language === 'vi';
    const [isReloading, setIsReloading] = useState(false);

    // Notification System State
    const [isNotificationOpen, setIsNotificationOpen] = useState(false);
    const [isCriticalAlertOpen, setIsCriticalAlertOpen] = useState(false);
    const [adviceData, setAdviceData] = useState(null);
    const [isAdviceOpen, setIsAdviceOpen] = useState(false);
    const [unreadCount, setUnreadCount] = useState(0);

    // Global Risk Monitor
    const { shouldShowWarning, warningLevel, warnings, dismissWarning } = useOvertradingMonitor({
        enableAutoCheck: true,
        maxTradesPerDay: 10,
        maxLossStreak: 3
    });

    // Handle Critical Alerts from Monitor
    useEffect(() => {
        if (shouldShowWarning && warningLevel === 'high' && !isCriticalAlertOpen) {
            setIsCriticalAlertOpen(true);
            notificationStore.add({
                type: 'critical',
                message: appConfig.language === 'vi' ? 'CẢNH BÁO RỦI RO CAO' : 'CRITICAL RISK WARNING',
                description: warnings.map(w => w.message).join('. ')
            });
        }
    }, [shouldShowWarning, warningLevel, warnings, appConfig.language, isCriticalAlertOpen]);

    // Handle Notification Store Subscriptions
    useEffect(() => {
        const unsubscribe = notificationStore.subscribe((state) => {
            setUnreadCount(state.unreadCount);
            if (state.advice && !isAdviceOpen) {
                setAdviceData(state.advice);
                setIsAdviceOpen(true);
            }
        });
        return () => unsubscribe();
    }, [isAdviceOpen]);

    // Secondary Event Listener for direct event dispatch
    useEffect(() => {
        notificationService.init();
        const handleAdviceEvent = (e) => {
            setAdviceData(e.detail);
            setIsAdviceOpen(true);
        };
        window.addEventListener('show-advice', handleAdviceEvent);
        return () => window.removeEventListener('show-advice', handleAdviceEvent);
    }, []);



    useEffect(() => {
        const refresh = () => loadConfig();
        refresh();
        window.addEventListener('focus', refresh);

        const handleConfigChange = (event) => {
            const newConfig = event.detail;
            setAppConfig(newConfig);
            if (newConfig.theme === 'light') {
                document.documentElement.classList.add('light-mode');
            } else {
                document.documentElement.classList.remove('light-mode');
            }
        };
        window.addEventListener('appConfigChanged', handleConfigChange);

        return () => {
            window.removeEventListener('focus', refresh);
            window.removeEventListener('appConfigChanged', handleConfigChange);
        };
    }, []);

    const loadConfig = async () => {
        const config = await store.get('appConfig', { language: 'vi', theme: 'dark' });
        setAppConfig(config);
        if (config.theme === 'light') {
            document.documentElement.classList.add('light-mode');
        } else {
            document.documentElement.classList.remove('light-mode');
        }
    };

    const toggleTheme = async () => {
        const newTheme = appConfig.theme === 'dark' ? 'light' : 'dark';
        const newConfig = { ...appConfig, theme: newTheme };
        await store.set('appConfig', newConfig);
        setAppConfig(newConfig);
        if (newTheme === 'light') {
            document.documentElement.classList.add('light-mode');
        } else {
            document.documentElement.classList.remove('light-mode');
        }
        window.dispatchEvent(new CustomEvent('appConfigChanged', { detail: newConfig }));
    };

    const handleReload = () => {
        setIsReloading(true);
        setTimeout(() => {
            window.location.reload();
        }, 300);
    };

    const handleLogout = async () => {
        try {
            await logout();
            navigate('/login');
        } catch (error) {
            console.error('Logout failed:', error);
        }
    };

    const menuItems = [
        { path: '/', label: appConfig.language === 'vi' ? 'Tổng quan' : 'Overview', icon: LayoutDashboard },
        { path: '/plan', label: appConfig.language === 'vi' ? 'Kế hoạch AI' : 'AI Plan', icon: Bot },
        { path: '/history', label: appConfig.language === 'vi' ? 'Nhật ký' : 'Journal', icon: History },
        { path: '/api', label: appConfig.language === 'vi' ? 'API & Kết nối' : 'API & Connect', icon: Key },
        { path: '/risk', label: appConfig.language === 'vi' ? 'Quản lý Rủi ro' : 'Risk Guard', icon: ShieldAlert },
        { path: '/leaderboard', label: appConfig.language === 'vi' ? 'Xếp hạng' : 'Ranking', icon: Trophy },
        { path: '/summary', label: appConfig.language === 'vi' ? 'Thống kê' : 'Analytics', icon: Calendar },
        { path: '/setup', label: appConfig.language === 'vi' ? 'Cài đặt' : 'Settings', icon: Settings },
    ];

    const sidebarOpen = isSidebarExpanded || isSidebarPinned;

    return (
        <div className="min-h-screen flex">
            {/* ===== LEFT SIDEBAR — Desktop ===== */}
            <aside
                className="hidden md:flex flex-col fixed top-0 left-0 h-screen z-50 border-r border-[var(--glass-border)] bg-[var(--bg-dark)] transition-all duration-300 ease-out"
                style={{ width: sidebarOpen ? 'var(--sidebar-expanded)' : 'var(--sidebar-width)' }}
                onMouseEnter={() => !isSidebarPinned && setIsSidebarExpanded(true)}
                onMouseLeave={() => !isSidebarPinned && setIsSidebarExpanded(false)}
            >
                {/* Logo */}
                <div className="flex items-center h-16 px-4 border-b border-[var(--glass-border)] flex-shrink-0">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[var(--accent)] to-[var(--secondary)] flex items-center justify-center flex-shrink-0">
                        <TrendingUp size={18} className="text-white" />
                    </div>
                    <AnimatePresence>
                        {sidebarOpen && (
                            <motion.div
                                initial={{ opacity: 0, width: 0 }}
                                animate={{ opacity: 1, width: 'auto' }}
                                exit={{ opacity: 0, width: 0 }}
                                aria-label={isVi ? 'Nhật ký Giao dịch' : 'Trading Journal'}
                            >
                                <span className="text-base font-semibold text-[var(--text-primary)]">
                                    {isVi ? 'Nhật ký' : 'Trading'} <span className="text-[var(--primary)]">{isVi ? 'Giao dịch' : 'Journal'}</span>
                                </span>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                {/* Navigation Items */}
                <nav className="flex-1 py-3 px-2 space-y-0.5 overflow-y-auto no-scrollbar">
                    {menuItems.map((item) => {
                        const Icon = item.icon;
                        const isActive = location.pathname === item.path;

                        return (
                            <Link
                                key={item.path}
                                to={item.path}
                                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group relative ${isActive
                                    ? 'bg-[var(--primary)]/10 text-[var(--primary)]'
                                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)]'
                                    }`}
                                title={!sidebarOpen ? item.label : undefined}
                            >
                                <Icon size={20} className={`flex-shrink-0 transition-colors ${isActive ? 'text-[var(--primary)]' : 'text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]'}`} />
                                <AnimatePresence>
                                    {sidebarOpen && (
                                        <motion.span
                                            initial={{ opacity: 0, width: 0 }}
                                            animate={{ opacity: 1, width: 'auto' }}
                                            exit={{ opacity: 0, width: 0 }}
                                            className="overflow-hidden whitespace-nowrap"
                                        >
                                            {item.label}
                                        </motion.span>
                                    )}
                                </AnimatePresence>
                                {isActive && (
                                    <motion.div
                                        layoutId="sidebar-active"
                                        className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full bg-[var(--primary)]"
                                        transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                                    />
                                )}
                            </Link>
                        );
                    })}
                </nav>

                {/* Bottom Controls */}
                <div className="border-t border-[var(--glass-border)] p-2 space-y-1 flex-shrink-0">
                    {/* Pin Toggle */}
                    <button
                        onClick={togglePin}
                        className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] transition-all"
                        title={isSidebarPinned ? (isVi ? 'Bỏ ghim thanh bên' : 'Unpin sidebar') : (isVi ? 'Ghim thanh bên' : 'Pin sidebar')}
                    >
                        {isSidebarPinned ? <ChevronLeft size={20} className="flex-shrink-0" /> : <ChevronRight size={20} className="flex-shrink-0" />}
                        {sidebarOpen && <span className="whitespace-nowrap">{isSidebarPinned ? (isVi ? 'Thu gọn' : 'Collapse') : (isVi ? 'Ghim' : 'Pin')}</span>}
                    </button>

                    {/* Theme */}
                    <button
                        onClick={toggleTheme}
                        className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] transition-all"
                        title={appConfig.language === 'vi' ? 'Chuyển đổi giao diện' : 'Toggle theme'}
                    >
                        {appConfig.theme === 'dark' ? <Sun size={20} className="flex-shrink-0" /> : <Moon size={20} className="flex-shrink-0" />}
                        {sidebarOpen && <span className="whitespace-nowrap">{appConfig.theme === 'dark' ? (appConfig.language === 'vi' ? 'Sáng' : 'Light') : (appConfig.language === 'vi' ? 'Tối' : 'Dark')}</span>}
                    </button>

                    {/* Reload */}
                    <button
                        onClick={handleReload}
                        disabled={isReloading}
                        className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] transition-all"
                        title={appConfig.language === 'vi' ? 'Tải lại' : 'Reload'}
                    >
                        <RefreshCw size={20} className={`flex-shrink-0 ${isReloading ? 'animate-spin' : ''}`} />
                        {sidebarOpen && <span className="whitespace-nowrap">{appConfig.language === 'vi' ? 'Tải lại' : 'Reload'}</span>}
                    </button>

                    {/* Notification Bell */}
                    <button
                        onClick={() => setIsNotificationOpen(!isNotificationOpen)}
                        className={`flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm transition-all relative ${isNotificationOpen
                            ? 'bg-[var(--primary)]/15 text-[var(--primary)]'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)]'
                            }`}
                        title={appConfig.language === 'vi' ? 'Thông báo' : 'Notifications'}
                    >
                        <div className="relative">
                            <Bell size={20} className="flex-shrink-0" />
                            {unreadCount > 0 && (
                                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-[var(--bg-dark)] shadow-sm" />
                            )}
                        </div>
                        {sidebarOpen && <span className="whitespace-nowrap">{appConfig.language === 'vi' ? 'Thông báo' : 'Notifications'}</span>}
                        {!sidebarOpen && unreadCount > 0 && (
                            <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full" />
                        )}
                    </button>

                    {/* User Identity Section */}
                    <div className="pt-2 mt-2 border-t border-[var(--glass-border)]">
                        <div className={`flex items-center gap-3 px-3 py-3 rounded-xl transition-all ${sidebarOpen ? 'bg-[var(--bg-surface)]/50' : ''}`}>
                            <AnimatePresence>
                                {sidebarOpen && (
                                    <motion.div
                                        initial={{ opacity: 0, x: -10 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: -10 }}
                                        className="flex-1 min-w-0"
                                    >
                                        <div className="flex items-center gap-1.5">
                                            <p className="text-sm font-bold text-[var(--text-primary)] truncate">
                                                {userProfile?.displayName || 'Nhà giao dịch'}
                                            </p>
                                            {isActivated && (
                                                <span className="px-1 py-0.5 rounded-md bg-emerald-400/10 text-emerald-500 text-[8px] font-black uppercase tracking-tighter">Licensed</span>
                                            )}
                                        </div>
                                        <p className="text-[10px] text-[var(--text-secondary)] truncate opacity-60">
                                            {currentUser?.email}
                                        </p>
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            {sidebarOpen ? (
                                <button
                                    onClick={handleLogout}
                                    className="p-2 rounded-lg text-rose-400 hover:text-rose-300 hover:bg-rose-400/10 transition-colors"
                                    title={isVi ? 'Đăng xuất' : 'Logout'}
                                >
                                    <LogOut size={16} />
                                </button>
                            ) : (
                                <button
                                    onClick={handleLogout}
                                    className="flex items-center justify-center w-8 h-8 rounded-lg text-rose-400 hover:text-white hover:bg-rose-500 transition-all group mx-auto"
                                    title={isVi ? 'Đăng xuất' : 'Logout'}
                                >
                                    <LogOut size={18} className="group-hover:scale-110 transition-transform" />
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </aside>

            {/* ===== MOBILE TOP BAR ===== */}
            <header className="md:hidden fixed top-0 left-0 right-0 z-50 h-14 flex items-center justify-between px-4 bg-[var(--bg-dark)] border-b border-[var(--glass-border)] backdrop-blur-lg">
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[var(--accent)] to-[var(--secondary)] flex items-center justify-center">
                        <TrendingUp size={16} className="text-white" />
                    </div>
                    <span className="text-sm font-semibold text-[var(--text-primary)]">
                        {isVi ? 'Nhật ký' : 'Trading'} <span className="text-[var(--primary)]">{isVi ? 'Giao dịch' : 'Journal'}</span>
                    </span>
                </div>

                <div className="flex items-center gap-2">
                    {/* Notification Bell */}
                    <button
                        onClick={() => setIsNotificationOpen(!isNotificationOpen)}
                        className="p-2 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] transition-all relative"
                    >
                        <Bell size={18} />
                        {unreadCount > 0 && (
                            <span className="absolute top-1 right-1 w-2 h-2 bg-[var(--danger)] rounded-full" />
                        )}
                    </button>

                    <button
                        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                        className="p-2 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] transition-all"
                    >
                        {isMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
                    </button>
                </div>
            </header>

            {/* Mobile Menu Overlay */}
            <AnimatePresence>
                {isMobileMenuOpen && (
                    <>
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="md:hidden fixed inset-0 z-40 bg-black/50 backdrop-blur-sm"
                            onClick={() => setIsMobileMenuOpen(false)}
                        />
                        <motion.div
                            initial={{ x: -280 }}
                            animate={{ x: 0 }}
                            exit={{ x: -280 }}
                            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                            className="md:hidden fixed top-0 left-0 bottom-0 z-50 w-[260px] bg-[var(--bg-dark)] border-r border-[var(--glass-border)] p-4 pt-16 overflow-y-auto"
                        >
                            <nav className="space-y-1">
                                {menuItems.map((item) => {
                                    const Icon = item.icon;
                                    const isActive = location.pathname === item.path;
                                    return (
                                        <Link
                                            key={item.path}
                                            to={item.path}
                                            onClick={() => setIsMobileMenuOpen(false)}
                                            className={`flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium transition-all ${isActive
                                                ? 'bg-[var(--primary)]/10 text-[var(--primary)]'
                                                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)]'
                                                }`}
                                        >
                                            <Icon size={20} />
                                            <span>{item.label}</span>
                                        </Link>
                                    );
                                })}
                            </nav>

                            <div className="mt-6 pt-4 border-t border-[var(--glass-border)] space-y-1">
                                <button
                                    onClick={toggleTheme}
                                    className="flex items-center gap-3 w-full px-3 py-3 rounded-xl text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] transition-all"
                                >
                                    {appConfig.theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
                                    <span>{appConfig.theme === 'dark' ? (appConfig.language === 'vi' ? 'Chế độ sáng' : 'Light Mode') : (appConfig.language === 'vi' ? 'Chế độ tối' : 'Dark Mode')}</span>
                                </button>
                                <button
                                    onClick={handleReload}
                                    className="flex items-center gap-3 w-full px-3 py-3 rounded-xl text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] transition-all"
                                >
                                    <RefreshCw size={20} className={isReloading ? 'animate-spin' : ''} />
                                    <span>{appConfig.language === 'vi' ? 'Tải lại' : 'Reload'}</span>
                                </button>

                                <div className="mt-4 pt-4 border-t border-[var(--glass-border)]">
                                    <div className="flex items-center justify-between px-3 py-4 rounded-2xl bg-[var(--bg-surface)]">
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2">
                                                <p className="text-base font-bold text-[var(--text-primary)] truncate">
                                                    {userProfile?.displayName || 'Nhà giao dịch'}
                                                </p>
                                                {isActivated && (
                                                    <span className="px-2 py-0.5 rounded-md bg-emerald-400/10 text-emerald-500 text-[10px] font-black uppercase tracking-widest">Licensed</span>
                                                )}
                                            </div>
                                            <p className="text-sm text-[var(--text-secondary)] truncate opacity-70">
                                                {currentUser?.email}
                                            </p>
                                        </div>
                                    </div>

                                    <button
                                        onClick={handleLogout}
                                        className="mt-3 flex items-center gap-3 w-full px-5 py-3.5 rounded-xl text-sm font-bold text-rose-400 hover:bg-rose-400/10 transition-all border border-rose-400/20"
                                    >
                                        <LogOut size={18} />
                                        <span>{isVi ? 'Đăng xuất tài khoản' : 'Logout Account'}</span>
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>

            {/* Desktop Notification Center — Relative to Sidebar */}
            <div
                className={`hidden md:block fixed top-0 bottom-0 z-50 transition-all duration-300 pointer-events-none`}
                style={{
                    left: sidebarOpen ? 'var(--sidebar-expanded)' : 'var(--sidebar-width)',
                    width: isNotificationOpen ? '384px' : '0',
                    opacity: isNotificationOpen ? 1 : 0
                }}
            >
                <div className="h-full pointer-events-auto">
                    <NotificationCenter
                        isOpen={isNotificationOpen}
                        onClose={() => setIsNotificationOpen(false)}
                        language={appConfig.language}
                    />
                </div>
            </div>

            {/* ===== MAIN CONTENT ===== */}
            <div
                className="flex-1 min-h-screen transition-all duration-300"
                style={{
                    marginLeft: sidebarOpen ? 'var(--sidebar-expanded)' : 'var(--sidebar-width)',
                    paddingTop: '0'
                }}
            >
                {/* Seasonal Decorator Layer */}
                <SeasonDecorator />

                <motion.main
                    key={location.pathname}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.25, ease: [0.25, 0.1, 0.25, 1] }}
                    className="p-6 max-w-[1600px] mx-auto w-full relative z-10 md:pt-6 pt-20"
                >
                    {children}
                </motion.main>
            </div>

            {/* Overlays */}


            <BullBearPet />
            <ToastContainer />
            <CriticalAlertModal
                isOpen={isCriticalAlertOpen}
                onClose={() => {
                    setIsCriticalAlertOpen(false);
                    dismissWarning();
                }}
            />

            <NeuralAdvisor
                isOpen={isAdviceOpen}
                onClose={() => {
                    setIsAdviceOpen(false);
                    notificationStore.clearAdvice();
                }}
                data={adviceData}
                language={appConfig.language}
            />
        </div >
    );
}
