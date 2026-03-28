import { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
    TrendingUp,
    TrendingDown,
    Calendar,
    Clock,
    Target,
    AlertTriangle,
    Lightbulb,
    Flame,
    Award,
    BarChart3
} from 'lucide-react';
import { getEmotionById } from '../fun/EmotionPicker';

const DAYS_VI = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const DAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function TradeInsights({ trades, language = 'vi' }) {
    const isVi = language === 'vi';

    const insights = useMemo(() => {
        if (!trades || trades.length < 5) {
            return null; // Need at least 5 trades for insights
        }

        const futuresTrades = trades.filter(t => t.type === 'FUTURES' || t.type === 'SWAP');
        if (futuresTrades.length < 5) return null;

        // Day of week analysis
        const dayStats = [0, 1, 2, 3, 4, 5, 6].map(day => {
            const dayTrades = futuresTrades.filter(t => new Date(t.date).getDay() === day);
            const wins = dayTrades.filter(t => parseFloat(t.pnl) > 0).length;
            const totalPnl = dayTrades.reduce((sum, t) => sum + parseFloat(t.pnl || 0), 0);
            return {
                day,
                dayName: isVi ? DAYS_VI[day] : DAYS_EN[day],
                trades: dayTrades.length,
                wins,
                winRate: dayTrades.length > 0 ? (wins / dayTrades.length * 100) : 0,
                totalPnl
            };
        }).filter(d => d.trades > 0);

        const bestDay = dayStats.reduce((best, curr) =>
            curr.winRate > best.winRate ? curr : best, dayStats[0]);
        const worstDay = dayStats.reduce((worst, curr) =>
            curr.winRate < worst.winRate ? curr : worst, dayStats[0]);

        // Symbol analysis
        const symbolStats = {};
        futuresTrades.forEach(t => {
            const sym = t.symbol?.split('/')[0] || t.symbol;
            if (!symbolStats[sym]) {
                symbolStats[sym] = { symbol: sym, trades: 0, wins: 0, totalPnl: 0 };
            }
            symbolStats[sym].trades++;
            symbolStats[sym].totalPnl += parseFloat(t.pnl || 0);
            if (parseFloat(t.pnl) > 0) symbolStats[sym].wins++;
        });

        const symbolList = Object.values(symbolStats)
            .map(s => ({ ...s, winRate: s.trades > 0 ? (s.wins / s.trades * 100) : 0 }))
            .sort((a, b) => b.totalPnl - a.totalPnl);

        const topSymbol = symbolList[0];
        const worstSymbol = symbolList[symbolList.length - 1];

        // Streak analysis
        let currentStreak = 0;
        let maxWinStreak = 0;
        let maxLoseStreak = 0;
        let tempStreak = 0;
        let lastWin = null;

        const sortedTrades = [...futuresTrades].sort((a, b) =>
            new Date(a.date).getTime() - new Date(b.date).getTime());

        sortedTrades.forEach(t => {
            const isWin = parseFloat(t.pnl) > 0;
            if (lastWin === null) {
                tempStreak = 1;
            } else if (isWin === lastWin) {
                tempStreak++;
            } else {
                if (lastWin) maxWinStreak = Math.max(maxWinStreak, tempStreak);
                else maxLoseStreak = Math.max(maxLoseStreak, tempStreak);
                tempStreak = 1;
            }
            lastWin = isWin;
        });
        if (lastWin) maxWinStreak = Math.max(maxWinStreak, tempStreak);
        else maxLoseStreak = Math.max(maxLoseStreak, tempStreak);

        // Recent performance (last 7 days)
        const oneWeekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
        const recentTrades = futuresTrades.filter(t => new Date(t.date).getTime() > oneWeekAgo);
        const recentPnl = recentTrades.reduce((sum, t) => sum + parseFloat(t.pnl || 0), 0);
        const recentWinRate = recentTrades.length > 0
            ? (recentTrades.filter(t => parseFloat(t.pnl) > 0).length / recentTrades.length * 100)
            : 0;

        // Emotion analysis
        const emotionStats = {};
        futuresTrades.filter(t => t.emotion).forEach(t => {
            if (!emotionStats[t.emotion]) {
                emotionStats[t.emotion] = { wins: 0, losses: 0, totalPnl: 0 };
            }
            const pnl = parseFloat(t.pnl || 0);
            emotionStats[t.emotion].totalPnl += pnl;
            if (pnl > 0) emotionStats[t.emotion].wins++;
            else emotionStats[t.emotion].losses++;
        });

        // Generate tips
        const tips = [];

        if (worstDay && worstDay.winRate < 40 && worstDay.trades >= 3) {
            tips.push({
                type: 'warning',
                icon: AlertTriangle,
                text: isVi
                    ? `Ngày ${worstDay.dayName} có win rate thấp (${worstDay.winRate.toFixed(0)}%). Cân nhắc nghỉ!`
                    : `${worstDay.dayName} has low win rate (${worstDay.winRate.toFixed(0)}%). Consider resting!`
            });
        }

        if (bestDay && bestDay.winRate > 60 && bestDay.trades >= 3) {
            tips.push({
                type: 'success',
                icon: Lightbulb,
                text: isVi
                    ? `Ngày ${bestDay.dayName} trade tốt nhất (${bestDay.winRate.toFixed(0)}% WR). Tập trung hơn!`
                    : `${bestDay.dayName} is your best day (${bestDay.winRate.toFixed(0)}% WR). Focus more!`
            });
        }

        if (topSymbol && topSymbol.totalPnl > 0 && topSymbol.trades >= 3) {
            tips.push({
                type: 'info',
                icon: Target,
                text: isVi
                    ? `${topSymbol.symbol} là coin bạn trade tốt nhất (+$${topSymbol.totalPnl.toFixed(0)})`
                    : `${topSymbol.symbol} is your best coin (+$${topSymbol.totalPnl.toFixed(0)})`
            });
        }

        if (emotionStats.fomo && emotionStats.fomo.losses > emotionStats.fomo.wins) {
            tips.push({
                type: 'danger',
                icon: Flame,
                text: isVi
                    ? 'Khi FOMO bạn thường thua. Kiểm soát cảm xúc!'
                    : 'You often lose when FOMO. Control emotions!'
            });
        }

        return {
            dayStats,
            bestDay,
            worstDay,
            topSymbol,
            worstSymbol,
            symbolList: symbolList.slice(0, 5),
            maxWinStreak,
            maxLoseStreak,
            recentPnl,
            recentWinRate,
            recentTrades: recentTrades.length,
            emotionStats,
            tips
        };
    }, [trades, isVi]);

    if (!insights) {
        return (
            <div className="glass-card p-6 rounded-2xl border border-[var(--glass-border)]">
                <div className="flex items-center gap-3 mb-4">
                    <BarChart3 className="text-blue-400" size={24} />
                    <h3 className="text-lg font-bold text-text-primary">
                        {isVi ? 'Phân tích thông minh' : 'Smart Insights'}
                    </h3>
                </div>
                <p className="text-text-secondary text-sm">
                    {isVi
                        ? 'Cần ít nhất 5 lệnh Futures để hiển thị phân tích.'
                        : 'Need at least 5 Futures trades for insights.'}
                </p>
            </div>
        );
    }

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card p-6 rounded-2xl border border-[var(--glass-border)]"
        >
            <div className="flex items-center gap-3 mb-6">
                <div className="p-2 rounded-xl bg-gradient-to-br from-purple-500/20 to-blue-500/20">
                    <BarChart3 className="text-purple-400" size={24} />
                </div>
                <div>
                    <h3 className="text-lg font-bold text-text-primary">
                        {isVi ? 'Phân tích thông minh' : 'Smart Insights'}
                    </h3>
                    <p className="text-xs text-text-secondary">
                        {isVi ? 'Dựa trên lịch sử giao dịch của bạn' : 'Based on your trading history'}
                    </p>
                </div>
            </div>

            {/* Key Stats Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-[var(--bg-dark)]/50 rounded-xl p-4">
                    <div className="flex items-center gap-2 mb-2">
                        <Calendar size={16} className="text-green-400" />
                        <span className="text-xs text-text-secondary">{isVi ? 'Ngày tốt nhất' : 'Best Day'}</span>
                    </div>
                    <p className="text-lg font-bold text-green-400">{insights.bestDay?.dayName}</p>
                    <p className="text-xs text-text-secondary">{insights.bestDay?.winRate.toFixed(0)}% WR</p>
                </div>

                <div className="bg-[var(--bg-dark)]/50 rounded-xl p-4">
                    <div className="flex items-center gap-2 mb-2">
                        <Target size={16} className="text-blue-400" />
                        <span className="text-xs text-text-secondary">{isVi ? 'Coin tốt nhất' : 'Best Coin'}</span>
                    </div>
                    <p className="text-lg font-bold text-blue-400">{insights.topSymbol?.symbol}</p>
                    <p className="text-xs text-text-secondary">+${insights.topSymbol?.totalPnl.toFixed(0)}</p>
                </div>

                <div className="bg-[var(--bg-dark)]/50 rounded-xl p-4">
                    <div className="flex items-center gap-2 mb-2">
                        <TrendingUp size={16} className="text-emerald-400" />
                        <span className="text-xs text-text-secondary">{isVi ? 'Win streak' : 'Win Streak'}</span>
                    </div>
                    <p className="text-lg font-bold text-emerald-400">{insights.maxWinStreak}</p>
                    <p className="text-xs text-text-secondary">{isVi ? 'lệnh liên tiếp' : 'consecutive wins'}</p>
                </div>

                <div className="bg-[var(--bg-dark)]/50 rounded-xl p-4">
                    <div className="flex items-center gap-2 mb-2">
                        <Clock size={16} className="text-cyan-400" />
                        <span className="text-xs text-text-secondary">{isVi ? '7 ngày qua' : 'Last 7 days'}</span>
                    </div>
                    <p className={`text-lg font-bold ${insights.recentPnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                        {insights.recentPnl >= 0 ? '+' : ''}${insights.recentPnl.toFixed(0)}
                    </p>
                    <p className="text-xs text-text-secondary">{insights.recentTrades} trades</p>
                </div>
            </div>

            {/* Tips */}
            {insights.tips.length > 0 && (
                <div className="space-y-2">
                    <h4 className="text-sm font-semibold text-text-secondary flex items-center gap-2">
                        <Lightbulb size={14} />
                        {isVi ? 'Gợi ý' : 'Tips'}
                    </h4>
                    {insights.tips.map((tip, idx) => {
                        const Icon = tip.icon;
                        const colors = {
                            warning: 'bg-yellow-500/10 border-yellow-500/30 text-yellow-400',
                            success: 'bg-green-500/10 border-green-500/30 text-green-400',
                            info: 'bg-blue-500/10 border-blue-500/30 text-blue-400',
                            danger: 'bg-red-500/10 border-red-500/30 text-red-400'
                        };
                        return (
                            <motion.div
                                key={idx}
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: idx * 0.1 }}
                                className={`flex items-center gap-3 p-3 rounded-lg border ${colors[tip.type]}`}
                            >
                                <Icon size={16} />
                                <span className="text-sm">{tip.text}</span>
                            </motion.div>
                        );
                    })}
                </div>
            )}
        </motion.div>
    );
}
