import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    AlertTriangle,
    AlertCircle,
    XCircle,
    X,
    Clock,
    TrendingDown,
    Zap,
    Coffee,
    Brain,
    ChevronDown,
    ChevronUp,
    Sparkles,
    RefreshCw
} from 'lucide-react';

/**
 * Overtrading Warning Modal Component
 * Shows escalating warnings based on trading behavior
 */
export default function OvertradingWarning({
    warningLevel = 'none', // none, low, medium, high
    warnings = [],
    todayStats = null,
    aiAdvice = null,
    isLoadingAdvice = false,
    onDismiss,
    onRequestAdvice,
    language = 'vi'
}) {
    const [isExpanded, setIsExpanded] = useState(false);
    const [showRecoveryPlan, setShowRecoveryPlan] = useState(false);

    const isVi = language === 'vi';

    if (warningLevel === 'none' || warnings.length === 0) {
        return null;
    }

    const getLevelConfig = () => {
        switch (warningLevel) {
            case 'high':
                return {
                    icon: XCircle,
                    color: 'var(--danger)',
                    bgGradient: 'from-[var(--danger)]/20 to-[var(--warning)]/20',
                    borderColor: 'border-[var(--danger)]/50',
                    iconColor: 'text-[var(--danger)]',
                    title: isVi ? '🚨 CẢNH BÁO NGHIÊM TRỌNG' : '🚨 CRITICAL WARNING',
                    subtitle: isVi ? 'Bạn đang overtrading! Hãy dừng lại và xem xét.' : 'You are overtrading! Stop and review.',
                    pulseAnimation: true
                };
            case 'medium':
                return {
                    icon: AlertTriangle,
                    color: 'var(--warning)',
                    bgGradient: 'from-[var(--warning)]/20 to-yellow-500/20',
                    borderColor: 'border-[var(--warning)]/50',
                    iconColor: 'text-[var(--warning)]',
                    title: isVi ? '⚠️ CẢNH BÁO' : '⚠️ WARNING',
                    subtitle: isVi ? 'Hãy cẩn thận với các lệnh tiếp theo' : 'Be careful with next trades',
                    pulseAnimation: false
                };
            default:
                return {
                    icon: AlertCircle,
                    color: 'var(--accent)',
                    bgGradient: 'from-[var(--accent)]/10 to-amber-500/10',
                    borderColor: 'border-[var(--accent)]/30',
                    iconColor: 'text-[var(--accent)]',
                    title: isVi ? '💡 LƯU Ý' : '💡 NOTICE',
                    subtitle: isVi ? 'Một vài điểm cần lưu ý' : 'A few things to note',
                    pulseAnimation: false
                };
        }
    };

    const config = getLevelConfig();
    const Icon = config.icon;

    const getWarningIcon = (type) => {
        switch (type) {
            case 'too_many_trades':
            case 'approaching_limit':
                return <Zap size={16} className="text-[var(--warning)]" />;
            case 'loss_streak':
                return <TrendingDown size={16} className="text-[var(--danger)]" />;
            case 'daily_loss':
                return <TrendingDown size={16} className="text-[var(--danger)]" />;
            case 'revenge_trading':
                return <Clock size={16} className="text-[var(--warning)]" />;
            default:
                return <AlertCircle size={16} className="text-[var(--text-muted)]" />;
        }
    };

    const cooldownSuggestions = [
        { icon: Coffee, text: isVi ? 'Nghỉ 30 phút uống cafe' : 'Take 30min coffee break', time: '30m' },
        { icon: Brain, text: isVi ? 'Review lại 3 lệnh gần nhất' : 'Review last 3 trades', time: '15m' },
        { icon: Clock, text: isVi ? 'Đợi đến phiên giao dịch tiếp theo' : 'Wait for next trading session', time: '2-4h' }
    ];

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0, y: -20, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -20, scale: 0.95 }}
                className={`relative overflow-hidden rounded-2xl border ${config.borderColor} bg-gradient-to-br ${config.bgGradient} backdrop-blur-xl shadow-2xl`}
            >
                {/* Pulse animation for high warning */}
                {config.pulseAnimation && (
                    <motion.div
                        className="absolute inset-0 bg-[var(--danger)]/10"
                        animate={{ opacity: [0.1, 0.3, 0.1] }}
                        transition={{ duration: 2, repeat: Infinity }}
                    />
                )}

                {/* Header */}
                <div className="relative p-4">
                    <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                            <div className="p-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--glass-border)]">
                                <Icon size={24} className={config.iconColor} />
                            </div>
                            <div>
                                <h3 className="font-bold text-[var(--text-primary)]">{config.title}</h3>
                                <p className="text-sm text-[var(--text-secondary)]">{config.subtitle}</p>
                            </div>
                        </div>
                        <button
                            onClick={onDismiss}
                            className="p-1.5 rounded-lg hover:bg-[var(--glass-border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                        >
                            <X size={18} />
                        </button>
                    </div>

                    {/* Today Stats */}
                    {todayStats && (
                        <div className="mt-4 grid grid-cols-4 gap-2">
                            <div className="bg-[var(--bg-surface)] rounded-lg p-2 text-center border border-[var(--glass-border)]">
                                <p className="text-lg font-bold text-[var(--text-primary)]">{todayStats.trades}</p>
                                <p className="text-[10px] text-[var(--text-secondary)] uppercase">{isVi ? 'Lệnh' : 'Trades'}</p>
                            </div>
                            <div className="bg-[var(--bg-surface)] rounded-lg p-2 text-center border border-[var(--glass-border)]">
                                <p className={`text-lg font-bold ${todayStats.pnl >= 0 ? 'text-[var(--success)]' : 'text-[var(--danger)]'}`}>
                                    {todayStats.pnl >= 0 ? '+' : ''}{todayStats.pnl?.toFixed(1) || 0}
                                </p>
                                <p className="text-[10px] text-[var(--text-secondary)] uppercase">PnL</p>
                            </div>
                            <div className="bg-[var(--bg-surface)] rounded-lg p-2 text-center border border-[var(--glass-border)]">
                                <p className="text-lg font-bold text-[var(--danger)]">{todayStats.lossStreak || 0}</p>
                                <p className="text-[10px] text-[var(--text-secondary)] uppercase">{isVi ? 'Thua' : 'Losses'}</p>
                            </div>
                            <div className="bg-[var(--bg-surface)] rounded-lg p-2 text-center border border-[var(--glass-border)]">
                                <p className="text-lg font-bold text-[var(--warning)]">{todayStats.lossPercent?.toFixed(1) || 0}%</p>
                                <p className="text-[10px] text-[var(--text-secondary)] uppercase">{isVi ? 'Lỗ' : 'Loss'}</p>
                            </div>
                        </div>
                    )}

                    {/* Warnings List */}
                    <div className="mt-4 space-y-2">
                        {warnings.slice(0, isExpanded ? warnings.length : 2).map((warning, idx) => (
                            <motion.div
                                key={idx}
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: idx * 0.1 }}
                                className={`flex items-center gap-2 p-2 rounded-lg ${warning.severity === 'high'
                                    ? 'bg-[var(--danger)]/10 border border-[var(--danger)]/30'
                                    : 'bg-[var(--warning)]/10 border border-[var(--warning)]/30'
                                    }`}
                            >
                                {getWarningIcon(warning.type)}
                                <span className="text-sm text-[var(--text-primary)]">{warning.message}</span>
                            </motion.div>
                        ))}
                    </div>

                    {warnings.length > 2 && (
                        <button
                            onClick={() => setIsExpanded(!isExpanded)}
                            className="mt-2 flex items-center gap-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                        >
                            {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                            {isExpanded
                                ? (isVi ? 'Thu gọn' : 'Show less')
                                : (isVi ? `Xem thêm ${warnings.length - 2} cảnh báo` : `Show ${warnings.length - 2} more`)}
                        </button>
                    )}
                </div>

                {/* AI Advice Section */}
                {warningLevel === 'high' && (
                    <div className="border-t border-[var(--glass-border)] p-4">
                        <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-2">
                                <Sparkles size={16} className="text-[var(--primary)]" />
                                <span className="text-sm font-bold text-[var(--primary)]">
                                    {isVi ? 'Lời khuyên AI' : 'AI Advice'}
                                </span>
                            </div>
                            {!aiAdvice && !isLoadingAdvice && (
                                <button
                                    onClick={onRequestAdvice}
                                    className="flex items-center gap-1 px-2 py-1 text-xs bg-[var(--primary)]/20 hover:bg-[var(--primary)]/30 text-[var(--primary)] rounded-lg transition-colors"
                                >
                                    <Brain size={12} />
                                    {isVi ? 'Xin lời khuyên' : 'Get advice'}
                                </button>
                            )}
                        </div>

                        {isLoadingAdvice ? (
                            <div className="flex items-center gap-2 text-text-secondary">
                                <RefreshCw size={14} className="animate-spin" />
                                <span className="text-sm">{isVi ? 'Đang phân tích...' : 'Analyzing...'}</span>
                            </div>
                        ) : aiAdvice ? (
                            <div className="bg-purple-500/10 border border-purple-500/30 rounded-lg p-3">
                                <p className="text-sm text-text-primary whitespace-pre-wrap">{aiAdvice}</p>
                            </div>
                        ) : null}
                    </div>
                )}

                {/* Recovery Plan / Cool-down Suggestions */}
                {warningLevel !== 'low' && (
                    <div className="border-t border-[var(--glass-border)] p-4">
                        <button
                            onClick={() => setShowRecoveryPlan(!showRecoveryPlan)}
                            className="flex items-center justify-between w-full text-left"
                        >
                            <div className="flex items-center gap-2">
                                <Coffee size={16} className="text-[var(--accent)]" />
                                <span className="text-sm font-bold text-[var(--accent)]">
                                    {isVi ? 'Gợi ý nghỉ ngơi' : 'Cool-down Suggestions'}
                                </span>
                            </div>
                            {showRecoveryPlan ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                        </button>

                        <AnimatePresence>
                            {showRecoveryPlan && (
                                <motion.div
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: 'auto', opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    className="mt-3 space-y-2 overflow-hidden"
                                >
                                    {cooldownSuggestions.map((suggestion, idx) => {
                                        const SuggestionIcon = suggestion.icon;
                                        return (
                                            <motion.div
                                                key={idx}
                                                initial={{ opacity: 0, x: -10 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                transition={{ delay: idx * 0.1 }}
                                                className="flex items-center justify-between p-2 bg-[var(--accent)]/10 border border-[var(--accent)]/20 rounded-lg"
                                            >
                                                <div className="flex items-center gap-2">
                                                    <SuggestionIcon size={14} className="text-[var(--accent)]" />
                                                    <span className="text-sm text-[var(--text-primary)]">{suggestion.text}</span>
                                                </div>
                                                <span className="text-xs font-mono text-[var(--accent)]">{suggestion.time}</span>
                                            </motion.div>
                                        );
                                    })}
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                )}

                {/* Action Buttons */}
                <div className="border-t border-[var(--glass-border)] p-4 flex gap-2">
                    <button
                        onClick={onDismiss}
                        className="flex-1 px-4 py-2 bg-[var(--bg-surface)] hover:bg-[var(--glass-border)] text-[var(--text-secondary)] rounded-xl font-medium transition-colors"
                    >
                        {isVi ? 'Đã hiểu, tiếp tục' : 'Got it, continue'}
                    </button>
                    {warningLevel === 'high' && (
                        <button
                            onClick={onDismiss}
                            className="flex-1 px-4 py-2 bg-gradient-to-r from-[var(--success)] to-emerald-600 hover:brightness-110 text-white rounded-xl font-bold transition-all shadow-lg shadow-[var(--success)]/20"
                        >
                            {isVi ? '🛑 Dừng trade hôm nay' : '🛑 Stop trading today'}
                        </button>
                    )}
                </div>
            </motion.div>
        </AnimatePresence>
    );
}
