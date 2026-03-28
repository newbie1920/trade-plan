import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { store } from '../lib/store';
import { formatCurrency } from '../lib/formatters';
import {
    Activity,
    TrendingUp,
    DollarSign,
    Award,
    ArrowUpRight,
    ArrowDownRight,
    PieChart,
    RefreshCw,
    Filter,
    X,
    LayoutDashboard,
    Download
} from 'lucide-react';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
    ResponsiveContainer, Cell, Legend, PieChart as RechartsPie, Pie
} from 'recharts';

// Component imports
import PnLCalendar from '../components/trading/PnLCalendar';
import AdvancedFilter from '../components/ui/AdvancedFilter';
import TradeInsights from '../components/trading/TradeInsights';
import { FuturesAnalysis, StatsCards } from '../components/dashboard';
import okxService from '../lib/marketService';

// Hook imports
import { useAppConfig } from '../hooks/useAppConfig';
import { useTrades } from '../hooks/useTrades';

/**
 * DashboardPage — Stitch Style
 */
// Helper Component for Updates
// Helper Component for Updates
function UpdateChecker() {
    const [status, setStatus] = useState('idle'); // idle, checking, available, downloading, downloaded, error
    const [progress, setProgress] = useState(0);
    const [updateInfo, setUpdateInfo] = useState(null);
    const [showModal, setShowModal] = useState(false);

    const checkUpdate = async () => {
        if (!window.electronAPI?.checkForUpdate) return;
        setStatus('checking');
        try {
            const result = await window.electronAPI.checkForUpdate();
            // result is the full object from electron-updater
            if (!result || result.error) {
                setStatus('idle');
                alert('Không thể kiểm tra cập nhật. Vui lòng thử lại sau.');
            }
        } catch (e) {
            setStatus('error');
            setTimeout(() => setStatus('idle'), 3000);
        }
    };

    const download = async () => {
        if (!window.electronAPI?.downloadUpdate) return;
        setShowModal(false);
        setStatus('downloading');
        await window.electronAPI.downloadUpdate();
    };

    const install = () => {
        if (window.electronAPI?.quitAndInstall) window.electronAPI.quitAndInstall();
    };

    useEffect(() => {
        if (!window.electronAPI) return;

        const unsub1 = window.electronAPI.onUpdateAvailable((info) => {
            console.log('Update available:', info);
            setUpdateInfo(info);
            setStatus('available');
            setShowModal(true);
        });

        const unsub2 = window.electronAPI.onUpdateDownloaded(() => {
            setStatus('downloaded');
            setShowModal(false);
        });

        const unsub3 = window.electronAPI.onDownloadProgress((p) => {
            setProgress(p.percent);
        });

        const unsub4 = window.electronAPI.onUpdateNotAvailable(() => {
            if (status === 'checking') {
                setStatus('idle');
                alert('Bạn đang sử dụng phiên bản mới nhất.');
            }
        });

        return () => { unsub1(); unsub2(); unsub3(); unsub4(); };
    }, [status]);

    return (
        <>
            {/* Status Button */}
            {status === 'idle' && (
                <button
                    onClick={checkUpdate}
                    className="p-2 rounded-xl bg-[var(--bg-card)] border border-[var(--glass-border)] text-[var(--text-secondary)] hover:text-[var(--primary)] transition-all"
                    title="Kiểm tra cập nhật"
                >
                    <RefreshCw size={16} />
                </button>
            )}

            {status === 'checking' && (
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[var(--bg-card)] border border-[var(--glass-border)] text-xs text-[var(--text-secondary)]">
                    <RefreshCw size={14} className="animate-spin text-[var(--primary)]" />
                    <span>Đang kiểm tra...</span>
                </div>
            )}

            {status === 'available' && !showModal && (
                <button onClick={() => setShowModal(true)} className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-blue-600/20 text-blue-400 text-xs font-bold border border-blue-500/30">
                    <ArrowDownRight size={14} /> Có bản cập nhật
                </button>
            )}

            {status === 'downloading' && (
                <div className="flex items-center gap-3 px-3 py-1.5 rounded-xl bg-[var(--bg-card)] border border-[var(--glass-border)] max-w-[150px]">
                    <div className="flex-1 h-1.5 bg-white/5 rounded-full overflow-hidden">
                        <motion.div
                            className="h-full bg-[var(--primary)]"
                            initial={{ width: 0 }}
                            animate={{ width: `${progress}%` }}
                        />
                    </div>
                    <span className="text-[10px] font-mono text-[var(--text-secondary)]">{progress.toFixed(0)}%</span>
                </div>
            )}

            {status === 'downloaded' && (
                <button onClick={install} className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-green-600 text-white text-xs font-bold animate-pulse shadow-lg shadow-green-500/20">
                    <RefreshCw size={14} /> Cài đặt & Khởi động lại
                </button>
            )}

            {/* Update Confirmation Modal */}
            <AnimatePresence>
                {showModal && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                            onClick={() => setShowModal(false)}
                        />
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.9, y: 20 }}
                            className="relative w-full max-w-md bg-[var(--bg-dark)] border border-[var(--glass-border)] rounded-3xl p-8 shadow-2xl overflow-hidden"
                        >
                            <div className="absolute top-0 left-0 right-0 h-32 bg-gradient-to-b from-[var(--primary)]/10 to-transparent pointer-events-none" />

                            <div className="relative">
                                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[var(--primary)] to-[var(--secondary)] flex items-center justify-center mb-6 shadow-xl shadow-[var(--primary)]/20 mx-auto">
                                    <Download size={32} className="text-white" />
                                </div>

                                <div className="text-center mb-8">
                                    <h2 className="text-2xl font-bold text-[var(--text-primary)] mb-2">
                                        Phiên bản mới đã sẵn sàng!
                                    </h2>
                                    <div className="inline-flex items-center px-3 py-1 rounded-full bg-[var(--primary)]/10 text-[var(--primary)] text-sm font-bold border border-[var(--primary)]/20">
                                        v{updateInfo?.version || 'Mới'}
                                    </div>
                                </div>

                                {updateInfo?.releaseNotes && (
                                    <div className="mb-8 p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--glass-border)]">
                                        <p className="text-xs font-bold text-[var(--text-secondary)] uppercase tracking-widest mb-3 flex items-center gap-2">
                                            <Activity size={12} /> Có gì mới?
                                        </p>
                                        <div
                                            className="text-sm text-[var(--text-primary)] leading-relaxed opacity-80 max-h-40 overflow-y-auto pr-2 custom-scrollbar"
                                            dangerouslySetInnerHTML={{ __html: updateInfo.releaseNotes }}
                                        />
                                    </div>
                                )}

                                <div className="flex flex-col gap-3">
                                    <button
                                        onClick={download}
                                        className="w-full py-4 rounded-2xl bg-[var(--primary)] text-white font-bold hover:brightness-110 active:scale-[0.98] transition-all shadow-xl shadow-[var(--primary)]/20"
                                    >
                                        Cập nhật ngay
                                    </button>
                                    <button
                                        onClick={() => setShowModal(false)}
                                        className="w-full py-4 rounded-2xl bg-transparent text-[var(--text-secondary)] font-medium hover:text-[var(--text-primary)] hover:bg-white/5 transition-all"
                                    >
                                        Để sau
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </>
    );
}

export default function DashboardPage() {
    // === CUSTOM HOOKS ===
    const { config: appConfig, updateConfig } = useAppConfig();
    const { trades } = useTrades(appConfig.activeProvider || 'okx');

    // === STATE ===
    const [filteredTrades, setFilteredTrades] = useState([]);
    const [stats, setStats] = useState({
        totalPnl: 0, winRate: 0, winStreak: 0, todayPnl: 0,
        totalTrades: 0, wins: 0, losses: 0, profitFactor: 0,
        avgWin: 0, avgLoss: 0, rrRatio: 0
    });
    const [currency, setCurrency] = useState(appConfig.currency || 'USDT');
    const [calendarDate, setCalendarDate] = useState(new Date());
    const [activeTab, setActiveTab] = useState(2);
    const [isLoading, setIsLoading] = useState(false);
    const [showFilter, setShowFilter] = useState(false);
    const [activeFilters, setActiveFilters] = useState(null);
    const [lastSyncTime, setLastSyncTime] = useState(null);

    // === EFFECTS ===
    useEffect(() => {
        setCurrency(appConfig.currency || 'USDT');
    }, [appConfig.currency]);

    useEffect(() => {
        const refreshTime = async () => {
            const time = await store.get('lastSyncTime');
            if (time) setLastSyncTime(time);
        };
        refreshTime();

        const handleSyncCompleted = (event) => setLastSyncTime(event.detail.time);
        window.addEventListener('syncCompleted', handleSyncCompleted);

        return () => window.removeEventListener('syncCompleted', handleSyncCompleted);
    }, []);

    useEffect(() => {
        if (trades.length > 0) {
            calculateStats(trades);
        }
    }, [trades]);

    // Fetch Spot Prices when tab is active
    const [spotPrices, setSpotPrices] = useState({});
    const spotTrades = trades.filter(t => t.type === 'SPOT');

    useEffect(() => {
        if (activeTab === 1 && spotTrades.length > 0) {
            const fetchPrices = async () => {
                const uniqueSymbols = [...new Set(spotTrades.map(t => t.symbol))];
                const newPrices = {};

                await Promise.all(uniqueSymbols.map(async (sym) => {
                    const price = await okxService.fetchTicker(sym);
                    if (price) newPrices[sym] = price;
                }));

                setSpotPrices(prev => ({ ...prev, ...newPrices }));
            };

            fetchPrices();
            const interval = setInterval(fetchPrices, 60000); // 1 min refresh is enough
            return () => clearInterval(interval);
        }
    }, [activeTab, spotTrades.length]);

    // === LOGIC ===
    const calculateStats = (data) => {
        if (!data || data.length === 0) {
            setStats({ totalPnl: 0, winRate: 0, winStreak: 0, todayPnl: 0, totalTrades: 0, wins: 0, losses: 0, profitFactor: 0, avgWin: 0, avgLoss: 0, rrRatio: 0 });
            return;
        }

        const sortedData = [...data].sort((a, b) => new Date(a.date) - new Date(b.date));
        let totalPnl = 0, wins = 0, losses = 0, totalWinPnl = 0, totalLossPnl = 0, maxWinStreak = 0, currentWinStreak = 0;
        const today = new Date().toISOString().split('T')[0];
        let todayPnlTotal = 0;

        sortedData.forEach(t => {
            const pnl = parseFloat(t.pnl) || 0;
            totalPnl += pnl;
            if (t.date === today) todayPnlTotal += pnl;
            if (pnl > 0) { wins++; totalWinPnl += pnl; currentWinStreak++; }
            else if (pnl < 0) { losses++; totalLossPnl += Math.abs(pnl); currentWinStreak = 0; }
            if (currentWinStreak > maxWinStreak) maxWinStreak = currentWinStreak;
        });

        const avgWin = wins > 0 ? totalWinPnl / wins : 0;
        const avgLoss = losses > 0 ? totalLossPnl / losses : 0;

        setStats({
            totalPnl, winRate: data.length > 0 ? (wins / data.length) * 100 : 0,
            winStreak: maxWinStreak, todayPnl: todayPnlTotal, totalTrades: data.length,
            wins, losses, profitFactor: totalLossPnl > 0 ? totalWinPnl / totalLossPnl : (totalWinPnl > 0 ? 99 : 0),
            avgWin, avgLoss, rrRatio: avgLoss > 0 ? avgWin / avgLoss : 0
        });
    };

    // === HANDLERS ===
    const handleApplyFilter = (filters) => {
        setActiveFilters(filters);
        let filtered = [...trades];
        if (filters.dateFrom) filtered = filtered.filter(t => t.date >= filters.dateFrom);
        if (filters.dateTo) filtered = filtered.filter(t => t.date <= filters.dateTo);
        if (filters.symbol) filtered = filtered.filter(t => t.symbol.includes(filters.symbol));
        if (filters.type !== 'all') filtered = filtered.filter(t => t.type === filters.type);
        if (filters.side !== 'all') filtered = filtered.filter(t => t.side === filters.side);
        if (filters.minPnl) filtered = filtered.filter(t => parseFloat(t.pnl) >= parseFloat(filters.minPnl));
        if (filters.maxPnl) filtered = filtered.filter(t => parseFloat(t.pnl) <= parseFloat(filters.maxPnl));
        setFilteredTrades(filtered);
        calculateStats(filtered);
    };

    const clearFilters = () => {
        setActiveFilters(null);
        setFilteredTrades([]);
        calculateStats(trades);
    };

    const handleTradeUpdate = async (updatedTrade) => {
        const provider = appConfig.activeProvider || 'okx';
        const key = `trades_${provider}`;
        const updatedTrades = trades.map(t =>
            t.id === updatedTrade.id || (t.date === updatedTrade.date && t.symbol === updatedTrade.symbol && t.pnl === updatedTrade.pnl)
                ? updatedTrade : t
        );
        await store.set(key, updatedTrades);
        calculateStats(updatedTrades);
    };

    const updateCurrency = async (newCurrency) => {
        setCurrency(newCurrency);
        await updateConfig({ currency: newCurrency });
    };

    const exportToCSV = () => {
        const dataToExport = activeFilters ? filteredTrades : trades;
        const headers = ['Date', 'Symbol', 'Type', 'Side', 'Volume', 'Leverage', 'PnL', 'Note'];
        const csvData = dataToExport.map(t => [t.date, t.symbol, t.type, t.side, t.volume, t.leverage, t.pnl, t.note || '']);
        const csv = [headers.join(','), ...csvData.map(row => row.join(','))].join('\n');
        const blob = new Blob([csv], { type: 'text/csv' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `trades_export_${new Date().toISOString().split('T')[0]}.csv`;
        link.click();
    };

    // === COMPUTED ===
    const formatVal = (val) => {
        if (currency === 'VND') {
            return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val * appConfig.vndRate);
        }
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);
    };

    const getRank = (winRate, totalTrades) => {
        if (totalTrades < 5) return { title: "Newbie", color: "text-[var(--text-muted)]" };
        if (winRate >= 80) return { title: "Diamond 💎", color: "text-cyan-400" };
        if (winRate >= 60) return { title: "Pro 🚀", color: "text-[var(--success)]" };
        if (winRate >= 40) return { title: "Apprentice 🛠️", color: "text-[var(--warning)]" };
        return { title: "Rookie 📄", color: "text-[var(--danger)]" };
    };

    const rank = getRank(stats.winRate, stats.totalTrades);

    // === RENDER ===
    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
                <RefreshCw className="animate-spin text-[var(--primary)]" size={32} />
                <p className="text-[var(--text-secondary)] text-sm">
                    {appConfig.language === 'vi' ? 'Đang tải dữ liệu...' : 'Loading data...'}
                </p>
            </div>
        );
    }

    const spotPnl = spotTrades.reduce((acc, t) => acc + (parseFloat(t.pnl) || 0), 0);
    const spotVolume = spotTrades.reduce((acc, t) => acc + (parseFloat(t.volume) || 0), 0);

    const COLORS = ['#58a6ff', '#3fb950', '#d29922', '#f85149', '#8b5cf6', '#f778ba', '#06b6d4', '#84cc16'];

    const tabs = appConfig.language === 'vi'
        ? ['Tổng quan', 'Spot', 'Futures']
        : ['Overview', 'Spot', 'Futures'];

    return (
        <div className="max-w-7xl mx-auto space-y-6 pb-10">
            {/* Clean Header */}
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-semibold text-[var(--text-primary)]">
                        {appConfig.language === 'vi' ? 'Tổng quan' : 'Dashboard'}
                    </h1>
                    <p className="text-sm text-[var(--text-secondary)] mt-1">
                        {appConfig.language === 'vi' ? 'Phân tích hiệu suất giao dịch' : 'Trading performance analytics'}
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    {/* Sync Status */}
                    {lastSyncTime && (
                        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                            <div className="w-1.5 h-1.5 bg-[var(--success)] rounded-full" />
                            <span>{new Date(lastSyncTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                    )}

                    {/* Currency Toggle */}
                    <div className="flex bg-[var(--bg-card)] p-1 rounded-xl border border-[var(--glass-border)]">
                        {['USDT', 'VND'].map(cur => (
                            <button
                                key={cur}
                                onClick={() => updateCurrency(cur)}
                                className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-all ${currency === cur
                                    ? 'bg-[var(--primary)] text-white'
                                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                                    }`}
                            >
                                {cur}
                            </button>
                        ))}
                    </div>

                    {/* Rank */}
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[var(--bg-card)] border border-[var(--glass-border)]">
                        <Award size={16} className={rank.color} />
                        <span className={`text-xs font-medium ${rank.color}`}>{rank.title}</span>
                    </div>

                    {/* Filter */}
                    <button
                        onClick={() => setShowFilter(true)}
                        className="p-2 rounded-xl bg-[var(--bg-card)] border border-[var(--glass-border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[rgba(255,255,255,0.1)] transition-all relative"
                    >
                        <Filter size={16} />
                        {activeFilters && (
                            <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-[var(--primary)] rounded-full" />
                        )}
                    </button>

                    {/* Export */}
                    <button
                        onClick={exportToCSV}
                        className="p-2 rounded-xl bg-[var(--bg-card)] border border-[var(--glass-border)] text-[var(--text-secondary)] hover:text-[var(--success)] hover:border-[rgba(255,255,255,0.1)] transition-all"
                        title={appConfig.language === 'vi' ? 'Xuất CSV' : 'Export CSV'}
                    >
                        <Download size={16} />
                    </button>

                    {/* Check Updates */}
                    <UpdateChecker />
                </div>
            </div>

            {/* Tab Navigation — Clean Pills */}
            <div className="flex gap-1 bg-[var(--bg-card)] p-1 rounded-xl border border-[var(--glass-border)] w-fit">
                {tabs.map((tab, idx) => (
                    <button
                        key={tab}
                        onClick={() => setActiveTab(idx)}
                        className={`relative px-5 py-2 text-sm font-medium rounded-lg transition-all ${activeTab === idx
                            ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                            }`}
                    >
                        {tab}
                    </button>
                ))}
            </div>

            {/* Filter Modal */}
            {showFilter && <AdvancedFilter onApply={handleApplyFilter} onClose={() => setShowFilter(false)} language={appConfig.language} />}

            {/* Tab 0: Asset Analysis */}
            {activeTab === 0 && (
                <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="glass-card p-5 rounded-2xl">
                            <p className="text-[var(--text-secondary)] text-xs font-medium mb-2">{appConfig.language === 'vi' ? 'Tổng P&L' : 'Total Net PnL'}</p>
                            <p className={`text-2xl font-semibold ${stats.totalPnl >= 0 ? 'text-[var(--success)]' : 'text-[var(--danger)]'}`}>{formatVal(stats.totalPnl)}</p>
                        </div>
                        <div className="glass-card p-5 rounded-2xl">
                            <p className="text-[var(--text-secondary)] text-xs font-medium mb-2">{appConfig.language === 'vi' ? 'Tổng Khối lượng' : 'Total Volume'}</p>
                            <p className="text-2xl font-semibold text-[var(--primary)]">{formatVal(trades.reduce((acc, t) => acc + (parseFloat(t.volume) || 0), 0))}</p>
                        </div>
                        <div className="glass-card p-5 rounded-2xl">
                            <p className="text-[var(--text-secondary)] text-xs font-medium mb-2">{appConfig.language === 'vi' ? 'Số ngày Giao dịch' : 'Active Days'}</p>
                            <p className="text-2xl font-semibold text-[var(--secondary)]">{new Set(trades.map(t => new Date(t.date).toDateString())).size}</p>
                        </div>
                    </div>

                    {/* Charts Row */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {/* Coin Performance */}
                        <div className="glass-card p-5 rounded-2xl flex flex-col">
                            <h3 className="text-sm font-medium text-[var(--text-primary)] mb-4">{appConfig.language === 'vi' ? 'Hiệu suất theo Coin' : 'Performance by Coin'}</h3>
                            <div className="flex-1 min-h-[300px] w-full" style={{ minHeight: 300 }}>
                                {trades.length > 0 ? (
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={Object.entries(trades.reduce((acc, t) => {
                                            const symbol = t.symbol.split('-')[0];
                                            acc[symbol] = (acc[symbol] || 0) + (parseFloat(t.pnl) || 0);
                                            return acc;
                                        }, {})).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 10)}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                                            <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                                            <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                                            <Tooltip contentStyle={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--glass-border)', borderRadius: '12px', color: 'var(--text-primary)', fontSize: '12px' }} />
                                            <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                                                {Object.entries(trades.reduce((acc, t) => { const s = t.symbol.split('-')[0]; acc[s] = (acc[s] || 0) + (parseFloat(t.pnl) || 0); return acc; }, {}))
                                                    .map(([_, v], i) => <Cell key={i} fill={v >= 0 ? 'var(--success)' : 'var(--danger)'} />)}
                                            </Bar>
                                        </BarChart>
                                    </ResponsiveContainer>
                                ) : (
                                    <div className="flex items-center justify-center h-full text-[var(--text-muted)] text-sm">
                                        {appConfig.language === 'vi' ? 'Chưa có dữ liệu' : 'No data available'}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Portfolio Distribution */}
                        <div className="glass-card p-5 rounded-2xl flex flex-col">
                            <h3 className="text-sm font-medium text-[var(--text-primary)] mb-4">{appConfig.language === 'vi' ? 'Phân bổ Danh mục' : 'Portfolio Distribution'}</h3>
                            <div className="flex-1 min-h-[300px] w-full" style={{ minHeight: 300 }}>
                                {trades.length > 0 ? (
                                    <ResponsiveContainer width="100%" height="100%">
                                        <RechartsPie>
                                            <Pie
                                                data={Object.entries(trades.reduce((acc, t) => { const s = t.symbol.split('-')[0]; acc[s] = (acc[s] || 0) + (parseFloat(t.volume) || 0); return acc; }, {}))
                                                    .map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 8)}
                                                cx="50%" cy="50%" outerRadius={90} innerRadius={50} fill="#8884d8" dataKey="value"
                                                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}
                                                strokeWidth={0}
                                            >
                                                {Object.keys(trades.reduce((acc, t) => { const s = t.symbol.split('-')[0]; acc[s] = true; return acc; }, {})).slice(0, 8).map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                                            </Pie>
                                            <Legend wrapperStyle={{ fontSize: '11px', color: 'var(--text-secondary)' }} />
                                            <Tooltip contentStyle={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--glass-border)', borderRadius: '12px', color: 'var(--text-primary)', fontSize: '12px' }} />
                                        </RechartsPie>
                                    </ResponsiveContainer>
                                ) : (
                                    <div className="flex items-center justify-center h-full text-[var(--text-muted)] text-sm">
                                        {appConfig.language === 'vi' ? 'Chưa có dữ liệu' : 'No data available'}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    <TradeInsights trades={trades} currency={currency} vndRate={appConfig.vndRate} />

                    {/* Economic Calendar */}
                    <div className="glass-card rounded-2xl overflow-hidden">
                        <div className="px-5 py-4 border-b border-[var(--glass-border)]">
                            <h3 className="text-sm font-medium text-[var(--text-primary)]">{appConfig.language === 'vi' ? 'Lịch Kinh tế' : 'Economic Calendar'}</h3>
                        </div>
                        <iframe
                            src="https://sslecal2.investing.com?columns=exc_flags,exc_currency,exc_importance,exc_actual,exc_forecast,exc_previous&importance=3&features=datepicker,timezone,filters&countries=5&calType=week&timeZone=80&lang=1"
                            width="100%" height="400" frameBorder="0" allowtransparency="true" className="bg-transparent"
                        />
                    </div>
                </div>
            )}

            {/* Tab 1: Spot Analysis */}
            {activeTab === 1 && (
                <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="glass-card p-5 rounded-2xl">
                            <p className="text-[var(--text-secondary)] text-xs font-medium mb-2">{appConfig.language === 'vi' ? 'Tổng Spot' : 'Total Spot Trades'}</p>
                            <p className="text-2xl font-semibold text-[var(--accent)]">{spotTrades.length}</p>
                        </div>
                        <div className="glass-card p-5 rounded-2xl">
                            <p className="text-[var(--text-secondary)] text-xs font-medium mb-2">{appConfig.language === 'vi' ? 'PnL Spot' : 'Spot PnL'}</p>
                            <p className={`text-2xl font-semibold ${spotPnl >= 0 ? 'text-[var(--success)]' : 'text-[var(--danger)]'}`}>{formatVal(spotPnl)}</p>
                        </div>
                        <div className="glass-card p-5 rounded-2xl">
                            <p className="text-[var(--text-secondary)] text-xs font-medium mb-2">{appConfig.language === 'vi' ? 'Volume Spot' : 'Spot Volume'}</p>
                            <p className="text-2xl font-semibold text-[var(--warning)]">{formatVal(spotVolume)}</p>
                        </div>
                    </div>

                    {/* Spot Trades Table */}
                    <div className="glass-card rounded-2xl overflow-hidden">
                        <div className="px-5 py-4 border-b border-[var(--glass-border)]">
                            <h3 className="text-sm font-medium text-[var(--text-primary)]">{appConfig.language === 'vi' ? 'Giao dịch Spot gần đây' : 'Recent Spot Trades'}</h3>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead>
                                    <tr className="border-b border-[var(--glass-border)]">
                                        <th className="px-5 py-3 text-left text-xs font-medium text-[var(--text-muted)]">{appConfig.language === 'vi' ? 'Ngày' : 'Date'}</th>
                                        <th className="px-5 py-3 text-left text-xs font-medium text-[var(--text-muted)]">{appConfig.language === 'vi' ? 'Cặp' : 'Pair'}</th>
                                        <th className="px-5 py-3 text-left text-xs font-medium text-[var(--text-muted)]">{appConfig.language === 'vi' ? 'Hướng' : 'Side'}</th>
                                        <th className="px-5 py-3 text-right text-xs font-medium text-[var(--text-muted)]">{appConfig.language === 'vi' ? 'Khối lượng' : 'Volume'}</th>
                                        <th className="px-5 py-3 text-right text-xs font-medium text-[var(--text-muted)]">{appConfig.language === 'vi' ? 'P&L' : 'PnL'}</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {spotTrades.length > 0 ? spotTrades.slice(0, 10).map((trade, i) => {
                                        const currentPrice = spotPrices[trade.symbol];
                                        const entryPrice = parseFloat(trade.entryPrice);
                                        const isBuy = trade.side === 'buy';
                                        let unrealizedPnl = null;
                                        let pnlPercent = null;
                                        let isHolding = isBuy && (!trade.pnl || parseFloat(trade.pnl) === 0);

                                        // Calculate Unrealized PnL for Buys if current price exists
                                        if (isHolding && currentPrice && entryPrice) {
                                            const vol = parseFloat(trade.volume);
                                            unrealizedPnl = (currentPrice - entryPrice) * vol;
                                            pnlPercent = ((currentPrice - entryPrice) / entryPrice) * 100;
                                        }

                                        return (
                                            <tr key={i} className="border-b border-[var(--glass-border)] last:border-0 hover:bg-[var(--bg-surface)] transition-colors">
                                                <td className="px-5 py-3 text-sm text-[var(--text-primary)]">{new Date(trade.date).toLocaleDateString()}</td>
                                                <td className="px-5 py-3 text-sm font-medium text-[var(--primary)] text-left">
                                                    {trade.symbol}
                                                    {currentPrice && isHolding && (
                                                        <div className="text-[10px] text-[var(--text-secondary)] mt-0.5">
                                                            Current: {formatVal(currentPrice)}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="px-5 py-3">
                                                    <span className={`stitch-chip ${trade.side === 'buy' ? 'success' : 'danger'}`}>
                                                        {trade.side.toUpperCase()}
                                                    </span>
                                                    {isHolding && (
                                                        <span className="ml-2 px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                                                            HOLD
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-5 py-3 text-sm text-right text-[var(--text-primary)]">{formatVal(trade.volume)}</td>
                                                <td className="px-5 py-3 text-sm text-right font-medium">
                                                    <div className={`${parseFloat(trade.pnl) >= 0 ? 'text-[var(--success)]' : 'text-[var(--danger)]'}`}>
                                                        {parseFloat(trade.pnl) !== 0 ? (parseFloat(trade.pnl) > 0 ? '+' : '') + formatVal(trade.pnl) : '-'}
                                                    </div>
                                                    {isHolding && unrealizedPnl !== null && (
                                                        <div className={`text-[10px] mt-0.5 font-medium ${unrealizedPnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                                                            {unrealizedPnl > 0 ? '+' : ''}{formatVal(unrealizedPnl)} ({pnlPercent.toFixed(1)}%)
                                                        </div>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    }) : (
                                        <tr><td colSpan="5" className="px-5 py-12 text-center text-[var(--text-muted)] text-sm">{appConfig.language === 'vi' ? 'Không tìm thấy giao dịch spot.' : 'No spot trades found.'}</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {/* Tab 2: Futures Analysis */}
            {activeTab === 2 && (
                <FuturesAnalysis
                    trades={trades}
                    stats={stats}
                    appConfig={appConfig}
                    currency={currency}
                    formatVal={formatVal}
                    calendarDate={calendarDate}
                    onMonthChange={setCalendarDate}
                    onTradeUpdate={handleTradeUpdate}
                />
            )}
        </div>
    );
}
