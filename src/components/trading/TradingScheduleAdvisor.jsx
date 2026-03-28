import { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
    Calendar,
    Clock,
    Sun,
    Moon,
    TrendingUp,
    TrendingDown,
    CheckCircle,
    XCircle,
    AlertTriangle,
    Info
} from 'lucide-react';

const DAYS_VI = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const DAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/**
 * Trading Schedule Advisor Component
 * Shows optimal trading hours and days based on historical data
 */
export default function TradingScheduleAdvisor({ schedule, language = 'vi' }) {
    const isVi = language === 'vi';

    if (!schedule) {
        return (
            <div className="glass-card p-6 rounded-2xl border border-[var(--glass-border)]">
                <div className="flex items-center gap-3 mb-4">
                    <Calendar className="text-blue-400" size={24} />
                    <h3 className="text-lg font-bold text-text-primary">
                        {isVi ? 'Lịch Trade Tối Ưu' : 'Optimal Trading Schedule'}
                    </h3>
                </div>
                <p className="text-text-secondary text-sm">
                    {isVi
                        ? 'Cần ít nhất 20 lệnh Futures để phân tích lịch trade tối ưu.'
                        : 'Need at least 20 Futures trades to analyze optimal schedule.'}
                </p>
            </div>
        );
    }

    const { optimalHours, avoidHours, bestDays, worstDays, dayStats, totalAnalyzed } = schedule;

    const formatHour = (hour) => {
        if (hour < 12) return `${hour}:00 AM`;
        if (hour === 12) return '12:00 PM';
        return `${hour - 12}:00 PM`;
    };

    const getTimeOfDay = (hour) => {
        if (hour >= 6 && hour < 12) return { icon: Sun, label: isVi ? 'Sáng' : 'Morning', color: 'text-yellow-400' };
        if (hour >= 12 && hour < 18) return { icon: Sun, label: isVi ? 'Chiều' : 'Afternoon', color: 'text-orange-400' };
        if (hour >= 18 && hour < 22) return { icon: Moon, label: isVi ? 'Tối' : 'Evening', color: 'text-purple-400' };
        return { icon: Moon, label: isVi ? 'Đêm' : 'Night', color: 'text-indigo-400' };
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card p-6 rounded-2xl border border-[var(--glass-border)]"
        >
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                    <div className="p-2 rounded-xl bg-gradient-to-br from-blue-500/20 to-cyan-500/20">
                        <Calendar className="text-blue-400" size={24} />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-text-primary">
                            {isVi ? 'Lịch Trade Tối Ưu' : 'Optimal Trading Schedule'}
                        </h3>
                        <p className="text-xs text-text-secondary">
                            {isVi ? `Phân tích từ ${totalAnalyzed} lệnh` : `Analyzed from ${totalAnalyzed} trades`}
                        </p>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Optimal Hours */}
                <div className="space-y-4">
                    <div className="flex items-center gap-2">
                        <CheckCircle size={16} className="text-green-400" />
                        <h4 className="font-bold text-green-400">
                            {isVi ? 'Khung giờ tốt nhất' : 'Best Trading Hours'}
                        </h4>
                    </div>

                    {optimalHours.length > 0 ? (
                        <div className="space-y-2">
                            {optimalHours.map((hour, idx) => {
                                const timeInfo = getTimeOfDay(hour.hour);
                                const TimeIcon = timeInfo.icon;
                                return (
                                    <motion.div
                                        key={hour.hour}
                                        initial={{ opacity: 0, x: -10 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: idx * 0.1 }}
                                        className="flex items-center justify-between p-3 bg-green-500/10 border border-green-500/30 rounded-xl"
                                    >
                                        <div className="flex items-center gap-3">
                                            <TimeIcon size={18} className={timeInfo.color} />
                                            <div>
                                                <p className="font-bold text-text-primary">{formatHour(hour.hour)}</p>
                                                <p className="text-xs text-text-secondary">{timeInfo.label}</p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <p className="font-bold text-green-400">{hour.winRate.toFixed(0)}% WR</p>
                                            <p className="text-xs text-text-secondary">{hour.trades} {isVi ? 'lệnh' : 'trades'}</p>
                                        </div>
                                    </motion.div>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="p-3 bg-gray-500/10 border border-gray-500/30 rounded-xl">
                            <p className="text-sm text-text-secondary flex items-center gap-2">
                                <Info size={14} />
                                {isVi ? 'Chưa đủ dữ liệu để xác định khung giờ tốt' : 'Not enough data to determine best hours'}
                            </p>
                        </div>
                    )}
                </div>

                {/* Avoid Hours */}
                <div className="space-y-4">
                    <div className="flex items-center gap-2">
                        <XCircle size={16} className="text-red-400" />
                        <h4 className="font-bold text-red-400">
                            {isVi ? 'Khung giờ nên tránh' : 'Hours to Avoid'}
                        </h4>
                    </div>

                    {avoidHours.length > 0 ? (
                        <div className="space-y-2">
                            {avoidHours.map((hour, idx) => {
                                const timeInfo = getTimeOfDay(hour.hour);
                                const TimeIcon = timeInfo.icon;
                                return (
                                    <motion.div
                                        key={hour.hour}
                                        initial={{ opacity: 0, x: -10 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: idx * 0.1 }}
                                        className="flex items-center justify-between p-3 bg-red-500/10 border border-red-500/30 rounded-xl"
                                    >
                                        <div className="flex items-center gap-3">
                                            <TimeIcon size={18} className={timeInfo.color} />
                                            <div>
                                                <p className="font-bold text-text-primary">{formatHour(hour.hour)}</p>
                                                <p className="text-xs text-text-secondary">{timeInfo.label}</p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <p className="font-bold text-red-400">{hour.winRate.toFixed(0)}% WR</p>
                                            <p className="text-xs text-text-secondary">${hour.pnl.toFixed(0)}</p>
                                        </div>
                                    </motion.div>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="p-3 bg-gray-500/10 border border-gray-500/30 rounded-xl">
                            <p className="text-sm text-text-secondary flex items-center gap-2">
                                <CheckCircle size={14} className="text-green-400" />
                                {isVi ? 'Không có khung giờ cần tránh đặc biệt' : 'No particularly bad hours detected'}
                            </p>
                        </div>
                    )}
                </div>
            </div>

            {/* Day of Week Analysis */}
            <div className="mt-6">
                <div className="flex items-center gap-2 mb-4">
                    <Calendar size={16} className="text-blue-400" />
                    <h4 className="font-bold text-blue-400">
                        {isVi ? 'Hiệu suất theo ngày' : 'Daily Performance'}
                    </h4>
                </div>

                <div className="grid grid-cols-7 gap-2">
                    {dayStats.map((day, idx) => {
                        const isBest = bestDays.some(d => d.day === day.day);
                        const isWorst = worstDays.some(d => d.day === day.day);

                        let bgClass = 'bg-[var(--bg-dark)]/50 border-[var(--glass-border)]';
                        let textClass = 'text-text-secondary';

                        if (isBest) {
                            bgClass = 'bg-green-500/10 border-green-500/30';
                            textClass = 'text-green-400';
                        } else if (isWorst) {
                            bgClass = 'bg-red-500/10 border-red-500/30';
                            textClass = 'text-red-400';
                        }

                        return (
                            <motion.div
                                key={day.day}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: idx * 0.05 }}
                                className={`p-3 rounded-xl border text-center ${bgClass}`}
                            >
                                <p className="font-bold text-text-primary">{day.dayName}</p>
                                <p className={`text-lg font-bold ${textClass}`}>
                                    {day.trades > 0 ? `${day.winRate.toFixed(0)}%` : '-'}
                                </p>
                                <p className="text-[10px] text-text-secondary">
                                    {day.trades} {isVi ? 'lệnh' : 'trades'}
                                </p>
                                {isBest && <CheckCircle size={12} className="mx-auto mt-1 text-green-400" />}
                                {isWorst && <AlertTriangle size={12} className="mx-auto mt-1 text-red-400" />}
                            </motion.div>
                        );
                    })}
                </div>
            </div>

            {/* Recommendation Summary */}
            <div className="mt-6 p-4 bg-gradient-to-r from-blue-500/10 to-cyan-500/10 border border-blue-500/30 rounded-xl">
                <h4 className="font-bold text-blue-400 mb-2 flex items-center gap-2">
                    <TrendingUp size={16} />
                    {isVi ? 'Đề xuất lịch trade' : 'Recommended Schedule'}
                </h4>
                <div className="text-sm text-text-primary space-y-1">
                    {optimalHours.length > 0 && (
                        <p>
                            ✅ {isVi ? 'Tập trung trade:' : 'Focus trading:'}{' '}
                            <span className="font-bold text-green-400">
                                {optimalHours.slice(0, 3).map(h => formatHour(h.hour)).join(', ')}
                            </span>
                        </p>
                    )}
                    {bestDays.length > 0 && (
                        <p>
                            📅 {isVi ? 'Ngày tốt nhất:' : 'Best days:'}{' '}
                            <span className="font-bold text-green-400">
                                {bestDays.map(d => d.dayName).join(', ')}
                            </span>
                        </p>
                    )}
                    {avoidHours.length > 0 && (
                        <p>
                            ⛔ {isVi ? 'Tránh trade:' : 'Avoid trading:'}{' '}
                            <span className="font-bold text-red-400">
                                {avoidHours.slice(0, 2).map(h => formatHour(h.hour)).join(', ')}
                            </span>
                        </p>
                    )}
                    {worstDays.length > 0 && (
                        <p>
                            🚫 {isVi ? 'Cân nhắc nghỉ:' : 'Consider resting:'}{' '}
                            <span className="font-bold text-red-400">
                                {worstDays.map(d => d.dayName).join(', ')}
                            </span>
                        </p>
                    )}
                </div>
            </div>
        </motion.div>
    );
}
