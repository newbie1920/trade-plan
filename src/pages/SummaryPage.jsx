import { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { store } from '../lib/store';
import { Calendar, TrendingUp, TrendingDown, DollarSign, BarChart3, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import { format, startOfWeek, endOfWeek, startOfMonth, endOfMonth, startOfYear, endOfYear, eachDayOfInterval, eachWeekOfInterval, eachMonthOfInterval, isSameDay, subWeeks, addWeeks, subMonths, addMonths, subYears, addYears, isSameWeek, isSameMonth } from 'date-fns';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, AreaChart, Area } from 'recharts';

export default function SummaryPage() {
    const [trades, setTrades] = useState([]);
    const [currentDate, setCurrentDate] = useState(new Date());
    const [appConfig, setAppConfig] = useState({ language: 'vi', vndRate: 25450, currency: 'USDT' });
    const [viewMode, setViewMode] = useState('week'); // 'week' | 'month' | 'year'

    const isVi = appConfig.language === 'vi';

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        const config = await store.get('appConfig', { language: 'vi', vndRate: 25450, currency: 'USDT', activeProvider: 'okx' });
        setAppConfig(config);

        const provider = config.activeProvider || 'okx';
        const key = `trades_${provider}`;
        const savedTrades = await store.get(key, []);
        setTrades(savedTrades || []);
    };

    // Calculate date ranges based on view mode
    const dateRange = useMemo(() => {
        if (viewMode === 'week') {
            return {
                start: startOfWeek(currentDate, { weekStartsOn: 1 }),
                end: endOfWeek(currentDate, { weekStartsOn: 1 })
            };
        } else if (viewMode === 'month') {
            return {
                start: startOfMonth(currentDate),
                end: endOfMonth(currentDate)
            };
        } else {
            return {
                start: startOfYear(currentDate),
                end: endOfYear(currentDate)
            };
        }
    }, [currentDate, viewMode]);

    // Filter trades for current period
    const periodTrades = useMemo(() => {
        return trades.filter(t => {
            const date = new Date(t.date);
            return date >= dateRange.start && date <= dateRange.end;
        });
    }, [trades, dateRange]);

    // Calculate stats
    const stats = useMemo(() => {
        const pnl = periodTrades.reduce((acc, t) => acc + (parseFloat(t.pnl) || 0), 0);
        const wins = periodTrades.filter(t => (parseFloat(t.pnl) || 0) > 0).length;
        return {
            totalPnl: pnl,
            winRate: periodTrades.length > 0 ? (wins / periodTrades.length) * 100 : 0,
            count: periodTrades.length,
            avgPnl: periodTrades.length > 0 ? pnl / periodTrades.length : 0
        };
    }, [periodTrades]);

    // Chart data based on view mode
    const chartData = useMemo(() => {
        if (viewMode === 'week') {
            const days = eachDayOfInterval({ start: dateRange.start, end: dateRange.end });
            return days.map(day => {
                const dayTrades = trades.filter(t => isSameDay(new Date(t.date), day));
                const pnl = dayTrades.reduce((acc, t) => acc + (parseFloat(t.pnl) || 0), 0);
                return {
                    name: format(day, 'EEE'),
                    fullDate: format(day, 'dd/MM'),
                    pnl: parseFloat(pnl.toFixed(2)),
                    count: dayTrades.length
                };
            });
        } else if (viewMode === 'month') {
            const weeks = eachWeekOfInterval({ start: dateRange.start, end: dateRange.end }, { weekStartsOn: 1 });
            return weeks.map((weekStart, idx) => {
                const weekEnd = endOfWeek(weekStart, { weekStartsOn: 1 });
                const weekTrades = trades.filter(t => {
                    const d = new Date(t.date);
                    return d >= weekStart && d <= weekEnd;
                });
                const pnl = weekTrades.reduce((acc, t) => acc + (parseFloat(t.pnl) || 0), 0);
                return {
                    name: `W${idx + 1}`,
                    fullDate: `${format(weekStart, 'dd/MM')} - ${format(weekEnd, 'dd/MM')}`,
                    pnl: parseFloat(pnl.toFixed(2)),
                    count: weekTrades.length
                };
            });
        } else {
            const months = eachMonthOfInterval({ start: dateRange.start, end: dateRange.end });
            return months.map(month => {
                const monthStart = startOfMonth(month);
                const monthEnd = endOfMonth(month);
                const monthTrades = trades.filter(t => {
                    const d = new Date(t.date);
                    return d >= monthStart && d <= monthEnd;
                });
                const pnl = monthTrades.reduce((acc, t) => acc + (parseFloat(t.pnl) || 0), 0);
                return {
                    name: format(month, 'MMM'),
                    fullDate: format(month, 'MMMM yyyy'),
                    pnl: parseFloat(pnl.toFixed(2)),
                    count: monthTrades.length
                };
            });
        }
    }, [trades, dateRange, viewMode]);

    // Navigation handlers
    const goBack = () => {
        if (viewMode === 'week') setCurrentDate(subWeeks(currentDate, 1));
        else if (viewMode === 'month') setCurrentDate(subMonths(currentDate, 1));
        else setCurrentDate(subYears(currentDate, 1));
    };

    const goForward = () => {
        if (viewMode === 'week') setCurrentDate(addWeeks(currentDate, 1));
        else if (viewMode === 'month') setCurrentDate(addMonths(currentDate, 1));
        else setCurrentDate(addYears(currentDate, 1));
    };

    const goToNow = () => setCurrentDate(new Date());

    const formatVal = (val) => {
        if (appConfig.currency === 'VND') {
            return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val * appConfig.vndRate);
        }
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);
    };

    const getDateLabel = () => {
        if (viewMode === 'week') {
            return `${format(dateRange.start, 'dd MMM')} — ${format(dateRange.end, 'dd MMM')}`;
        } else if (viewMode === 'month') {
            return format(currentDate, 'MMMM yyyy');
        } else {
            return format(currentDate, 'yyyy');
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="max-w-[1600px] mx-auto space-y-4 pb-4"
        >
            {/* Top Bar: View Toggle + Navigation + Stats */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                {/* Header & Nav */}
                <div className="lg:col-span-5 glass p-4 rounded-2xl border border-[var(--glass-border)] flex items-center justify-between gap-4">
                    {/* View Mode Toggle */}
                    <div className="flex bg-[var(--bg-card)]/50 p-1 rounded-xl border border-[var(--glass-border)]">
                        {[
                            { id: 'week', label: isVi ? 'Tuần' : 'Week' },
                            { id: 'month', label: isVi ? 'Tháng' : 'Month' },
                            { id: 'year', label: isVi ? 'Năm' : 'Year' }
                        ].map(v => (
                            <button
                                key={v.id}
                                onClick={() => setViewMode(v.id)}
                                className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${viewMode === v.id
                                    ? 'bg-blue-600 text-white shadow-md'
                                    : 'text-text-secondary hover:text-text-primary'
                                    }`}
                            >
                                {v.label}
                            </button>
                        ))}
                    </div>

                    {/* Date Navigation */}
                    <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-blue-400 min-w-[140px] text-center">
                            {getDateLabel()}
                        </span>
                        <div className="flex bg-[var(--bg-card)]/50 p-1 rounded-xl border border-[var(--glass-border)]">
                            <button onClick={goBack} className="p-1.5 hover:bg-blue-500/10 rounded-lg transition-all text-text-secondary">
                                <ChevronLeft size={18} />
                            </button>
                            <button onClick={goToNow} className="px-3 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-[10px] font-black uppercase transition-all shadow-md">
                                {isVi ? 'Nay' : 'Now'}
                            </button>
                            <button onClick={goForward} className="p-1.5 hover:bg-blue-500/10 rounded-lg transition-all text-text-secondary">
                                <ChevronRight size={18} />
                            </button>
                        </div>
                    </div>
                </div>

                {/* Quick Stats */}
                <div className="lg:col-span-7 grid grid-cols-4 gap-3">
                    {[
                        { label: isVi ? 'Lợi nhuận Ròng' : 'Net PnL', val: formatVal(stats.totalPnl), color: stats.totalPnl >= 0 ? 'text-emerald-400' : 'text-red-400', icon: TrendingUp, bg: 'bg-emerald-500/10' },
                        { label: isVi ? 'Giao dịch' : 'Trades', val: `${stats.count}`, color: 'text-blue-400', icon: DollarSign, bg: 'bg-blue-500/10' },
                        { label: isVi ? 'Tỷ lệ Thắng' : 'Win Rate', val: `${stats.winRate.toFixed(1)}%`, color: 'text-purple-400', icon: BarChart3, bg: 'bg-purple-500/10' },
                        { label: isVi ? 'TB/Lệnh' : 'Avg/Trade', val: formatVal(stats.avgPnl), color: 'text-amber-400', icon: TrendingUp, bg: 'bg-amber-500/10' }
                    ].map((s, idx) => (
                        <div key={idx} className="glass p-3 rounded-2xl border border-[var(--glass-border)] flex items-center gap-3">
                            <div className={`p-2 ${s.bg} rounded-lg ${s.color.split(' ')[0]}`}>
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

            {/* Chart Area */}
            <div className="glass-card p-6 rounded-3xl border border-[var(--glass-border)]" style={{ height: 'calc(100vh - 260px)', minHeight: '400px' }}>
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-xs font-black flex items-center gap-2 uppercase tracking-widest opacity-80">
                        <div className="w-1 h-4 bg-blue-500 rounded-full"></div>
                        {isVi
                            ? (viewMode === 'week' ? 'Hiệu suất Hàng ngày' : viewMode === 'month' ? 'Hiệu suất Hàng tuần' : 'Hiệu suất Hàng tháng')
                            : (viewMode === 'week' ? 'Daily' : viewMode === 'month' ? 'Weekly' : 'Monthly')} Performance
                    </h3>
                    <div className="text-xs text-text-secondary">
                        {chartData.filter(d => d.pnl > 0).length} {isVi ? 'xanh' : 'green'} / {chartData.filter(d => d.pnl < 0).length} {isVi ? 'đỏ' : 'red'}
                    </div>
                </div>

                <div className="w-full h-[calc(100%-40px)]" style={{ minWidth: 0, minHeight: 0 }}>
                    <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                        <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                            <defs>
                                <linearGradient id="profitGradient" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stopColor="#10b981" stopOpacity={0.8} />
                                    <stop offset="100%" stopColor="#10b981" stopOpacity={0.2} />
                                </linearGradient>
                                <linearGradient id="lossGradient" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stopColor="#ef4444" stopOpacity={0.2} />
                                    <stop offset="100%" stopColor="#ef4444" stopOpacity={0.8} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.02)" />
                            <XAxis
                                dataKey="name"
                                stroke="#64748b"
                                fontSize={11}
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
                                tickFormatter={(val) => appConfig.currency === 'VND' ? `${(val * appConfig.vndRate / 1000000).toFixed(1)}M` : `$${val}`}
                            />
                            <Tooltip
                                cursor={{ fill: 'rgba(255,255,255,0.02)' }}
                                content={({ active, payload }) => {
                                    if (active && payload && payload.length) {
                                        const data = payload[0].payload;
                                        return (
                                            <div className="glass p-3 rounded-xl border border-[var(--glass-border)] shadow-xl backdrop-blur-md">
                                                <p className="text-[9px] font-black text-text-secondary uppercase mb-1">{data.fullDate}</p>
                                                <p className={`text-lg font-black ${data.pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                                                    {formatVal(data.pnl)}
                                                </p>
                                                <p className="text-[10px] text-text-secondary">{data.count} trades</p>
                                            </div>
                                        );
                                    }
                                    return null;
                                }}
                            />
                            <Bar dataKey="pnl" radius={[6, 6, 6, 6]}>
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
        </motion.div>
    );
}
