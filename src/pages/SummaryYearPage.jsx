import { useState, useEffect, useMemo } from 'react';
import { store } from '../lib/store';
import { CalendarRange, TrendingUp, TrendingDown, BarChart3, ChevronLeft, ChevronRight } from 'lucide-react';
import { format, startOfYear, endOfYear, eachMonthOfInterval, isSameMonth, subYears, addYears } from 'date-fns';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

export default function SummaryYearPage() {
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
        const start = startOfYear(currentDate);
        const end = endOfYear(currentDate);

        const yearTrades = allTrades.filter(t => {
            const date = new Date(t.date);
            return date >= start && date <= end;
        });

        const pnl = yearTrades.reduce((acc, t) => acc + (parseFloat(t.pnl) || 0), 0);
        const wins = yearTrades.filter(t => (parseFloat(t.pnl) || 0) > 0).length;

        setStats({
            totalPnl: pnl,
            winRate: yearTrades.length > 0 ? (wins / yearTrades.length) * 100 : 0,
            count: yearTrades.length
        });
    };

    const yearStart = startOfYear(currentDate);
    const yearEnd = endOfYear(currentDate);
    const months = eachMonthOfInterval({ start: yearStart, end: yearEnd });

    const chartData = months.map(month => {
        const monthTrades = trades.filter(t => isSameMonth(new Date(t.date), month));
        const pnl = monthTrades.reduce((acc, t) => acc + (parseFloat(t.pnl) || 0), 0);
        return {
            name: format(month, 'MMM'),
            pnl: parseFloat(pnl.toFixed(2))
        };
    });

    const formatVal = (val) => {
        if (appConfig.currency === 'VND') {
            return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val * appConfig.vndRate);
        }
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);
    };

    // Calculate historical years for the table
    const historicalYears = useMemo(() => {
        const result = [];
        for (let i = 0; i < 5; i++) {
            const d = subYears(new Date(), i);
            const start = startOfYear(d);
            const end = endOfYear(d);

            const yearTrades = trades.filter(t => {
                const date = new Date(t.date);
                return date >= start && date <= end;
            });
            const pnl = yearTrades.reduce((acc, t) => acc + (parseFloat(t.pnl) || 0), 0);
            const winCount = yearTrades.filter(t => (parseFloat(t.pnl) || 0) > 0).length;
            const winRate = yearTrades.length > 0 ? (winCount / yearTrades.length) * 100 : 0;

            result.push({
                date: d,
                label: format(d, 'yyyy'),
                pnl,
                count: yearTrades.length,
                winRate
            });
        }
        return result;
    }, [trades]);

    return (
        <div className="max-w-[1600px] mx-auto space-y-4 pb-4 h-[calc(100vh-100px)] flex flex-col overflow-hidden">
            {/* Top Bar: Header & Stats */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 shrink-0">
                {/* Header & Nav */}
                <div className="lg:col-span-5 glass p-4 rounded-2xl border border-[var(--glass-border)] flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <div className="p-2.5 bg-indigo-500/20 rounded-2xl text-indigo-400 border border-indigo-500/20">
                            <CalendarRange size={24} />
                        </div>
                        <div>
                            <h1 className="text-lg font-black tracking-tight text-white leading-tight">
                                {appConfig.language === 'vi' ? 'Báo Cáo Năm' : 'Yearly Analysis'}
                            </h1>
                            <div className="flex items-center gap-2">
                                <span className="text-[10px] text-indigo-400 font-black uppercase tracking-widest">
                                    Fiscal {format(currentDate, 'yyyy')}
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 bg-black/20 p-1 rounded-xl border border-[var(--glass-border)]">
                        <button onClick={() => setCurrentDate(subYears(currentDate, 1))} className="p-1.5 hover:bg-white/5 rounded-lg transition-all text-text-secondary">
                            <ChevronLeft size={20} />
                        </button>
                        <button onClick={() => setCurrentDate(new Date())} className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[10px] font-black uppercase transition-all shadow-md">
                            {appConfig.language === 'vi' ? 'Nay' : 'Now'}
                        </button>
                        <button onClick={() => setCurrentDate(addYears(currentDate, 1))} className="p-1.5 hover:bg-white/5 rounded-lg transition-all text-text-secondary">
                            <ChevronRight size={20} />
                        </button>
                    </div>
                </div>

                {/* Compact Year Stats */}
                <div className="lg:col-span-7 grid grid-cols-3 gap-3">
                    {[
                        { label: 'Cumulative Profits', val: formatVal(stats.totalPnl), color: stats.totalPnl >= 0 ? 'text-emerald-400' : 'text-red-400' },
                        { label: 'Trading Volume', val: `${stats.count}`, color: 'text-blue-400' },
                        { label: 'Performance Edge', val: `${stats.winRate.toFixed(1)}%`, color: 'text-purple-400' }
                    ].map((s, idx) => (
                        <div key={idx} className="glass p-3 rounded-2xl border border-[var(--glass-border)] flex flex-col justify-center">
                            <p className="text-[8px] font-black text-text-secondary uppercase tracking-[0.2em] mb-1">{s.label}</p>
                            <h3 className={`text-md font-black tracking-tight ${s.color}`}>{s.val}</h3>
                        </div>
                    ))}
                </div>
            </div>

            {/* Bottom Section: Chart + Table */}
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 flex-1 overflow-hidden">
                {/* Year Chart */}
                <div className="lg:col-span-3 glass-card p-6 rounded-3xl border border-[var(--glass-border)] flex flex-col min-h-0">
                    <h3 className="text-[10px] font-black italic tracking-tighter flex items-center gap-2 mb-6 uppercase opacity-80">
                        <div className="w-1 h-3 bg-indigo-500 rounded-full"></div>
                        REVENUE STREAM
                    </h3>

                    <div className="flex-1 w-full min-h-0" style={{ minWidth: 0, minHeight: 0 }}>
                        <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                            <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                <defs>
                                    <linearGradient id="yearProfit" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="0%" stopColor="#6366f1" stopOpacity={0.6} />
                                        <stop offset="100%" stopColor="#4f46e5" stopOpacity={0.05} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.01)" />
                                <XAxis
                                    dataKey="name"
                                    stroke="#64748b"
                                    fontSize={9}
                                    fontWeight="900"
                                    tickLine={false}
                                    axisLine={false}
                                    tick={{ fill: 'var(--text-secondary)' }}
                                />
                                <YAxis
                                    stroke="#64748b"
                                    fontSize={9}
                                    fontWeight="900"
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
                                                <div className="glass p-3 rounded-xl border border-[var(--glass-border)] shadow-xl backdrop-blur-3xl border-indigo-500/20">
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
                                            fill={entry.pnl >= 0 ? 'url(#yearProfit)' : '#ef4444'}
                                            className="opacity-80"
                                        />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Compact History Table */}
                <div className="lg:col-span-2 glass-card p-6 rounded-3xl border border-[var(--glass-border)] flex flex-col min-h-0">
                    <h3 className="text-[10px] font-black uppercase tracking-widest italic flex items-center gap-2 mb-4 opacity-80">
                        <BarChart3 size={14} className="text-indigo-400" />
                        LONG TERM
                    </h3>
                    <div className="flex-1 overflow-y-auto custom-scrollbar">
                        <table className="w-full">
                            <thead>
                                <tr className="border-b border-[var(--glass-border)] text-left">
                                    <th className="pb-3 text-[8px] text-text-secondary font-black uppercase tracking-widest">Timeline</th>
                                    <th className="pb-3 text-[8px] text-text-secondary font-black uppercase tracking-widest text-right">Yield</th>
                                    <th className="pb-3 text-[8px] text-text-secondary font-black uppercase tracking-widest text-center">Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {historicalYears.map((item, idx) => (
                                    <tr key={idx} className="border-b border-[var(--glass-border)] hover:bg-white/5 transition-all group">
                                        <td className="py-4 font-black text-sm text-text-primary italic">Y-{item.label}</td>
                                        <td className={`py-4 text-right text-xs font-black ${item.pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                                            {formatVal(item.pnl)}
                                        </td>
                                        <td className="py-4 text-center">
                                            <button
                                                onClick={() => setCurrentDate(item.date)}
                                                className="px-3 py-1 bg-white/5 hover:bg-indigo-600 text-white rounded-lg text-[9px] font-black uppercase transition-all border border-white/5"
                                            >
                                                View
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
}
