import { useState, useEffect, useMemo } from 'react';
import { store } from '../lib/store';
import { CalendarDays, TrendingUp, TrendingDown, BarChart3, ChevronLeft, ChevronRight } from 'lucide-react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, subMonths, addMonths } from 'date-fns';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

import { LunarCalendar } from '@dqcai/vn-lunar';

export default function SummaryMonthPage() {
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
        const start = startOfMonth(currentDate);
        const end = endOfMonth(currentDate);

        const monthTrades = allTrades.filter(t => {
            const date = new Date(t.date);
            return date >= start && date <= end;
        });

        const pnl = monthTrades.reduce((acc, t) => acc + (parseFloat(t.pnl) || 0), 0);
        const wins = monthTrades.filter(t => (parseFloat(t.pnl) || 0) > 0).length;

        setStats({
            totalPnl: pnl,
            winRate: monthTrades.length > 0 ? (wins / monthTrades.length) * 100 : 0,
            count: monthTrades.length
        });
    };

    const monthStart = startOfMonth(currentDate);
    const monthEnd = endOfMonth(currentDate);
    const days = eachDayOfInterval({ start: monthStart, end: monthEnd });

    const chartData = days.map(day => {
        const dayTrades = trades.filter(t => isSameDay(new Date(t.date), day));
        const pnl = dayTrades.reduce((acc, t) => acc + (parseFloat(t.pnl) || 0), 0);
        const lunar = LunarCalendar.fromSolar(day.getDate(), day.getMonth() + 1, day.getFullYear());

        return {
            name: format(day, 'dd'),
            lunar: `${lunar.lunarDate.day}/${lunar.lunarDate.month}`,
            pnl: parseFloat(pnl.toFixed(2))
        };
    });

    const formatVal = (val) => {
        if (appConfig.currency === 'VND') {
            return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val * appConfig.vndRate);
        }
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);
    };

    // Calculate historical months for the table
    const historicalMonths = useMemo(() => {
        const result = [];
        for (let i = 0; i < 12; i++) {
            const m = subMonths(new Date(), i);
            const start = startOfMonth(m);
            const end = endOfMonth(m);
            const monthTrades = trades.filter(t => {
                const date = new Date(t.date);
                return date >= start && date <= end;
            });
            const pnl = monthTrades.reduce((acc, t) => acc + (parseFloat(t.pnl) || 0), 0);
            const winCount = monthTrades.filter(t => (parseFloat(t.pnl) || 0) > 0).length;
            const winRate = monthTrades.length > 0 ? (winCount / monthTrades.length) * 100 : 0;

            result.push({
                date: m,
                label: format(m, 'MM/yyyy'),
                pnl,
                count: monthTrades.length,
                winRate
            });
        }
        return result;
    }, [trades]);

    return (
        <div className="max-w-[1600px] mx-auto space-y-4 pb-4 h-[calc(100vh-100px)] flex flex-col overflow-hidden">
            {/* Top Row: Header & Navigation & Monthly Stats */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 shrink-0">
                {/* Header & Nav */}
                <div className="lg:col-span-5 glass p-4 rounded-2xl border border-[var(--glass-border)] flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-purple-500/20 rounded-xl text-purple-400 border border-purple-500/20">
                            <CalendarDays size={20} />
                        </div>
                        <div>
                            <h1 className="text-lg font-black tracking-tight text-text-primary leading-tight">
                                {appConfig.language === 'vi' ? 'Hiệu Suất Tháng' : 'Monthly Performance'}
                            </h1>
                            <p className="text-purple-400 font-mono text-[10px] font-bold uppercase tracking-wider">
                                {format(currentDate, 'MMMM yyyy')}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 bg-[var(--bg-card)]/50 p-1 rounded-xl border border-[var(--glass-border)]">
                        <button onClick={() => setCurrentDate(subMonths(currentDate, 1))} className="p-1.5 hover:bg-purple-500/10 rounded-lg transition-all text-text-secondary">
                            <ChevronLeft size={18} />
                        </button>
                        <button onClick={() => setCurrentDate(new Date())} className="px-3 py-1 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-[10px] font-black uppercase transition-all shadow-md">
                            {appConfig.language === 'vi' ? 'Nay' : 'Now'}
                        </button>
                        <button onClick={() => setCurrentDate(addMonths(currentDate, 1))} className="p-1.5 hover:bg-purple-500/10 rounded-lg transition-all text-text-secondary">
                            <ChevronRight size={18} />
                        </button>
                    </div>
                </div>

                {/* Compact Monthly Stats */}
                <div className="lg:col-span-7 grid grid-cols-3 gap-3">
                    {[
                        { label: 'Total PnL', val: formatVal(stats.totalPnl), color: stats.totalPnl >= 0 ? 'text-emerald-400' : 'text-red-400', icon: TrendingUp, bg: 'bg-emerald-500/10' },
                        { label: 'Total Trades', val: `${stats.count}`, color: 'text-blue-400', icon: BarChart3, bg: 'bg-blue-500/10' },
                        { label: 'Accuracy', val: `${stats.winRate.toFixed(1)}%`, color: 'text-purple-400', icon: TrendingUp, bg: 'bg-purple-500/10' }
                    ].map((s, idx) => (
                        <div key={idx} className="glass p-3 rounded-2xl border border-[var(--glass-border)] flex items-center gap-3">
                            <div className={`p-2 ${s.bg} rounded-lg ${s.color.split(' ')[0]}`}>
                                <s.icon size={16} />
                            </div>
                            <div>
                                <p className="text-[9px] font-black text-text-secondary uppercase tracking-[0.2em] leading-none mb-1">{s.label}</p>
                                <p className={`text-sm font-black tracking-tight ${s.color}`}>{s.val}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Bottom Section: Chart + History Sidebar */}
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 flex-1 overflow-hidden">
                {/* Main Monthly Chart */}
                <div className="lg:col-span-3 glass-card p-6 rounded-3xl border border-[var(--glass-border)] flex flex-col min-h-0">
                    <div className="flex justify-between items-center mb-6">
                        <h3 className="text-xs font-black flex items-center gap-2 italic tracking-tighter opacity-80 uppercase">
                            <div className="w-1 h-4 bg-purple-500 rounded-full"></div>
                            DAILY BREAKDOWN
                        </h3>
                    </div>

                    <div className="flex-1 w-full min-h-0" style={{ minWidth: 0, minHeight: 0 }}>
                        <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                            <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                <defs>
                                    <linearGradient id="profitGradMonth" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="0%" stopColor="#10b981" stopOpacity={0.6} />
                                        <stop offset="100%" stopColor="#10b981" stopOpacity={0.05} />
                                    </linearGradient>
                                    <linearGradient id="lossGradMonth" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="0%" stopColor="#ef4444" stopOpacity={0.05} />
                                        <stop offset="100%" stopColor="#ef4444" stopOpacity={0.6} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.02)" />
                                <XAxis
                                    dataKey="name"
                                    stroke="#64748b"
                                    fontSize={9}
                                    fontWeight="bold"
                                    tickLine={false}
                                    axisLine={false}
                                    tick={{ fill: 'var(--text-secondary)' }}
                                />
                                <YAxis
                                    stroke="#64748b"
                                    fontSize={9}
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
                                                <div className="glass p-3 rounded-xl border border-[var(--glass-border)] shadow-xl backdrop-blur-xl">
                                                    <p className="text-[9px] font-black text-text-secondary uppercase tracking-widest mb-1">
                                                        Ngày {data.name} (Âm: {data.lunar})
                                                    </p>
                                                    <p className={`text-sm font-black ${data.pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                                                        {formatVal(data.pnl)}
                                                    </p>
                                                </div>
                                            );
                                        }
                                        return null;
                                    }}
                                />
                                <Bar dataKey="pnl" radius={[3, 3, 3, 3]}>
                                    {chartData.map((entry, index) => (
                                        <Cell
                                            key={`cell-${index}`}
                                            fill={entry.pnl >= 0 ? 'url(#profitGradMonth)' : 'url(#lossGradMonth)'}
                                        />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* History Sidebar */}
                <div className="glass-card p-5 rounded-3xl border border-[var(--glass-border)] flex flex-col min-h-0">
                    <h3 className="text-[10px] font-black mb-4 flex items-center gap-2 uppercase tracking-[0.2em] opacity-80">
                        <CalendarDays size={14} className="text-blue-400" />
                        HISTORY
                    </h3>
                    <div className="flex-1 overflow-y-auto custom-scrollbar pr-1 space-y-2">
                        {historicalMonths.map((item, idx) => (
                            <div
                                key={idx}
                                onClick={() => setCurrentDate(item.date)}
                                className={`p-4 rounded-xl border transition-all cursor-pointer group flex flex-col ${format(item.date, 'MM/yyyy') === format(currentDate, 'MM/yyyy')
                                    ? 'bg-purple-600/10 border-purple-500/40 shadow-inner'
                                    : 'bg-[var(--bg-dark)]/20 border-[var(--glass-border)] hover:border-purple-500/20'
                                    }`}
                            >
                                <span className="text-[10px] font-black text-text-primary group-hover:text-purple-400 transition-colors uppercase italic mb-2">
                                    Tháng {item.label}
                                </span>
                                <div className="flex justify-between items-end">
                                    <div>
                                        <p className={`text-[11px] font-black ${item.pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                                            {item.pnl >= 0 ? '+' : ''}{formatVal(item.pnl)}
                                        </p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-[9px] font-black text-purple-400">{item.winRate.toFixed(0)}% WR</p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
