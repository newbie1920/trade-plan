import { motion } from 'framer-motion';
import { DollarSign, Activity, TrendingUp, ArrowUpRight, PieChart } from 'lucide-react';
import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    ReferenceLine
} from 'recharts';
import PnLCalendar from '../trading/PnLCalendar';

/**
 * FuturesAnalysis — Stitch Style
 */
export default function FuturesAnalysis({
    trades = [],
    stats = {},
    appConfig = {},
    currency = 'USDT',
    formatVal,
    calendarDate,
    onMonthChange,
    onTradeUpdate
}) {
    const chartData = [...trades]
        .sort((a, b) => new Date(a.date) - new Date(b.date))
        .reduce((acc, trade) => {
            const lastBalance = acc.length > 0 ? acc[acc.length - 1].balance : 0;
            const currentPnl = parseFloat(trade.pnl || 0);
            return [...acc, {
                date: new Date(trade.date).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }),
                pnl: currentPnl,
                balance: parseFloat((lastBalance + currentPnl).toFixed(2))
            }];
        }, [])
        .slice(-30);

    const statCards = [
        {
            label: appConfig.language === 'vi' ? 'Tổng PnL' : 'Total PnL',
            value: formatVal ? formatVal(stats.totalPnl) : stats.totalPnl?.toFixed(2),
            icon: DollarSign,
            color: stats.totalPnl >= 0 ? 'var(--success)' : 'var(--danger)',
            iconBg: stats.totalPnl >= 0 ? 'rgba(63,185,80,0.15)' : 'rgba(248,81,73,0.15)',
        },
        {
            label: appConfig.language === 'vi' ? 'Tỷ lệ thắng' : 'Win Rate',
            value: `${(stats.winRate || 0).toFixed(1)}%`,
            subtitle: `W: ${stats.wins || 0} / L: ${stats.losses || 0}`,
            icon: Activity,
            color: 'var(--secondary)',
            iconBg: 'rgba(139,92,246,0.15)',
            progress: stats.winRate || 0,
        },
        {
            label: appConfig.language === 'vi' ? 'Hệ số lợi nhuận' : 'Profit Factor',
            value: (stats.profitFactor || 0).toFixed(2),
            subtitle: appConfig.language === 'vi' ? 'Tổng Lãi / Tổng Lỗ' : 'Gross Profit / Gross Loss',
            icon: ArrowUpRight,
            color: 'var(--warning)',
            iconBg: 'rgba(210,153,34,0.15)',
        },
        {
            label: appConfig.language === 'vi' ? 'R:R trung bình' : 'Avg R:R',
            value: `1:${(stats.rrRatio || 0).toFixed(2)}`,
            icon: PieChart,
            color: 'var(--accent)',
            iconBg: 'rgba(6,182,212,0.15)',
        },
    ];

    return (
        <div className="space-y-6">
            {/* Stats Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {statCards.map((card, index) => {
                    const Icon = card.icon;
                    return (
                        <motion.div
                            key={card.label}
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.05, duration: 0.3 }}
                            className="glass-card p-5 rounded-2xl"
                        >
                            <div className="flex justify-between items-start mb-3">
                                <div className="p-2.5 rounded-xl" style={{ background: card.iconBg, color: card.color }}>
                                    <Icon size={20} />
                                </div>
                                {card.subtitle && (
                                    <span className="text-[11px] text-[var(--text-muted)]">{card.subtitle}</span>
                                )}
                            </div>
                            <p className="text-[var(--text-secondary)] text-xs font-medium">{card.label}</p>
                            <h3 className="text-2xl font-semibold mt-1" style={{ color: card.color }}>
                                {card.value}
                            </h3>
                            {card.progress !== undefined && (
                                <div className="w-full bg-[var(--bg-surface)] h-1 mt-3 rounded-full overflow-hidden">
                                    <div
                                        className="h-full rounded-full transition-all duration-500"
                                        style={{ width: `${card.progress}%`, background: 'var(--success)' }}
                                    />
                                </div>
                            )}
                        </motion.div>
                    );
                })}
            </div>

            {/* Calendar Section */}
            <PnLCalendar
                trades={trades}
                currentDate={calendarDate}
                onMonthChange={onMonthChange}
                currency={currency}
                rate={appConfig.vndRate}
                onTradeUpdate={onTradeUpdate}
                language={appConfig.language}
            />

            {/* Charts Area */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* Equity Chart */}
                <div className="lg:col-span-2 glass-card p-5 rounded-2xl flex flex-col">
                    <h3 className="text-sm font-medium text-[var(--text-primary)] mb-4 flex items-center gap-2">
                        <TrendingUp size={16} className="text-[var(--primary)]" />
                        {appConfig.language === 'vi' ? 'Biểu đồ Số dư' : 'Equity Curve'}
                    </h3>
                    <div className="flex-1 min-h-[300px] w-full" style={{ minHeight: 300 }}>
                        {chartData && chartData.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={chartData}>
                                    <defs>
                                        <linearGradient id="colorPnlFutures" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.3} />
                                            <stop offset="95%" stopColor="var(--primary)" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" stroke="var(--glass-border)" vertical={false} />
                                    <XAxis
                                        dataKey="date"
                                        stroke="var(--text-muted)"
                                        fontSize={11}
                                        tickLine={false}
                                        axisLine={false}
                                        tickMargin={10}
                                    />
                                    <YAxis
                                        stroke="var(--text-muted)"
                                        fontSize={11}
                                        tickLine={false}
                                        axisLine={false}
                                        tickFormatter={(val) => currency === 'VND' ? `${(val * appConfig.vndRate / 1000).toFixed(0)}k` : `$${val}`}
                                        tickMargin={10}
                                    />
                                    <Tooltip
                                        contentStyle={{
                                            backgroundColor: 'var(--bg-card)',
                                            borderColor: 'var(--glass-border)',
                                            color: 'var(--text-primary)',
                                            borderRadius: '12px',
                                            fontSize: '12px',
                                            boxShadow: 'var(--shadow-lg)'
                                        }}
                                        itemStyle={{ color: 'var(--text-primary)' }}
                                        formatter={(value) => [formatVal ? formatVal(value) : value, appConfig.language === 'vi' ? 'Số dư' : 'Balance']}
                                        labelStyle={{ color: 'var(--text-muted)', marginBottom: '4px' }}
                                    />
                                    <ReferenceLine y={0} stroke="var(--text-muted)" strokeDasharray="3 3" opacity={0.5} />
                                    <Area
                                        type="monotone"
                                        dataKey="balance"
                                        stroke="var(--primary)"
                                        strokeWidth={3}
                                        activeDot={{ r: 6, strokeWidth: 0, fill: 'var(--primary)' }}
                                        fillOpacity={1}
                                        fill="url(#colorPnlFutures)"
                                    />
                                </AreaChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="flex items-center justify-center h-full text-[var(--text-muted)] text-sm">
                                {appConfig.language === 'vi' ? 'Chưa có dữ liệu biểu đồ' : 'No chart data available'}
                            </div>
                        )}
                    </div>
                </div>

                {/* Recent Activity */}
                <div className="glass-card p-5 rounded-2xl">
                    <h3 className="text-sm font-medium text-[var(--text-primary)] mb-4">
                        {appConfig.language === 'vi' ? 'Hoạt động gần đây' : 'Recent Activity'}
                    </h3>
                    <div className="space-y-2">
                        {[...trades].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 7).map((trade, i) => (
                            <div key={i} className="flex justify-between items-center p-3 rounded-xl bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] transition-colors">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <span className="text-sm font-medium text-[var(--text-primary)]">{trade.symbol}</span>
                                        <span className={`stitch-chip ${trade.side === 'buy' ? 'success' : 'danger'}`} style={{ fontSize: '11px', padding: '2px 8px' }}>
                                            {trade.side === 'buy' ? 'L' : 'S'}
                                        </span>
                                    </div>
                                    <span className="text-xs text-[var(--text-muted)]">{new Date(trade.date).toLocaleDateString()}</span>
                                </div>
                                <span className={`text-sm font-medium tabular-nums ${parseFloat(trade.pnl) >= 0 ? 'text-[var(--success)]' : 'text-[var(--danger)]'}`}>
                                    {parseFloat(trade.pnl) > 0 ? '+' : ''}{formatVal ? formatVal(trade.pnl) : trade.pnl}
                                </span>
                            </div>
                        ))}
                        {trades.length === 0 && (
                            <p className="text-[var(--text-muted)] text-center py-6 text-sm">
                                {appConfig.language === 'vi' ? 'Chưa có hoạt động gần đây.' : 'No recent trades.'}
                            </p>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
