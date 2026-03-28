import { useState, useEffect, useMemo, lazy, Suspense } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    ShieldAlert,
    TrendingDown,
    TrendingUp,
    AlertTriangle,
    Target,
    Activity,
    Calendar,
    Brain,
    Sparkles
} from 'lucide-react';
import { store } from '../lib/store';
import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    Area,
    AreaChart,
    ReferenceLine
} from 'recharts';
import OvertradingWarning from '../components/notifications/OvertradingWarning';

const AIRiskAnalysis = lazy(() => import('../components/ai/AIRiskAnalysis'));

import { useOvertradingMonitor } from '../hooks/useOvertradingMonitor';
import { formatPercent, formatNumber, formatCurrency } from '../lib/formatters';

export default function RiskManagementPage() {
    const [trades, setTrades] = useState([]);
    const [appConfig, setAppConfig] = useState({ language: 'vi' });
    const [accountBalance, setAccountBalance] = useState(1000);
    const [apiKey, setApiKey] = useState('');

    const {
        warningLevel,
        warnings,
        todayStats,
        shouldShowWarning,
        aiAdvice,
        isLoadingAdvice,
        fetchAIAdvice,
        dismissWarning
    } = useOvertradingMonitor({
        maxTradesPerDay: 10,
        maxLossStreak: 3,
        maxDailyLossPercent: 5,
        accountBalance
    });

    const isVi = appConfig.language === 'vi';

    useEffect(() => {
        loadData();
        const handleConfigChange = (event) => {
            setAppConfig(event.detail);
        };
        window.addEventListener('appConfigChanged', handleConfigChange);
        return () => {
            window.removeEventListener('appConfigChanged', handleConfigChange);
        };
    }, []);

    const loadData = async () => {
        const config = await store.get('appConfig', { language: 'vi', activeProvider: 'okx' });
        setAppConfig(config);

        const provider = config.activeProvider || 'okx';
        const savedTrades = await store.get(`trades_${provider}`, []);
        const futuresTrades = (savedTrades || []).filter(t => t.type === 'FUTURES' || t.type === 'SWAP');
        setTrades(futuresTrades);

        const balance = await store.get('accountBalance', 1000);
        setAccountBalance(balance);

        const key = await store.get('geminiApiKey', '');
        setApiKey(key);
    };

    // Calculate equity curve
    const equityData = useMemo(() => {
        if (trades.length === 0) return [];
        let equity = accountBalance;
        const sortedTrades = [...trades].sort((a, b) => new Date(a.date) - new Date(b.date));
        return sortedTrades.map((trade, idx) => {
            equity += parseFloat(trade.pnl || 0);
            return {
                x: idx,
                date: new Date(trade.date).toLocaleDateString(),
                equity: equity,
                pnl: parseFloat(trade.pnl || 0)
            };
        });
    }, [trades, accountBalance]);

    // Calculate drawdown
    const drawdownData = useMemo(() => {
        if (equityData.length === 0) return [];
        let peak = accountBalance;
        return equityData.map(d => {
            if (d.equity > peak) peak = d.equity;
            const drawdown = ((peak - d.equity) / peak) * 100;
            return {
                ...d,
                drawdown: -drawdown,
                peak
            };
        });
    }, [equityData, accountBalance]);

    // Calculate stats
    const stats = useMemo(() => {
        if (trades.length === 0) return null;
        const wins = trades.filter(t => parseFloat(t.pnl) > 0);
        const losses = trades.filter(t => parseFloat(t.pnl) < 0);
        const totalPnl = trades.reduce((sum, t) => sum + parseFloat(t.pnl || 0), 0);
        const winningPnl = wins.reduce((sum, t) => sum + parseFloat(t.pnl || 0), 0);
        const losingPnl = Math.abs(losses.reduce((sum, t) => sum + parseFloat(t.pnl || 0), 0));

        let maxDrawdown = 0;
        for (const d of drawdownData) {
            if (Math.abs(d.drawdown) > maxDrawdown) maxDrawdown = Math.abs(d.drawdown);
        }

        let maxLossStreak = 0;
        let currentStreak = 0;
        for (const trade of trades) {
            if (parseFloat(trade.pnl) < 0) {
                currentStreak++;
                maxLossStreak = Math.max(maxLossStreak, currentStreak);
            } else {
                currentStreak = 0;
            }
        }

        return {
            totalTrades: trades.length,
            winRate: (wins.length / trades.length) * 100,
            totalPnl,
            avgWin: wins.length > 0 ? winningPnl / wins.length : 0,
            avgLoss: losses.length > 0 ? losingPnl / losses.length : 0,
            profitFactor: losingPnl > 0 ? winningPnl / losingPnl : winningPnl > 0 ? Infinity : 0,
            maxDrawdown,
            maxLossStreak
        };
    }, [trades, drawdownData]);

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-7xl mx-auto space-y-6 pb-20 p-4"
        >
            {/* Overtrading Warning Modal */}
            <AnimatePresence>
                {shouldShowWarning && (
                    <motion.div
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        className="mb-6"
                    >
                        <OvertradingWarning
                            warningLevel={warningLevel}
                            warnings={warnings}
                            todayStats={todayStats}
                            aiAdvice={aiAdvice}
                            isLoadingAdvice={isLoadingAdvice}
                            onDismiss={dismissWarning}
                            onRequestAdvice={fetchAIAdvice}
                            language={appConfig.language}
                        />
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <div className="p-3 rounded-2xl bg-gradient-to-br from-red-600 to-rose-700 shadow-lg">
                        <ShieldAlert className="text-white" size={24} />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold gradient-text uppercase tracking-tight">
                            {isVi ? 'Trí tuệ Rủi ro' : 'Risk Intelligence'}
                            <span className="ml-2 text-[10px] bg-[var(--danger)]/20 px-2 py-0.5 rounded-full text-[var(--danger)] font-mono border border-[var(--danger)]/30">v4.0</span>
                        </h1>
                        <p className="text-[10px] text-[var(--text-secondary)] font-bold uppercase tracking-widest">
                            {isVi ? 'Phân tích Rủi ro • Bảo vệ Overtrade' : 'Risk Analysis • Overtrade Guard'}
                        </p>
                    </div>
                </div>

                {warningLevel !== 'none' && (
                    <div className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest ${warningLevel === 'high'
                        ? 'bg-[var(--danger)]/20 text-[var(--danger)] border border-[var(--danger)]/30 animate-pulse'
                        : warningLevel === 'medium'
                            ? 'bg-[var(--warning)]/20 text-[var(--warning)] border border-[var(--warning)]/30'
                            : 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30'
                        }`}>
                        <AlertTriangle size={14} />
                        {warningLevel === 'high' ? (isVi ? 'Rủi ro cực cao!' : 'Extreme Risk!') : (isVi ? 'Cảnh báo rủi ro' : 'Risk Warning')}
                    </div>
                )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Left Column: Stats + Equity */}
                <div className="lg:col-span-8 space-y-6">
                    {/* Stats Dashboard */}
                    {stats && (
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                            <StatCard label={isVi ? 'Tổng Trade' : 'Total'} value={stats.totalTrades} icon={Activity} color="var(--primary)" />
                            <StatCard label={isVi ? "Tỷ lệ Thắng" : "Win Rate"} value={`${formatPercent(stats.winRate)}`} icon={Target} color="var(--success)" />
                            <StatCard label="Max DD" value={`${formatPercent(stats.maxDrawdown)}`} icon={TrendingDown} color="var(--danger)" />
                            <StatCard label={isVi ? 'Chuỗi Thua' : 'Loss Streak'} value={stats.maxLossStreak} icon={AlertTriangle} color="var(--warning)" />
                        </div>
                    )}

                    {/* AI Risk Engine */}
                    <div className="glass-card rounded-3xl p-1">
                        <Suspense fallback={<div className="h-64 animate-pulse bg-[var(--bg-surface)] rounded-3xl" />}>
                            <AIRiskAnalysis trades={trades} language={appConfig.language} accountBalance={accountBalance} mode="compact" />
                        </Suspense>
                    </div>

                    {/* Equity Curve */}
                    <div className="glass-card rounded-3xl p-6">
                        <h3 className="text-xs font-black text-[var(--primary)] uppercase tracking-[0.2em] mb-6 flex items-center gap-2">
                            <TrendingUp size={14} />
                            {isVi ? 'Hiệu suất Equity' : 'Equity Performance'}
                        </h3>
                        {equityData.length > 0 ? (
                            <div style={{ width: '100%', height: 250, minWidth: 0, minHeight: 0 }}>
                                <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                                    <AreaChart data={equityData}>
                                        <defs>
                                            <linearGradient id="equityGrad" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.3} />
                                                <stop offset="95%" stopColor="var(--primary)" stopOpacity={0} />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" stroke="var(--glass-border)" vertical={false} />
                                        <XAxis dataKey="date" hide />
                                        <YAxis hide domain={['auto', 'auto']} />
                                        <Tooltip content={<CustomTooltip currency={appConfig.currency} />} />
                                        <Area type="monotone" dataKey="equity" stroke="var(--primary)" fill="url(#equityGrad)" strokeWidth={3} dot={false} />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>
                        ) : (
                            <div className="h-32 flex items-center justify-center text-[10px] text-[var(--text-muted)] font-bold uppercase tracking-widest">Awaiting Data...</div>
                        )}
                    </div>
                </div>

                {/* Right Column: Drawdown + Advanced Stats */}
                <div className="lg:col-span-4 space-y-6">
                    {/* Drawdown Gauge */}
                    <div className="glass-card rounded-3xl p-6">
                        <h3 className="text-xs font-black text-[var(--danger)] uppercase tracking-[0.2em] mb-6 flex items-center gap-2">
                            <TrendingDown size={14} />
                            {isVi ? 'Phân tích Drawdown' : 'Drawdown Analysis'}
                        </h3>
                        {drawdownData.length > 0 ? (
                            <div style={{ width: '100%', height: 150, minWidth: 0, minHeight: 0 }}>
                                <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                                    <AreaChart data={drawdownData}>
                                        <defs>
                                            <linearGradient id="ddGrad" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="var(--danger)" stopOpacity={0.3} />
                                                <stop offset="95%" stopColor="var(--danger)" stopOpacity={0} />
                                            </linearGradient>
                                        </defs>
                                        <Area type="monotone" dataKey="drawdown" stroke="var(--danger)" fill="url(#ddGrad)" strokeWidth={2} dot={false} />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>
                        ) : (
                            <div className="h-32 flex items-center justify-center text-[10px] text-[var(--text-muted)] font-bold uppercase tracking-widest">{isVi ? 'Ổn định...' : 'Stable...'}</div>
                        )}
                    </div>

                    {/* Efficiency Stats */}
                    {stats && (
                        <div className="glass-card rounded-3xl p-6 space-y-4">
                            <h3 className="text-xs font-black text-[var(--accent)] uppercase tracking-[0.2em] mb-2 flex items-center gap-2">
                                <Sparkles size={14} />
                                {isVi ? 'Chỉ số Hiệu quả' : 'Efficiency Metrics'}
                            </h3>
                            <MetricRow label={isVi ? "Hệ số Lợi nhuận" : "Profit Factor"} value={formatNumber(stats.profitFactor)} color={stats.profitFactor >= 2 ? 'text-[var(--success)]' : 'text-[var(--danger)]'} />
                            <MetricRow label={isVi ? "Thắng TB" : "Avg Win"} value={formatCurrency(stats.avgWin, appConfig.currency)} color="text-[var(--success)]" />
                            <MetricRow label={isVi ? "Thua TB" : "Avg Loss"} value={`-${formatCurrency(stats.avgLoss, appConfig.currency)}`} color="text-[var(--danger)]" />
                            <MetricRow label={isVi ? "Tổng PnL" : "Total PnL"} value={formatCurrency(stats.totalPnl, appConfig.currency)} color={stats.totalPnl >= 0 ? 'text-[var(--success)]' : 'text-[var(--danger)]'} />
                        </div>
                    )}
                </div>
            </div>
        </motion.div>
    );
}

function StatCard({ label, value, icon: Icon, color }) {
    return (
        <div className="p-4 rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-card)] shadow-sm group hover:shadow-md transition-all">
            <div className="flex items-center gap-2 mb-2">
                <div className="p-1.5 rounded-lg" style={{ background: `${color.replace(')', '-rgb), 0.1)')}`.replace('var(--', 'rgba(var(--'), color: color }}>
                    <Icon size={14} />
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">{label}</span>
            </div>
            <p className="text-xl font-bold tracking-tight text-[var(--text-primary)]" style={{ color: color }}>{value}</p>
        </div>
    );
}

function MetricRow({ label, value, color }) {
    return (
        <div className="flex justify-between items-center py-2 border-b border-[var(--glass-border)] last:border-0">
            <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase">{label}</span>
            <span className={`text-xs font-black font-mono ${color}`}>{value}</span>
        </div>
    );
}

function CustomTooltip({ active, payload, currency }) {
    if (active && payload && payload.length) {
        return (
            <div className="glass-card p-3 rounded-xl shadow-xl">
                <p className="text-[10px] font-bold text-[var(--text-muted)] uppercase mb-1">{payload[0].payload.date}</p>
                <p className="text-sm font-bold text-[var(--primary)] font-mono tracking-tight">
                    {formatCurrency(payload[0].value, currency)}
                </p>
            </div>
        );
    }
    return null;
}
