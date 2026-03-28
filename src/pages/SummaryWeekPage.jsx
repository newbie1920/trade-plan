import { useState, useEffect, useMemo } from 'react';
import { store } from '../lib/store';
import { Calendar, TrendingUp, TrendingDown, DollarSign, BarChart3, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import { format, startOfWeek, endOfWeek, eachDayOfInterval, isSameDay, subWeeks, addWeeks } from 'date-fns';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

export default function SummaryWeekPage() {
    const [trades, setTrades] = useState([]);
    const [currentDate, setCurrentDate] = useState(new Date());
    const [appConfig, setAppConfig] = useState({ language: 'vi', vndRate: 25450, currency: 'USDT' });
    const [stats, setStats] = useState({ totalPnl: 0, winRate: 0, count: 0 });

    useEffect(() => {
        loadData();
    }, [currentDate]);

    const loadData = async () => {
        const config = await store.get('appConfig', { language: 'vi', vndRate: 25450, currency: 'USDT', activeProvider: 'okx' });
        setAppConfig(config);

        const provider = config.activeProvider || 'okx';
        const key = `trades_${provider}`;
        const savedTrades = await store.get(key, []);
        setTrades(savedTrades);

        calculateStats(savedTrades);
    };

    const calculateStats = (allTrades) => {
        const start = startOfWeek(currentDate, { weekStartsOn: 1 });
        const end = endOfWeek(currentDate, { weekStartsOn: 1 });

        const weekTrades = allTrades.filter(t => {
            const date = new Date(t.date);
            return date >= start && date <= end;
        });

        const pnl = weekTrades.reduce((acc, t) => acc + (parseFloat(t.pnl) || 0), 0);
        const wins = weekTrades.filter(t => (parseFloat(t.pnl) || 0) > 0).length;

        setStats({
            totalPnl: pnl,
            winRate: weekTrades.length > 0 ? (wins / weekTrades.length) * 100 : 0,
            count: weekTrades.length
        });
    };

    const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 });
    const weekEnd = endOfWeek(currentDate, { weekStartsOn: 1 });
    const days = eachDayOfInterval({ start: weekStart, end: weekEnd });

    const chartData = days.map(day => {
        const dayTrades = trades.filter(t => isSameDay(new Date(t.date), day));
        const pnl = dayTrades.reduce((acc, t) => acc + (parseFloat(t.pnl) || 0), 0);
        return {
            name: format(day, 'EEE'),
            fullDate: format(day, 'dd/MM'),
            pnl: parseFloat(pnl.toFixed(2))
        };
    });

    const formatVal = (val) => {
        if (appConfig.currency === 'VND') {
            return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val * appConfig.vndRate);
        }
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);
    };

    // Calculate historical weeks for the table
    const historicalWeeks = useMemo(() => {
        const result = [];
        for (let i = 0; i < 10; i++) {
            const d = subWeeks(new Date(), i);
            const start = startOfWeek(d, { weekStartsOn: 1 });
            const end = endOfWeek(d, { weekStartsOn: 1 });

            const weekTrades = trades.filter(t => {
                const date = new Date(t.date);
                return date >= start && date <= end;
            });
            const pnl = weekTrades.reduce((acc, t) => acc + (parseFloat(t.pnl) || 0), 0);
            const winCount = weekTrades.filter(t => (parseFloat(t.pnl) || 0) > 0).length;
            const winRate = weekTrades.length > 0 ? (winCount / weekTrades.length) * 100 : 0;

            result.push({
                date: d,
                label: `${format(start, 'dd/MM')} - ${format(end, 'dd/MM')}`,
                pnl,
                count: weekTrades.length,
                winRate
            });
        }
        return result;
    }, [trades]);

    return (
        <div className="max-w-[1600px] mx-auto space-y-4 pb-4 h-[calc(100vh-100px)] flex flex-col overflow-hidden">
            {/* Top Bar: Header + Navigation + Quick Stats */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 shrink-0">
                {/* Header & Nav */}
                <div className="lg:col-span-5 glass p-4 rounded-2xl border border-[var(--glass-border)] flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-500/20 rounded-xl text-blue-400 border border-blue-500/20">
                            <Calendar size={20} />
                        </div>
                        <div>
                            <h1 className="text-lg font-black tracking-tight text-text-primary leading-tight">
                                {appConfig.language === 'vi' ? 'Hiệu Suất Tuần' : 'Weekly Perf'}
                            </h1>
                            <p className="text-blue-400 font-mono text-[10px] font-bold uppercase tracking-wider">
                                {format(weekStart, 'dd MMM')} — {format(weekEnd, 'dd MMM')}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 bg-[var(--bg-card)]/50 p-1 rounded-xl border border-[var(--glass-border)]">
                        <button onClick={() => setCurrentDate(subWeeks(currentDate, 1))} className="p-1.5 hover:bg-blue-500/10 rounded-lg transition-all text-text-secondary">
                            <ChevronLeft size={18} />
                        </button>
                        <button onClick={() => setCurrentDate(new Date())} className="px-3 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-[10px] font-black uppercase transition-all shadow-md">
                            {appConfig.language === 'vi' ? 'Nay' : 'Now'}
                        </button>
                        <button onClick={() => setCurrentDate(addWeeks(currentDate, 1))} className="p-1.5 hover:bg-blue-500/10 rounded-lg transition-all text-text-secondary">
                            <ChevronRight size={18} />
                        </button>
                    </div>
                </div>

                {/* Compact Stats */}
                <div className="lg:col-span-7 grid grid-cols-4 gap-3">
                    {[
                        { label: 'Net PnL', val: formatVal(stats.totalPnl), color: stats.totalPnl >= 0 ? 'text-emerald-400' : 'text-red-400', icon: TrendingUp, bg: 'bg-emerald-500/10' },
                        { label: 'Trades', val: `${stats.count}`, color: 'text-blue-400', icon: DollarSign, bg: 'bg-blue-500/10' },
                        { label: 'Win Rate', val: `${stats.winRate.toFixed(1)}%`, color: 'text-purple-400', icon: BarChart3, bg: 'bg-purple-500/10' },
                        { label: 'Avg/Trade', val: formatVal(stats.count > 0 ? stats.totalPnl / stats.count : 0), color: 'text-amber-400', icon: TrendingUp, bg: 'bg-amber-500/10' }
                    ].map((s, idx) => (
                        <div key={idx} className="glass p-3 rounded-2xl border border-[var(--glass-border)] flex items-center gap-3">
                            <div className={`p-2 ${s.bg} rounded-lg ${s.color.replace('text-', 'text-').split(' ')[0]}`}>
                                <s.icon size={16} />
                            </div>
                            <div>
                                <p className="text-[9px] font-black text-text-secondary uppercase tracking-widest leading-none mb-1">{s.label}</p>
                                <p className={`text-sm font-black tracking-tight ${s.color}`}>{s.val}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Main Content: Chart (Left) + Sidebar (Right) */}
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 flex-1 overflow-hidden">
                {/* Chart Area */}
                <div className="lg:col-span-3 glass-card p-6 rounded-3xl border border-[var(--glass-border)] flex flex-col min-h-0">
                    <div className="flex justify-between items-center mb-6">
                        <h3 className="text-xs font-black flex items-center gap-2 uppercase tracking-widest opacity-80">
                            <div className="w-1 h-4 bg-blue-500 rounded-full"></div>
                            Daily Movement
                        </h3>
                    </div>

                    <div className="flex-1 w-full min-h-0" style={{ minWidth: 0, minHeight: 0 }}>
                        <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                            <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                <defs>
                                    <linearGradient id="profitGradient" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="0%" stopColor="#10b981" stopOpacity={0.6} />
                                        <stop offset="100%" stopColor="#10b981" stopOpacity={0.05} />
                                    </linearGradient>
                                    <linearGradient id="lossGradient" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="0%" stopColor="#ef4444" stopOpacity={0.05} />
                                        <stop offset="100%" stopColor="#ef4444" stopOpacity={0.6} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.02)" />
                                <XAxis
                                    dataKey="name"
                                    stroke="#64748b"
                                    fontSize={10}
                                    tickLine={false}
                                    axisLine={false}
                                    tick={{ fill: 'var(--text-secondary)' }}
                                />
                                <YAxis
                                    stroke="#64748b"
                                    fontSize={10}
                                    tickLine={false}
                                    axisLine={false}
                                    tick={{ fill: 'var(--text-secondary)' }}
                                    tickFormatter={(val) => appConfig.currency === 'VND' ? `${(val * appConfig.vndRate / 1000).toFixed(0)}k` : `$${val}`}
                                />
                                <Tooltip
                                    cursor={{ fill: 'rgba(255,255,255,0.02)' }}
                                    content={({ active, payload }) => {
                                        if (active && payload && payload.length) {
                                            const data = payload[0].payload;
                                            return (
                                                <div className="glass p-3 rounded-xl border border-[var(--glass-border)] shadow-xl backdrop-blur-md">
                                                    <p className="text-[9px] font-black text-text-secondary uppercase mb-1">{data.fullDate}</p>
                                                    <p className={`text-md font-black ${data.pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                                                        {formatVal(data.pnl)}
                                                    </p>
                                                </div>
                                            );
                                        }
                                        return null;
                                    }}
                                />
                                <Bar dataKey="pnl" radius={[4, 4, 4, 4]}>
                                    {chartData.map((entry, index) => (
                                        <Cell
                                            key={`cell-${index}`}
                                            fill={entry.pnl >= 0 ? 'url(#profitGradient)' : 'url(#lossGradient)'}
                                        />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Compact History Sidebar */}
                <div className="glass-card p-5 rounded-3xl border border-[var(--glass-border)] flex flex-col min-h-0">
                    <h3 className="text-[10px] font-black mb-4 flex items-center gap-2 uppercase tracking-[0.2em] opacity-80">
                        <RefreshCw size={14} className="text-purple-400" />
                        Quick History
                    </h3>
                    <div className="flex-1 overflow-y-auto custom-scrollbar pr-1 space-y-2">
                        {historicalWeeks.map((item, idx) => (
                            <div
                                key={idx}
                                onClick={() => setCurrentDate(item.date)}
                                className={`p-3 rounded-xl border transition-all cursor-pointer group ${format(item.date, 'w-yyyy') === format(currentDate, 'w-yyyy')
                                    ? 'bg-blue-600/10 border-blue-500/40'
                                    : 'bg-[var(--bg-dark)]/20 border-[var(--glass-border)] hover:border-blue-500/20'
                                    }`}
                            >
                                <div className="flex justify-between items-center mb-1">
                                    <span className="text-[10px] font-black text-text-primary group-hover:text-blue-400">{item.label}</span>
                                    <span className={`text-[10px] font-black ${item.pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                                        {formatVal(item.pnl)}
                                    </span>
                                </div>
                                <div className="flex justify-between items-center text-[9px] text-text-secondary font-bold uppercase opacity-60">
                                    <span>{item.count} trades</span>
                                    <span>{item.winRate.toFixed(0)}% WR</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
