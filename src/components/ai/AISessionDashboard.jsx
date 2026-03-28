/**
 * AISessionDashboard.jsx - Real-time Session Intelligence UI
 * Part of THE WISE PROPHET ENGINE v25.0
 * 
 * Provides a command center for active trading sessions,
 * mental health alerts, and smart journaling.
 */

import React, { useState, useEffect } from 'react';
import {
    Clock,
    Zap,
    AlertTriangle,
    CheckCircle,
    XCircle,
    Play,
    Square,
    BarChart3,
    Brain,
    Calendar,
    ChevronRight,
    MessageSquare,
    Activity
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import SESSION_MANAGER from '../../lib/ai/sessionManager';
import SMART_JOURNAL from '../../lib/ai/smartJournal';
import { toast } from '../../lib/toast';

const AISessionDashboard = ({ language = 'vi' }) => {
    const isVi = language === 'vi';
    const [session, setSession] = useState(null);
    const [journal, setJournal] = useState([]);
    const [insights, setInsights] = useState(null);
    const [targets, setTargets] = useState({ profitTarget: 100, lossLimit: -50 });

    useEffect(() => {
        refreshData();
        const interval = setInterval(refreshData, 10000); // Polling for trade updates every 10s
        return () => clearInterval(interval);
    }, []);

    const refreshData = async () => {
        const current = await SESSION_MANAGER.getCurrent();
        setSession(current);

        // Sync local target state with active session if exists
        if (current && current.status === 'ACTIVE') {
            setTargets({ profitTarget: current.profitTarget, lossLimit: current.lossLimit });
        }

        // Load journal & insights
        const recentJournal = await SMART_JOURNAL.getInsights(7);
        setInsights(recentJournal);
    };

    const handleStart = async () => {
        const newSession = await SESSION_MANAGER.start(targets);
        setSession(newSession);
        toast.success(isVi ? 'Đã bắt đầu phiên giao dịch AI!' : 'AI Trading Session Started!');
    };

    const handleStop = async () => {
        if (confirm(isVi ? 'Bạn có muốn kết thúc phiên này?' : 'End this session?')) {
            const ended = await SESSION_MANAGER.stop();
            setSession(ended);
            refreshData();
            toast.info(isVi ? 'Phiên giao dịch đã kết thúc & lưu vào nhật ký.' : 'Session ended and archived.');
        }
    };

    const progress = session?.status === 'ACTIVE'
        ? Math.min(Math.max((session.pnl / session.profitTarget) * 100, 0), 100)
        : 0;

    return (
        <div className="space-y-6">
            {/* Header / Session Control */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 p-1 rounded-3xl bg-gradient-to-br from-indigo-600/20 to-purple-600/20 shadow-2xl">
                    <div className="bg-[var(--bg-card)] rounded-[1.4rem] p-8 border border-[var(--glass-border)] h-full relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-8 opacity-5">
                            <Activity size={120} />
                        </div>

                        <div className="relative z-10">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
                                <div className="flex items-center gap-4">
                                    <div className={`p-4 rounded-2xl ${session?.status === 'ACTIVE' ? 'bg-indigo-600 animate-pulse' : 'bg-slate-700'} text-white shadow-xl shadow-indigo-500/20`}>
                                        <Clock size={32} />
                                    </div>
                                    <div>
                                        <h2 className="text-2xl font-black text-[var(--text-primary)] uppercase tracking-tighter italic">
                                            {session?.status === 'ACTIVE' ? (isVi ? 'PHIÊN ĐANG CHẠY' : 'SESSION ACTIVE') : (isVi ? 'HỆ THỐNG ĐANG CHỜ' : 'SYSTEM STANDBY')}
                                        </h2>
                                        <p className="text-xs text-[var(--text-secondary)] font-bold uppercase tracking-[0.2em]">
                                            <SessionTimer startTime={session?.startTime} status={session?.status} defaultText={isVi ? 'Sẵn sàng giám sát' : 'Ready to monitor'} />
                                        </p>
                                    </div>
                                </div>

                                {session?.status === 'ACTIVE' ? (
                                    <div className="flex items-center gap-4">
                                        <div className="hidden sm:block text-right">
                                            <p className="text-[10px] text-[var(--text-muted)] font-black uppercase tracking-widest leading-none mb-1">Target Progress</p>
                                            <p className="text-xs font-mono font-bold text-indigo-400">{progress.toFixed(0)}%</p>
                                        </div>
                                        <button onClick={handleStop} className="flex items-center gap-2 px-6 py-3 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-black uppercase tracking-widest shadow-lg shadow-rose-900/20 transition-all active:scale-95">
                                            <Square size={14} fill="currentColor" /> {isVi ? 'DỪNG PHIÊN' : 'STOP SESSION'}
                                        </button>
                                    </div>
                                ) : (
                                    <div className="flex items-center gap-3">
                                        <div className="flex flex-col gap-1">
                                            <label className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-widest ml-1">Profit Target ($)</label>
                                            <input
                                                type="number"
                                                value={targets.profitTarget}
                                                onChange={(e) => setTargets({ ...targets, profitTarget: parseFloat(e.target.value) })}
                                                className="w-24 px-3 py-2 bg-indigo-600/10 border border-indigo-500/20 rounded-xl text-xs font-bold text-indigo-400 focus:outline-none focus:border-indigo-500/50"
                                            />
                                        </div>
                                        <div className="flex flex-col gap-1">
                                            <label className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-widest ml-1">Loss Limit ($)</label>
                                            <input
                                                type="number"
                                                value={targets.lossLimit}
                                                onChange={(e) => setTargets({ ...targets, lossLimit: parseFloat(e.target.value) })}
                                                className="w-24 px-3 py-2 bg-rose-600/10 border border-rose-500/20 rounded-xl text-xs font-bold text-rose-500 focus:outline-none focus:border-rose-500/50"
                                            />
                                        </div>
                                        <button onClick={handleStart} className="flex items-center gap-2 px-8 py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-xs font-black uppercase tracking-widest shadow-xl shadow-indigo-600/30 transition-all hover:scale-105 active:scale-95">
                                            <Play size={14} fill="currentColor" /> {isVi ? 'BẮT ĐẦU' : 'START'}
                                        </button>
                                    </div>
                                )}
                            </div>

                            {session?.status === 'ACTIVE' && (
                                <div className="mb-8">
                                    <div className="flex justify-between items-center mb-2">
                                        <span className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-widest">Session Progress to Goal</span>
                                        <span className="text-xs font-mono font-bold text-indigo-400">${session.pnl.toFixed(2)} / ${session.profitTarget}</span>
                                    </div>
                                    <div className="w-full h-2 bg-white/5 rounded-full overflow-hidden border border-white/5">
                                        <motion.div
                                            initial={{ width: 0 }}
                                            animate={{ width: `${progress}%` }}
                                            className={`h-full ${session.pnl >= 0 ? 'bg-indigo-500' : 'bg-rose-500/50'}`}
                                        />
                                    </div>
                                </div>
                            )}

                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                <StatItem icon={Zap} label={isVi ? 'PnL Phiên' : 'Session PnL'} value={`$${session?.pnl?.toFixed(2) || '0.00'}`} color={session?.pnl >= 0 ? 'emerald' : 'rose'} />
                                <StatItem icon={CheckCircle} label={isVi ? 'Tỉ Lệ Thắng' : 'Win Rate'} value={`${session?.winRate?.toFixed(1) || '0.0'}%`} color="indigo" />
                                <StatItem icon={BarChart3} label={isVi ? 'Tổng Lệnh' : 'Total Trades'} value={session?.trades?.length || 0} color="amber" />
                                <StatItem icon={AlertTriangle} label={isVi ? 'Loss Streak' : 'Loss Streak'} value={session?.consecutiveLosses || 0} color={session?.consecutiveLosses >= 2 ? 'rose' : 'slate'} />
                            </div>
                        </div>
                    </div>
                </div>

                {/* AI Mental Health Guard */}
                <div className={`p-1 rounded-3xl bg-gradient-to-br ${session?.stopRecommended ? 'from-rose-600/40 to-red-600/40 animate-pulse shadow-lg shadow-rose-900/50' : 'from-amber-600/20 to-orange-600/20'}`}>
                    <div className="bg-[var(--bg-card)] rounded-[1.4rem] p-8 border border-[var(--glass-border)] h-full">
                        <div className="flex items-center gap-3 mb-6">
                            <Brain className="text-amber-500" size={24} />
                            <h3 className="font-black text-sm text-[var(--text-primary)] uppercase tracking-widest italic">{isVi ? 'VỆ SĨ TÂM LÝ' : 'MENTAL GUARD'}</h3>
                        </div>

                        {session?.stopRecommended ? (
                            <div className="space-y-4">
                                <div className="p-4 bg-rose-600/10 border border-rose-500/20 rounded-2xl">
                                    <div className="flex items-center gap-2 text-rose-500 mb-2">
                                        <AlertTriangle size={16} />
                                        <span className="text-[10px] font-black uppercase tracking-widest">{isVi ? 'KHUYẾN NGHỊ: DỪNG' : 'RECOMMENDATION: STOP'}</span>
                                    </div>
                                    <p className="text-xs text-[var(--text-primary)] font-bold leading-relaxed italic">
                                        "{session.reason}"
                                    </p>
                                </div>
                                <p className="text-[10px] text-[var(--text-muted)] italic">
                                    {isVi ? 'AI phát hiện rủi ro tâm lý hoặc overtrading. Hãy nghỉ ngơi trước khi quay lại.' : 'AI detected emotional risk or overtrading. Take a break before resuming.'}
                                </p>
                            </div>
                        ) : (
                            <div className="flex flex-col items-center justify-center py-6 text-center">
                                <div className="w-16 h-16 bg-emerald-600/10 rounded-full flex items-center justify-center mb-4 border border-emerald-500/20">
                                    <ShieldCheck className="text-emerald-500" size={32} />
                                </div>
                                <p className="text-xs text-[var(--text-primary)] font-bold italic">
                                    {isVi ? 'Trạng thái ổn định' : 'Peak Performance State'}
                                </p>
                                <p className="text-[10px] text-[var(--text-muted)] mt-1 uppercase tracking-widest">
                                    {isVi ? 'Tiếp tục theo kế hoạch' : 'Follow the plan'}
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Smart Insights & Weekly Summary */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* AI Insights Card */}
                <div className="glass-card p-8 rounded-3xl border border-[var(--glass-border)] bg-[var(--bg-surface)]">
                    <div className="flex items-center justify-between mb-8">
                        <div className="flex items-center gap-3">
                            <Zap className="text-indigo-400" size={20} />
                            <h3 className="font-black text-sm text-[var(--text-primary)] uppercase tracking-widest italic">{isVi ? 'THỐNG KÊ CHIẾN THUẬT (7D)' : 'TACTICAL INSIGHTS (7D)'}</h3>
                        </div>
                    </div>

                    {insights ? (
                        <div className="space-y-6">
                            <div className="p-6 bg-indigo-600/5 rounded-2xl border border-indigo-500/10">
                                <p className="text-xs text-[var(--text-secondary)] mb-2 font-black uppercase tracking-widest flex items-center gap-2">
                                    <MessageSquare size={14} /> AI Recommendation
                                </p>
                                <p className="text-sm text-[var(--text-primary)] italic font-medium leading-relaxed">
                                    {insights.summary}
                                </p>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <InsightBox title={isVi ? 'SETUP HIỆU QUẢ' : 'BEST SETUPS'} items={insights.bestPerformers} color="emerald" />
                                <InsightBox title={isVi ? 'CẦN CẢI THIỆN' : 'NEEDS WORK'} items={insights.badPerformers} color="rose" />
                            </div>
                        </div>
                    ) : (
                        <div className="py-12 text-center">
                            <p className="text-xs text-[var(--text-muted)] italic">{isVi ? 'Chưa có đủ dữ liệu để phân tích insights.' : 'Not enough data for AI insights yet.'}</p>
                        </div>
                    )}
                </div>

                {/* Performance Analytics Snapshot */}
                <div className="glass-card p-8 rounded-3xl border border-[var(--glass-border)] bg-[var(--bg-surface)] relative overflow-hidden">
                    <div className="flex items-center gap-3 mb-6">
                        <BarChart3 className="text-purple-400" size={20} />
                        <h3 className="font-black text-sm text-[var(--text-primary)] uppercase tracking-widest italic">{isVi ? 'HIỆU SUẤT TỔNG THỂ' : 'OVERALL PERFORMANCE'}</h3>
                    </div>

                    <div className="space-y-6">
                        <div className="grid grid-cols-2 gap-6">
                            <div>
                                <p className="text-[10px] text-[var(--text-muted)] font-black uppercase tracking-widest mb-1">Weekly PnL</p>
                                <p className={`text-2xl font-mono font-black ${insights?.totalPnl >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                                    ${insights?.totalPnl || '0.00'}
                                </p>
                            </div>
                            <div>
                                <p className="text-[10px] text-[var(--text-muted)] font-black uppercase tracking-widest mb-1">Weekly Win Rate</p>
                                <p className="text-2xl font-mono font-black text-indigo-400">
                                    {insights?.winRate || '0'}%
                                </p>
                            </div>
                        </div>

                        <div className="pt-4 border-t border-[var(--glass-border)] mt-4">
                            <button className="w-full py-4 bg-white/5 hover:bg-white/10 text-[var(--text-primary)] rounded-2xl text-[10px] font-black uppercase tracking-[0.3em] transition-all flex items-center justify-center gap-2 border border-white/5 group">
                                {isVi ? 'XEM CHI TIẾT BÁO CÁO' : 'VIEW FULL ANALYTICS'}
                                <ChevronRight className="group-hover:translate-x-1 transition-transform" size={14} />
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

// Internal Components
function StatItem({ icon: Icon, label, value, color }) {
    const colors = {
        emerald: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
        rose: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
        indigo: 'text-indigo-400 bg-indigo-400/10 border-indigo-500/20',
        amber: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
        slate: 'text-slate-400 bg-slate-500/5 border-slate-500/10'
    };

    return (
        <div className={`p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--glass-border)] hover:border-${color}-500/30 transition-all group`}>
            <div className={`p-2 w-fit rounded-lg mb-3 ${colors[color].split(' ').slice(1).join(' ')}`}>
                <Icon size={16} className={colors[color].split(' ')[0]} />
            </div>
            <p className="text-[9px] font-black text-[var(--text-muted)] uppercase tracking-widest mb-1">{label}</p>
            <p className={`text-lg font-mono font-black ${colors[color].split(' ')[0]}`}>{value}</p>
        </div>
    );
}

function InsightBox({ title, items, color }) {
    const colorClass = color === 'emerald' ? 'text-emerald-500' : 'text-rose-500';
    return (
        <div className="space-y-3">
            <p className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-widest">{title}</p>
            <div className="flex flex-wrap gap-2">
                {items?.length > 0 ? items.slice(0, 3).map((item, i) => (
                    <span key={i} className={`px-3 py-1 bg-[var(--bg-surface)] border border-[var(--glass-border)] rounded-full text-[10px] font-mono font-bold ${colorClass}`}>
                        #{item}
                    </span>
                )) : <span className="text-[10px] text-[var(--text-muted)] italic">N/A</span>}
            </div>
        </div>
    );
}

function ShieldCheck(props) {
    return (
        <svg
            {...props}
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" />
            <path d="m9 12 2 2 4-4" />
        </svg>
    );
}

function SessionTimer({ startTime, status, defaultText }) {
    const [time, setTime] = useState('00:00:00');

    useEffect(() => {
        if (status !== 'ACTIVE' || !startTime) return;

        const update = () => {
            const start = new Date(startTime).getTime();
            const now = Date.now();
            const diff = now - start;
            const h = Math.floor(diff / 3600000).toString().padStart(2, '0');
            const m = Math.floor((diff % 3600000) / 60000).toString().padStart(2, '0');
            const s = Math.floor((diff % 60000) / 1000).toString().padStart(2, '0');
            setTime(`${h}:${m}:${s}`);
        };

        update();
        const interval = setInterval(update, 1000);
        return () => clearInterval(interval);
    }, [startTime, status]);

    if (status !== 'ACTIVE') return defaultText;
    return time;
}

export default AISessionDashboard;
