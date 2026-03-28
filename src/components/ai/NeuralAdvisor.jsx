import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Brain, AlertTriangle, ShieldCheck, Zap, Info, ArrowRight } from 'lucide-react';

/**
 * NeuralAdvisor - Premium AI Advice & Alert Popup
 * Supports different modes: NEURAL_TIP, RISK_WARNING, CRITICAL_STOP
 */
const NeuralAdvisor = ({ isOpen, onClose, data, language = 'vi' }) => {
    if (!isOpen || !data) return null;

    const isVi = language === 'vi';
    const {
        type = 'NEURAL_TIP',
        title,
        message,
        tips = [],
        actionLabel,
        onAction
    } = data;

    const getTheme = () => {
        switch (type) {
            case 'CRITICAL_STOP':
                return {
                    icon: ShieldCheck,
                    color: 'text-rose-500',
                    bg: 'bg-rose-500/10',
                    border: 'border-rose-500/30',
                    headerBg: 'bg-rose-500/20',
                    shadow: 'shadow-rose-500/20',
                    buttonBg: 'bg-rose-600 hover:bg-rose-500'
                };
            case 'RISK_WARNING':
                return {
                    icon: AlertTriangle,
                    color: 'text-amber-600',
                    bg: 'bg-amber-500/10',
                    border: 'border-amber-500/30',
                    headerBg: 'bg-amber-500/20',
                    shadow: 'shadow-amber-500/20',
                    buttonBg: 'bg-amber-600 hover:bg-amber-500'
                };
            default: // NEURAL_TIP
                return {
                    icon: Brain,
                    color: 'text-indigo-600',
                    bg: 'bg-indigo-500/10',
                    border: 'border-indigo-500/30',
                    headerBg: 'bg-indigo-500/20',
                    shadow: 'shadow-indigo-500/20',
                    buttonBg: 'bg-indigo-600 hover:bg-indigo-500'
                };
        }
    };

    const theme = getTheme();
    const Icon = theme.icon;

    return (
        <AnimatePresence>
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                {/* Backdrop Layer */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 bg-black/40 backdrop-blur-md"
                    onClick={onClose}
                />

                {/* Modal Container */}
                <motion.div
                    initial={{ opacity: 0, scale: 0.9, y: 30 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9, y: 30 }}
                    className={`relative w-full max-w-lg bg-[var(--bg-card)] border-2 ${theme.border} rounded-[2rem] shadow-2xl overflow-hidden z-20`}
                >
                    {/* Header: Visual Identity */}
                    <div className={`${theme.headerBg} p-8 flex flex-col items-center border-b ${theme.border}`}>
                        <div className={`w-20 h-20 rounded-2xl ${theme.bg} border-2 ${theme.border} flex items-center justify-center mb-6 shadow-2xl ${theme.shadow}`}>
                            <Icon size={44} className={theme.color} />
                            {type === 'CRITICAL_STOP' && (
                                <div className="absolute top-10 w-20 h-20 bg-rose-500/20 rounded-full blur-3xl animate-pulse" />
                            )}
                        </div>
                        <h2 className="text-2xl font-black text-[var(--text-primary)] uppercase tracking-[0.2em] text-center">
                            {title || (isVi ? 'CỐ VẤN TÂM LÝ AI' : 'AI NEURAL ORACLE')}
                        </h2>
                        <div className="flex items-center gap-2 mt-2">
                            <span className={`h-1.5 w-1.5 rounded-full ${theme.color.replace('text', 'bg')} animate-ping`} />
                            <p className={`${theme.color} text-[10px] font-black uppercase tracking-widest`}>
                                {isVi ? 'PHÂN TÍCH CHIẾN THUẬT LIVE' : 'LIVE TACTICAL ANALYSIS'}
                            </p>
                        </div>
                    </div>

                    {/* Body: Advice Content */}
                    <div className="p-8 space-y-6">
                        <div className="space-y-3">
                            <div className="flex items-center gap-2 text-[var(--text-muted)]">
                                <Info size={14} />
                                <span className="text-[10px] font-bold uppercase tracking-widest">{isVi ? 'Kết luận AI' : 'Neural Conclusion'}</span>
                            </div>
                            <p className="text-lg text-[var(--text-primary)] font-bold leading-tight">
                                {message}
                            </p>
                        </div>

                        {tips && tips.length > 0 && (
                            <div className="bg-[var(--bg-surface)] rounded-2xl border border-[var(--glass-border)] p-6 space-y-4">
                                <div className="flex items-center gap-2 text-indigo-600">
                                    <Zap size={16} />
                                    <span className="text-[10px] font-black uppercase tracking-widest">{isVi ? 'Các bước hành động' : 'AI Action Steps'}</span>
                                </div>
                                <ul className="space-y-3">
                                    {tips.map((tip, i) => (
                                        <li key={i} className="flex items-start gap-3 group">
                                            <div className={`mt-1 h-2 w-2 rounded-full ${theme.color.replace('text', 'bg')} opacity-50 group-hover:opacity-100 transition-opacity`} />
                                            <span className="text-sm text-[var(--text-secondary)] font-medium group-hover:text-[var(--text-primary)] transition-colors">{tip}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>

                    {/* Footer: Single Closure Action */}
                    <div className="p-6 pt-0 flex gap-4">
                        {onAction && (
                            <button
                                onClick={onAction}
                                className={`flex-[2] py-4 ${theme.buttonBg} text-white font-black rounded-2xl uppercase tracking-widest text-xs shadow-xl transition-all active:scale-95 flex items-center justify-center gap-2`}
                            >
                                {actionLabel || (isVi ? 'THỰC THI GIAO THỨC' : 'EXECUTE PROTOCOL')}
                                <ArrowRight size={16} />
                            </button>
                        )}
                        <button
                            onClick={onClose}
                            className={`flex-1 py-4 bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-black rounded-2xl uppercase tracking-widest text-xs transition-all active:scale-95 border border-[var(--glass-border)]`}
                        >
                            {type === 'NEURAL_TIP' ? (isVi ? 'ĐÓNG' : 'CLOSE') : (isVi ? 'TÔI ĐÃ HIỂU' : 'I UNDERSTAND')}
                        </button>
                    </div>

                    {/* Top Right Quick Close */}
                    <button
                        onClick={onClose}
                        className="absolute top-6 right-6 p-2 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                    >
                        <X size={20} />
                    </button>
                </motion.div>
            </div>
        </AnimatePresence>
    );
};

export default NeuralAdvisor;
