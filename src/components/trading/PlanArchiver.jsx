import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    History,
    Target,
    CheckCircle,
    XCircle,
    Clock,
    RefreshCw,
    AlertTriangle,
    Trash2,
    ChevronDown,
    ExternalLink,
    Zap,
    Brain,
    ShieldCheck
} from 'lucide-react';
import planService from '../../lib/planService';
import evolutionService from '../../lib/evolutionService';
import SESSION_MANAGER from '../../lib/ai/sessionManager';
import SMART_JOURNAL from '../../lib/ai/smartJournal';

export default function PlanArchiver({ language = 'vi' }) {
    const [plans, setPlans] = useState([]);
    const [verifyingId, setVerifyingId] = useState(null);
    const [expandedPlan, setExpandedPlan] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    const isVi = language === 'vi';

    useEffect(() => {
        loadPlans();
    }, []);

    const loadPlans = async () => {
        setIsLoading(true);
        const archived = await planService.getArchivedPlans();
        setPlans(archived);
        setIsLoading(false);
    };

    const verifyPlan = async (plan) => {
        setVerifyingId(plan.id);
        try {
            const updated = await planService.verifyPlan(plan);
            if (updated.status !== plan.status) {
                // If it was a loss, auto-generate a lesson (Simplified for now)
                if (updated.status === 'LOSS') {
                    const lesson = isVi
                        ? `Đối soát: Lệnh ${plan.asset} lúc ${new Date(plan.date).toLocaleString()} đã thất bại. Xu hướng đảo chiều bất chấp các tín hiệu hội tụ.`
                        : `Plan Verification: ${plan.asset} setup at ${new Date(plan.date).toLocaleString()} failed. Market trend reversed despite alignment.`;
                    evolutionService.recordLesson(lesson);
                }

                // v25.0: Smart Journaling & Session Tracking
                // We treat the verified plan as a "trade" for the session/journal
                const tradeRecord = {
                    id: updated.id,
                    asset: updated.asset,
                    direction: (updated.report?.tradeBias || updated.context?.bias || 'LONG').toUpperCase(),
                    pnl: updated.status === 'WIN' ? (updated.action?.tp ? Math.abs(updated.action.tp - updated.action.price) : 100) :
                        updated.status === 'LOSS' ? (updated.action?.sl ? -Math.abs(updated.action.sl - updated.action.price) : -100) : 0,
                    status: updated.status,
                    entryTime: updated.date,
                    exitTime: new Date().toISOString()
                };

                await SESSION_MANAGER.updateWithTrade(tradeRecord);
                await SMART_JOURNAL.addEntry(tradeRecord, {
                    smc: updated.report?.marketContext?.smc || {},
                    marketContext: updated.report?.marketContext || {},
                    psychologicalState: evolutionService.analyzePsychology([]) // Generic for now
                });

                loadPlans();
            }
        } finally {
            setVerifyingId(null);
        }
    };

    const deletePlan = async (e, id) => {
        e.stopPropagation();
        if (confirm(isVi ? 'Bạn có muốn xóa kế hoạch này?' : 'Delete this plan?')) {
            await planService.deletePlan(id);
            loadPlans();
        }
    };

    const clearAllArchive = async () => {
        if (confirm(isVi ? 'BẠN CÓ CHẮC MUỐN XÓA TOÀN BỘ LƯU TRỮ?\nThao tác này không thể hoàn tác!' : 'ARE YOU SURE YOU WANT TO CLEAR ALL ARCHIVES?\nThis action cannot be undone!')) {
            await planService.clearArchive();
            loadPlans();
            toast.success(isVi ? 'Đã xóa toàn bộ lưu trữ' : 'All archives cleared');
        }
    };

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-4">
                    <div className="p-3 bg-indigo-600/20 rounded-xl border border-indigo-500/20">
                        <History className="text-indigo-400" size={24} />
                    </div>
                    <div>
                        <h3 className="text-xl font-black text-[var(--text-primary)] tracking-widest uppercase italic">
                            {isVi ? 'LƯU TRỮ ĐỐI SOÁT' : 'PLAN ARCHIVE'}
                        </h3>
                        <p className="text-[10px] text-[var(--text-muted)] font-bold uppercase tracking-[0.3em]">
                            {isVi ? 'Xác minh lịch sử' : 'Historical Verification'}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    {plans.length > 0 && (
                        <button
                            onClick={clearAllArchive}
                            className="flex items-center gap-2 px-4 py-2.5 bg-rose-600/10 hover:bg-rose-600 text-rose-500 hover:text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border border-rose-500/30 overflow-hidden group shadow-lg shadow-rose-900/10"
                        >
                            <Trash2 size={12} className="group-hover:rotate-12 transition-transform" />
                            {isVi ? 'Xóa Hết' : 'Clear All'}
                        </button>
                    )}
                    <button onClick={loadPlans} className="p-3 bg-white/5 hover:bg-white/10 rounded-xl transition-all">
                        <RefreshCw size={18} className="text-slate-400" />
                    </button>
                </div>
            </div>

            {isLoading ? (
                <div className="py-20 flex justify-center">
                    <RefreshCw className="text-indigo-600 animate-spin" size={40} />
                </div>
            ) : plans.length === 0 ? (
                <div className="py-24 border-2 border-dashed border-[var(--glass-border)] rounded-[3rem] bg-[var(--bg-surface)] flex flex-col items-center justify-center gap-4">
                    <Clock size={48} className="text-[var(--text-muted)]" />
                    <p className="text-[11px] font-black text-[var(--text-muted)] uppercase tracking-widest">
                        {isVi ? 'Chưa có kế hoạch nào được lưu' : 'No plans archived yet'}
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-4">
                    <AnimatePresence>
                        {plans.map((plan) => (
                            <motion.div
                                key={plan.id}
                                layout
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.95 }}
                                className={`group overflow-hidden rounded-[2.5rem] border transition-all ${expandedPlan === plan.id
                                    ? 'bg-[var(--bg-surface)] border-[var(--primary)]/30 ring-1 ring-[var(--primary)]/20 shadow-2xl'
                                    : 'glass-card border-[var(--glass-border)] bg-[var(--bg-card)] hover:border-[var(--glass-border-hover)] shadow-lg'
                                    }`}
                            >
                                <div
                                    onClick={() => setExpandedPlan(expandedPlan === plan.id ? null : plan.id)}
                                    className="p-8 cursor-pointer relative"
                                >
                                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                                        <div className="flex items-center gap-6">
                                            <div className={`p-4 rounded-2xl shadow-lg ${plan.status === 'WIN' ? 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/20' :
                                                plan.status === 'LOSS' ? 'bg-rose-600/20 text-rose-400 border border-rose-500/20' :
                                                    'bg-indigo-600/10 text-indigo-400 border border-indigo-500/20'
                                                }`}>
                                                {plan.status === 'WIN' ? <CheckCircle size={28} /> :
                                                    plan.status === 'LOSS' ? <XCircle size={28} /> :
                                                        <Clock size={28} className="animate-pulse" />}
                                            </div>
                                            <div>
                                                <div className="flex items-center gap-3">
                                                    <span className="text-lg font-black text-[var(--text-primary)] tracking-widest">{plan.asset}</span>
                                                    <div className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-widest ${(plan.report?.tradeBias || plan.context?.bias || 'NEUTRAL').toUpperCase() === 'BULLISH' ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20' :
                                                        (plan.report?.tradeBias || plan.context?.bias || 'NEUTRAL').toUpperCase() === 'BEARISH' ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/20' :
                                                            'bg-amber-500 text-white shadow-lg shadow-amber-500/20'
                                                        }`}>
                                                        {(plan.report?.tradeBias || plan.context?.bias || 'NEUTRAL').toUpperCase() === 'BULLISH' ? (isVi ? 'MUA' : 'BUY') :
                                                            (plan.report?.tradeBias || plan.context?.bias || 'NEUTRAL').toUpperCase() === 'BEARISH' ? (isVi ? 'BÁN' : 'SELL') : (isVi ? 'CHỜ' : 'WAIT')}
                                                    </div>
                                                    <span className="px-3 py-0.5 bg-[var(--bg-surface)] rounded-full text-[9px] font-mono text-[var(--text-muted)] border border-[var(--glass-border)] uppercase">
                                                        {new Date(plan.date).toLocaleDateString()} {new Date(plan.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-4 mt-2">
                                                    <div className="flex items-center gap-2">
                                                        <Target size={12} className="text-[var(--text-muted)]" />
                                                        <span className={`text-[10px] font-black uppercase tracking-widest ${(plan.report?.tradeBias || plan.context?.bias) === 'BULLISH' ? 'text-emerald-500' :
                                                            (plan.report?.tradeBias || plan.context?.bias) === 'BEARISH' ? 'text-rose-500' : 'text-slate-500'
                                                            }`}>
                                                            {(plan.report?.tradeBias || plan.context?.bias || 'NEUTRAL').toUpperCase() === 'NEUTRAL'
                                                                ? (isVi ? 'CHỜ (NEUTRAL)' : 'WAIT (NEUTRAL)')
                                                                : (plan.report?.tradeBias || plan.context?.bias || (isVi ? 'CHỜ' : 'WAIT'))}
                                                        </span>
                                                    </div>
                                                    {plan.status !== 'PENDING' && (
                                                        <div className="flex items-center gap-2">
                                                            <Zap size={12} className="text-[var(--warning)]" />
                                                            <span className="text-[10px] font-black text-[var(--warning)] uppercase tracking-widest">
                                                                {isVi ? 'Đã đối soát' : 'Verified'}
                                                            </span>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-4">
                                            {plan.status === 'PENDING' && (
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); verifyPlan(plan); }}
                                                    disabled={verifyingId === plan.id}
                                                    className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all shadow-xl shadow-indigo-600/20 flex items-center gap-2"
                                                >
                                                    {verifyingId === plan.id ? <RefreshCw className="animate-spin" size={12} /> : <RefreshCw size={12} />}
                                                    {isVi ? 'Đối soát nến' : 'Flash Forward'}
                                                </button>
                                            )}
                                            <button
                                                onClick={(e) => deletePlan(e, plan.id)}
                                                className="p-3 bg-white/5 hover:bg-rose-600/20 text-slate-500 hover:text-rose-400 rounded-xl transition-all border border-white/5"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                            <ChevronDown
                                                className={`text-slate-500 transition-transform duration-500 ${expandedPlan === plan.id ? 'rotate-180' : ''}`}
                                                size={20}
                                            />
                                        </div>
                                    </div>
                                </div>

                                <AnimatePresence>
                                    {expandedPlan === plan.id && (
                                        <motion.div
                                            initial={{ height: 0, opacity: 0 }}
                                            animate={{ height: 'auto', opacity: 1 }}
                                            exit={{ height: 0, opacity: 0 }}
                                            className="border-t border-[var(--glass-border)]"
                                        >
                                            <div className="p-8 bg-[var(--bg-card)]/80">
                                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                                                    <div className={`p-4 bg-[var(--bg-surface)] border border-[var(--glass-border)] rounded-2xl relative overflow-hidden group/entry`}>
                                                        <div className={`absolute -top-px -right-px px-2 py-0.5 text-[8px] font-black uppercase tracking-widest shadow-lg rounded-bl-lg ${(plan.report?.tradeBias || plan.context?.bias) === 'BULLISH' ? 'bg-emerald-600 text-white' :
                                                            (plan.report?.tradeBias || plan.context?.bias) === 'BEARISH' ? 'bg-rose-600 text-white' :
                                                                (plan.report?.tradeBias || plan.context?.bias) === 'NEUTRAL' ? 'bg-amber-600 text-white' : 'bg-slate-600 text-white'
                                                            }`}>
                                                            {(plan.report?.tradeBias || plan.context?.bias) === 'BULLISH' ? (isVi ? 'MUA' : 'BUY') :
                                                                (plan.report?.tradeBias || plan.context?.bias) === 'BEARISH' ? (isVi ? 'BÁN' : 'SELL') :
                                                                    (plan.report?.tradeBias || plan.context?.bias) === 'NEUTRAL' ? (isVi ? 'CHỜ' : 'WAIT') : 'N/A'}
                                                        </div>
                                                        <div className="text-[9px] text-[var(--text-muted)] uppercase font-black tracking-widest mb-1">Entry Level</div>
                                                        <div className={`text-xl font-mono font-bold ${(plan.report?.tradeBias || plan.context?.bias) === 'BULLISH' ? 'text-emerald-500' : (plan.report?.tradeBias || plan.context?.bias) === 'BEARISH' ? 'text-rose-500' : 'text-[var(--text-primary)]'}`}>
                                                            ${plan.action?.price?.toLocaleString()}
                                                        </div>
                                                    </div>
                                                    <div className="p-4 bg-[var(--bg-surface)] border border-[var(--glass-border)] rounded-2xl">
                                                        <div className="text-[9px] text-[var(--danger)] uppercase font-black tracking-widest mb-1">Stop Loss</div>
                                                        <div className="text-sm font-mono text-[var(--danger)]">${plan.action?.sl?.toLocaleString()}</div>
                                                    </div>
                                                    <div className="p-4 bg-[var(--bg-surface)] border border-[var(--glass-border)] rounded-2xl">
                                                        <div className="text-[9px] text-[var(--success)] uppercase font-black tracking-widest mb-1">Take Profit</div>
                                                        <div className="text-sm font-mono text-[var(--success)]">${plan.action?.tp?.toLocaleString()}</div>
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-3 mb-6">
                                                    <History size={16} className="text-indigo-400" />
                                                    <span className="text-[9px] font-black text-indigo-400 uppercase tracking-[0.4em] italic">
                                                        {isVi ? 'NHẬT KÝ ĐỐI SOÁT NEURAL' : 'NEURAL AUDIT LOG'}
                                                    </span>
                                                </div>

                                                <div className="bg-[var(--bg-surface)] rounded-2xl border border-[var(--glass-border)] p-6 mb-8">
                                                    {plan.auditLog && plan.auditLog.length > 0 ? (
                                                        <div className="space-y-3">
                                                            {plan.auditLog.map((log, i) => (
                                                                <div key={i} className="flex gap-4 text-xs font-mono">
                                                                    <span className="text-[var(--primary)]/50 shrink-0">#0{i + 1}</span>
                                                                    <span className="text-[var(--text-secondary)]">{log}</span>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    ) : (
                                                        <p className="text-xs text-slate-600 italic">
                                                            {isVi ? 'Chưa có nhật ký đối soát. Hãy nhấn "Đối soát nến" để bắt đầu.' : 'No audit logs yet. Click "Flash Forward" to verify.'}
                                                        </p>
                                                    )}
                                                </div>

                                                <div className="flex items-center gap-3 mb-6">
                                                    <Brain size={18} className="text-indigo-400" />
                                                    <span className="text-[9px] font-black text-indigo-400 uppercase tracking-[0.4em] italic">
                                                        {isVi ? 'BÁO CÁO CHIẾN THUẬT GỐC' : 'ORIGINAL STRATEGY REPORT'}
                                                    </span>
                                                </div>
                                                <div className="text-xs text-[var(--text-muted)] font-bold leading-relaxed space-y-4 max-h-[200px] overflow-y-auto custom-scrollbar pr-4 italic bg-[var(--bg-surface)] p-4 rounded-xl border border-[var(--glass-border)]">
                                                    {typeof plan.report === 'string' ? (
                                                        plan.report.split('\n').filter(l => l.trim().length > 0 && !l.startsWith('#')).map((line, i) => (
                                                            <p key={i}>{line.replace(/[*#]/g, '')}</p>
                                                        ))
                                                    ) : plan.report?.steps ? (
                                                        <div className="space-y-4">
                                                            {plan.report.steps.map((step, i) => (
                                                                <div key={i} className="border-b border-white/5 pb-2 last:border-0 font-mono">
                                                                    <div className="text-indigo-400 text-[10px] mb-1">STEP {step.id}: {step.title}</div>
                                                                    <div className="opacity-70 text-[11px]">{step.detail}</div>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    ) : (
                                                        <p className="opacity-50 text-center py-4">{isVi ? 'Không có dữ liệu văn bản' : 'No text data available'}</p>
                                                    )}
                                                </div>

                                                {plan.status === 'LOSS' && (
                                                    <div className="mt-8 p-5 bg-rose-600/10 border border-rose-500/20 rounded-2xl flex items-center gap-4">
                                                        <div className="p-2.5 bg-rose-600 rounded-xl shadow-lg shrink-0">
                                                            <AlertTriangle size={18} className="text-white" />
                                                        </div>
                                                        <div>
                                                            <p className="text-[9px] font-black text-rose-400 uppercase tracking-widest mb-0.5 italic">
                                                                {isVi ? 'Neural Self-Correction' : 'Neural Self-Correction'}
                                                            </p>
                                                            <p className="text-[11px] text-white font-bold">
                                                                {isVi ? 'Dự báo thất bại. AI đã lưu lại các biến số gây nhiễu để tinh chỉnh độ dãn SL lần sau.' : 'Forecast failed. AI archived noisy variables to refine SL buffer next time.'}
                                                            </p>
                                                        </div>
                                                    </div>
                                                )}

                                                {plan.status === 'WIN' && (
                                                    <div className="mt-8 p-5 bg-emerald-600/10 border border-emerald-500/20 rounded-2xl flex items-center gap-4">
                                                        <div className="p-2.5 bg-emerald-600 rounded-xl shadow-lg shrink-0">
                                                            <ShieldCheck size={18} className="text-white" />
                                                        </div>
                                                        <div>
                                                            <p className="text-[9px] font-black text-emerald-400 uppercase tracking-widest mb-0.5 italic">
                                                                {isVi ? 'Tactical Success' : 'Tactical Success'}
                                                            </p>
                                                            <p className="text-[11px] text-white font-bold">
                                                                {isVi ? 'Cấu trúc Price Action khớp 100%. AI đã củng cố tham số R:R cho setup này.' : 'Price Action structure matched 100%. AI reinforced R:R parameters for this setup.'}
                                                            </p>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </motion.div>
                        ))}
                    </AnimatePresence>
                </div>
            )}
        </div>
    );
}
