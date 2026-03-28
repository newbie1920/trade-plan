import { motion } from 'framer-motion';
import { DollarSign, TrendingUp, TrendingDown, Zap, Award, Activity } from 'lucide-react';

/**
 * StatsCards — Stitch Style
 * Clean stat cards with subtle color accents
 */
export default function StatsCards({ stats = {}, currency = 'USDT', formatVal, language = 'vi' }) {
    const isVi = language === 'vi';
    const cards = [
        {
            title: isVi ? 'Tổng PnL' : 'Total PnL',
            value: formatVal ? formatVal(stats.totalPnl) : stats.totalPnl?.toFixed(2),
            icon: DollarSign,
            color: stats.totalPnl >= 0 ? 'success' : 'danger',
            subtitle: `${stats.wins || 0}W / ${stats.losses || 0}L`,
        },
        {
            title: isVi ? 'Tỷ lệ thắng' : 'Win Rate',
            value: `${(stats.winRate || 0).toFixed(1)}%`,
            icon: Award,
            color: (stats.winRate || 0) >= 50 ? 'success' : 'warning',
            subtitle: `${stats.totalTrades || 0} ${isVi ? 'lệnh' : 'trades'}`,
        },
        {
            title: isVi ? 'Hệ số LN' : 'Profit Factor',
            value: (stats.profitFactor || 0).toFixed(2),
            icon: Zap,
            color: (stats.profitFactor || 0) >= 1.5 ? 'success' : (stats.profitFactor || 0) >= 1 ? 'warning' : 'danger',
            subtitle: isVi
                ? (stats.profitFactor >= 2 ? 'Xuất sắc' : stats.profitFactor >= 1.5 ? 'Tốt' : 'Cần cải thiện')
                : (stats.profitFactor >= 2 ? 'Excellent' : stats.profitFactor >= 1.5 ? 'Good' : 'Needs Work'),
        },
        {
            title: isVi ? 'Tỷ lệ R:R' : 'R:R Ratio',
            value: (stats.rrRatio || 0).toFixed(2),
            icon: Activity,
            color: (stats.rrRatio || 0) >= 2 ? 'success' : (stats.rrRatio || 0) >= 1 ? 'warning' : 'danger',
            subtitle: `${isVi ? 'Thắng TB' : 'Avg Win'}: ${formatVal ? formatVal(stats.avgWin) : (stats.avgWin || 0).toFixed(2)}`,
        }
    ];

    const colorMap = {
        success: {
            iconBg: 'bg-[var(--success)]/10',
            iconColor: 'text-[var(--success)]',
            valueColor: 'text-[var(--text-primary)]',
            trendColor: 'text-[var(--success)]'
        },
        danger: {
            iconBg: 'bg-[var(--danger)]/10',
            iconColor: 'text-[var(--danger)]',
            valueColor: 'text-[var(--text-primary)]',
            trendColor: 'text-[var(--danger)]'
        },
        warning: {
            iconBg: 'bg-[var(--warning)]/10',
            iconColor: 'text-[var(--warning)]',
            valueColor: 'text-[var(--text-primary)]',
            trendColor: 'text-[var(--warning)]'
        },
    };

    return (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {cards.map((card, index) => {
                const colors = colorMap[card.color] || colorMap.success;
                const Icon = card.icon;

                return (
                    <motion.div
                        key={card.title}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.05, duration: 0.3 }}
                        className="glass-card p-5 rounded-2xl group hover:translate-y-[-2px] transition-all duration-200 bg-[var(--bg-card)] border border-[var(--glass-border)]"
                    >
                        <div className="flex items-start justify-between">
                            <div className="flex-1">
                                <p className="text-[var(--text-secondary)] text-xs font-medium mb-2">{card.title}</p>
                                <p className={`text-2xl font-semibold ${colors.valueColor} tracking-tight`}>
                                    {card.value}
                                </p>
                                <p className="text-[var(--text-muted)] text-xs mt-2 flex items-center gap-1">
                                    <span className={colors.trendColor}>{card.subtitle}</span>
                                </p>
                            </div>
                            <div className={`p-2.5 rounded-xl ${colors.iconBg} ${colors.iconColor}`}>
                                <Icon size={20} />
                            </div>
                        </div>
                    </motion.div>
                );
            })}
        </div>
    );
}
