import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    ShieldAlert,
    Sparkles,
    RefreshCw,
    TrendingDown,
    TrendingUp,
    AlertTriangle,
    CheckCircle,
    Brain,
    Target,
    Activity,
    Zap,
    Info,
    XCircle,
    Cpu,
    ShieldCheck,
    Radar,
    Crosshair,
    Eye,
    Award,
    Terminal,
    ChevronRight,
    Clock,
    Shield,
    Database,
    Layout
} from 'lucide-react';
import { analyzeRisk } from '../../lib/riskAnalysisEngine';
import { omnipotentLocalAI } from '../../lib/tradeBrain';
import evolutionService from '../../lib/evolutionService';
import { newsService } from '../../lib/newsService';
import { formatPercent, formatNumber } from '../../lib/formatters';
import GeminiChat from './GeminiChat.jsx';
import { MessageSquare, Eraser } from 'lucide-react';


export default function AIRiskAnalysis({ trades, language = 'vi', accountBalance = 1000, mode = 'full' }) {
    const [analysisResult, setAnalysisResult] = useState(null);
    const [engineMode, setEngineMode] = useState('brain');
    const [isThinking, setIsThinking] = useState(false);
    const [llmResponse, setLlmResponse] = useState('');
    const [evoConfig, setEvoConfig] = useState(evolutionService.getConfig());
    const [selectedAsset, setSelectedAsset] = useState('ALL');
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [chatContext, setChatContext] = useState('');


    const isVi = language === 'vi';

    useEffect(() => {
        if (trades && trades.length > 0) {
            const result = analyzeRisk(trades, { language, accountBalance });
            setAnalysisResult(result);
            // Auto-trigger detailed analysis if in compact mode or on specific conditions
            if (mode === 'compact') {
                askLLM();
            }
        }
        setEvoConfig(evolutionService.getConfig());
    }, [trades, language, accountBalance]);

    const askLLM = async () => {
        setIsThinking(true);
        setLlmResponse('');

        try {
            // Fetch live high-impact news
            const liveNews = await newsService.fetchHighImpactNews();

            const filteredByAsset = selectedAsset === 'ALL'
                ? trades
                : trades.filter(t => (t.symbol?.split('/')[0] || t.symbol || '').includes(selectedAsset));

            // Run full risk analysis first to get objects for LLM
            const analysis = analyzeRisk(filteredByAsset, { language, accountBalance });

            const result = omnipotentLocalAI(filteredByAsset, 'risk', {
                balance: accountBalance,
                asset: selectedAsset === 'ALL' ? 'Portfolio' : selectedAsset,
                news: liveNews,
                analysis: analysis.analysis,
                language
            });

            if (result.success) setLlmResponse(result.report);
        } catch (error) {
            console.error('Risk Analysis Error:', error);
        } finally {
            setIsThinking(false);
        }
    };

    const openChat = () => {
        const contextStr = analysisResult ?
            `User Trading Stats: WinRate ${formatPercent(stats?.winRate || 0)}, Ruin Prob ${analysisResult?.analysis?.ruinProb.toFixed(1)}%, Kelly Risk ${(analysisResult?.analysis?.kelly * 100).toFixed(1)}%. Current Drawdown: ${analysisResult?.analysis?.drawdown?.maxDrawdownPercent.toFixed(1)}%. Asset analyzed: ${selectedAsset}.` :
            'User has no trading data yet.';
        setChatContext(contextStr);
        setIsChatOpen(true);
    };


    const risk = analysisResult?.analysis?.overtrading?.level === 'high'
        ? { color: 'rose', label: isVi ? 'NGUY HIỂM' : 'DANGER' }
        : { color: 'indigo', label: isVi ? 'ỔN ĐỊNH' : 'STABLE' };
    const stats = analysisResult?.analysis?.coreStats;

    if (mode === 'compact') {
        return (
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="glass-card p-6 rounded-3xl border border-[var(--glass-border)] bg-[var(--bg-card)]/50 shadow-xl overflow-hidden relative">
                <div className="absolute top-0 right-0 p-4 opacity-5"><ShieldCheck size={48} className="text-indigo-400" /></div>
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-indigo-600 rounded-lg"><Activity size={16} className="text-white" /></div>
                        <h4 className="text-[10px] font-black text-[var(--text-primary)] uppercase tracking-widest">{isVi ? 'Phân tích Thiên tri' : 'Intelligence HUD'}</h4>
                    </div>
                    <span className={`text-[8px] font-black px-2 py-0.5 rounded uppercase ${analysisResult?.analysis?.overtrading?.level === 'high' ? 'bg-rose-500/20 text-rose-400' : 'bg-emerald-500/20 text-emerald-400'}`}>
                        {risk.label}
                    </span>
                </div>

                <div className="space-y-4">
                    <div className="flex justify-between items-center text-[10px] font-bold">
                        <span className="text-[var(--text-secondary)] uppercase">{isVi ? 'Độ chính xác' : 'Precision'}</span>
                        <span className="text-[var(--text-primary)]">{formatPercent(stats?.winRate || 0)}</span>
                    </div>
                    <div className="flex justify-between items-center text-[10px] font-bold">
                        <span className="text-[var(--text-secondary)] uppercase">{isVi ? 'Xác suất cháy' : 'Ruin Prob'}</span>
                        <span className={analysisResult?.analysis?.ruinProb > 10 ? 'text-rose-400' : 'text-emerald-400'}>{analysisResult?.analysis?.ruinProb.toFixed(1) || 0}%</span>
                    </div>
                    <div className="flex justify-between items-center text-[10px] font-bold">
                        <span className="text-[var(--text-secondary)] uppercase">{isVi ? 'Rủi ro Kelly' : 'Kelly Risk'}</span>
                        <span className="text-indigo-400 italic">{(analysisResult?.analysis?.kelly * 100).toFixed(1) || 0}%</span>
                    </div>

                    <button
                        onClick={openChat}
                        className="w-full mt-2 py-2.5 rounded-xl text-[9px] font-black uppercase tracking-widest flex items-center justify-center gap-2 bg-indigo-600/10 text-indigo-400 border border-indigo-500/20 hover:bg-indigo-600 hover:text-white transition-all shadow-lg shadow-indigo-600/10"
                    >
                        <MessageSquare size={12} /> {isVi ? 'Chat với Prophet GPT' : 'Chat with ProphetGPT'}
                    </button>
                </div>


                <AnimatePresence>
                    {isThinking && (
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-4 pt-4 border-t border-[var(--glass-border)] flex items-center gap-3">
                            <RefreshCw size={12} className="text-indigo-500 animate-spin" />
                            <span className="text-[8px] font-black text-indigo-400 uppercase tracking-widest animate-pulse">{isVi ? 'Đang giải mã...' : 'Decoding...'}</span>
                        </motion.div>
                    )}
                </AnimatePresence>
            </motion.div>
        );
    }

    return (
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
            <div className="group relative glass-card p-10 rounded-[3.5rem] overflow-hidden shadow-2xl">
                <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-[var(--primary)]/[0.03] blur-[120px] rounded-full pointer-events-none" />

                <div className="relative flex flex-col md:flex-row justify-between items-start md:items-center gap-10 mb-14">
                    <div className="flex items-center gap-6">
                        <div className={`p-5 rounded-2xl bg-gradient-to-br from-[var(--primary)] to-[var(--accent)] shadow-xl ring-2 ring-[var(--glass-border)]`}>
                            <ShieldCheck className="text-white" size={38} />
                        </div>
                        <div>
                            <h3 className="text-3xl font-black text-[var(--text-primary)] tracking-tighter uppercase italic flex items-center gap-4">
                                {isVi ? 'Quản trị Rủi ro' : 'Risk Management'}
                                <span className="text-[10px] bg-[var(--bg-surface)] px-3 py-1 rounded-full text-[var(--text-primary)] font-mono not-italic tracking-widest shadow-lg uppercase border border-[var(--glass-border)]">
                                    {isVi ? 'GIAO THỨC v23.0' : 'PROTOCOL v23.0'}
                                </span>
                            </h3>
                            <div className="flex items-center gap-3 mt-2">
                                <span className={`text-[9px] font-black px-2.5 py-1 rounded-lg uppercase tracking-wider border ${risk.color === 'rose' ? 'bg-[var(--danger)]/10 text-[var(--danger)] border-[var(--danger)]/20' : 'bg-[var(--success)]/10 text-[var(--success)] border-[var(--success)]/20'}`}>
                                    {risk.label}
                                </span>
                                <div className="flex items-center gap-2 px-3 py-1 bg-[var(--glass-border)] rounded-full border border-[var(--glass-border)]">
                                    <ShieldCheck size={10} className="text-[var(--accent)]" />
                                    <span className="text-[8px] font-black text-[var(--accent)] uppercase tracking-widest">
                                        {isVi ? 'Bộ não Neural IQ v23.0' : 'Neural IQ Engine v23.0'}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="flex bg-[var(--bg-surface)] rounded-2xl p-1.5 border border-[var(--glass-border)]">
                        <button onClick={() => setEngineMode('brain')} className={`px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 ${engineMode === 'brain' ? 'bg-indigo-600 text-white shadow-lg' : 'text-[var(--text-secondary)]'}`}>
                            <Eye size={12} /> {isVi ? 'Trí tuệ' : 'Intelligence'}
                        </button>
                        <button onClick={() => setEngineMode('radar')} className={`px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 ${engineMode === 'radar' ? 'bg-indigo-600 text-white shadow-lg' : 'text-[var(--text-secondary)]'}`}>
                            <Radar size={12} /> {isVi ? 'Radar Rủi ro' : 'Risk HUD'}
                        </button>
                        <button onClick={openChat} className="px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 text-indigo-400 hover:bg-indigo-500/10 transition-all border border-indigo-500/20">
                            <MessageSquare size={12} /> {isVi ? 'Chat với AI' : 'Chat with AI'}
                        </button>
                    </div>
                </div>


                {engineMode === 'brain' && (
                    <div className="mb-14">
                        <AnimatePresence mode="wait">
                            {llmResponse ? (
                                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-1 rounded-[2.5rem] bg-gradient-to-br from-[var(--primary)]/20 to-[var(--bg-card)]">
                                    <div className="p-10 bg-[var(--bg-card)] rounded-[2.3rem] border border-[var(--glass-border)] overflow-hidden relative">
                                        <div className="flex items-center gap-3 mb-8 border-b border-[var(--glass-border)] pb-4">
                                            <Brain size={18} className="text-[var(--primary)] animate-pulse" />
                                            <span className="text-[10px] font-black tracking-widest text-[var(--text-secondary)] uppercase italic">
                                                {isVi ? 'Toán học rủi ro Định chế v23.0' : 'Institutional Risk Math v23.0'}
                                            </span>
                                        </div>
                                        <div className="text-sm text-[var(--text-secondary)] space-y-6 leading-relaxed font-bold">
                                            {llmResponse.split('\n').map((line, i) => {
                                                if (line.startsWith('# ')) return <h1 key={i} className="text-3xl font-black text-[var(--text-primary)] mt-10 tracking-tighter uppercase italic">{line.replace('# ', '')}</h1>;
                                                if (line.startsWith('## ')) return <h2 key={i} className="text-2xl font-black text-[var(--text-primary)] mt-8 tracking-tighter uppercase italic bg-clip-text text-transparent bg-gradient-to-r from-[var(--text-primary)] to-[var(--text-secondary)]">{line.replace('## ', '')}</h2>;
                                                if (line.startsWith('### ')) return <h3 key={i} className="text-[10px] font-black text-[var(--primary)] mt-10 border-l-2 border-[var(--primary)] pl-4 tracking-[0.3em] uppercase">{line.replace('### ', '')}</h3>;
                                                if (line.startsWith('> ')) return <blockquote key={i} className="p-8 bg-[var(--primary)]/10 rounded-[2rem] text-xs font-mono text-[var(--primary)] border border-[var(--glass-border)] italic my-6 shadow-inner">{line.replace('> ', '')}</blockquote>;

                                                if (line.startsWith('|')) {
                                                    if (line.includes('---')) return null;
                                                    const cells = line.split('|').filter(c => c.trim().length > 0);
                                                    const isHeader = i === llmResponse.split('\n').findIndex(l => l.startsWith('|'));
                                                    return (
                                                        <div key={i} className={`grid grid-cols-${cells.length} gap-4 p-4 border-b border-[var(--glass-border)] ${isHeader ? 'bg-[var(--glass-border)] text-[var(--text-primary)]' : 'text-[var(--text-secondary)]'}`}>
                                                            {cells.map((cell, j) => (
                                                                <div key={j} className={`text-[10px] uppercase tracking-wider ${isHeader ? 'font-black' : 'font-bold'}`}>
                                                                    {cell.trim().split('**').map((p, k) => k % 2 === 1 ? <span key={k} className="text-[var(--primary)] font-bold">{p}</span> : p)}
                                                                </div>
                                                            ))}
                                                        </div>
                                                    );
                                                }

                                                if (line.startsWith('* ')) {
                                                    return (
                                                        <motion.div key={i} className="flex gap-2 pl-2">
                                                            <div className="w-1 h-1 bg-[var(--primary)] rounded-full mt-2 shrink-0" />
                                                            <p className="text-xs text-[var(--text-secondary)] font-bold">{line.replace('* ', '').split('**').map((p, j) => j % 2 === 1 ? <span key={j} className="text-[var(--text-primary)] font-black">{p}</span> : p)}</p>
                                                        </motion.div>
                                                    );
                                                }
                                                if (line.includes('**')) {
                                                    const pts = line.split('**');
                                                    return <p key={i} className="font-bold">{pts.map((p, j) => j % 2 === 1 ? <span key={j} className="text-[var(--primary)] font-black">{p}</span> : p)}</p>;
                                                }
                                                if (!line.trim()) return <div key={i} className="h-4" />;
                                                return <p key={i} className="font-bold">{line}</p>;
                                            })}
                                        </div>
                                    </div>
                                </motion.div>
                            ) : (
                                <div className="space-y-10">
                                    <div className="flex flex-col items-center gap-6 relative z-50">
                                        <p className="text-[10px] font-black text-[var(--primary)] uppercase tracking-[0.4em]">{isVi ? 'CHỌN TÀI SẢN PHÂN TÍCH RỦI RO' : 'SELECT RISK ASSET FOCUS'}</p>
                                        <div className="flex bg-[var(--bg-card)] p-1.5 rounded-2xl border border-[var(--glass-border)] shadow-inner">
                                            {['ALL', 'BTC', 'XAU'].map(a => (
                                                <button
                                                    key={a}
                                                    type="button"
                                                    onClick={(e) => { e.stopPropagation(); setSelectedAsset(a); }}
                                                    className={`px-8 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all cursor-pointer relative z-50 ${selectedAsset === a ? 'bg-[var(--primary)] text-white shadow-xl' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}
                                                >
                                                    {a}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <button onClick={askLLM} disabled={isThinking} className="w-full py-20 border-2 border-dashed border-[var(--glass-border)] rounded-[3rem] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] transition-all group flex flex-col items-center justify-center gap-4">
                                        {isThinking ? <RefreshCw size={48} className="text-[var(--primary)] animate-spin" /> : <Eye size={48} className="text-[var(--text-muted)] group-hover:text-[var(--primary)] transition-colors" />}
                                        <p className="text-[11px] font-black text-[var(--text-secondary)] group-hover:text-[var(--primary)] uppercase tracking-[0.5em] transition-colors">{isVi ? `KHỞI CHẠY QUÉT RỦI RO: ${selectedAsset}` : `INITIATE RISK SCAN: ${selectedAsset}`}</p>
                                    </button>
                                </div>
                            )}
                        </AnimatePresence>
                    </div>
                )}
                {engineMode === 'radar' && analysisResult?.analysis && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-14 grid grid-cols-1 lg:grid-cols-2 gap-10">
                        {/* Psychological Heatmap */}
                        <div className="p-8 bg-[var(--bg-surface)] rounded-[2.5rem] border border-[var(--glass-border)] relative overflow-hidden">
                            <span className="text-[8px] font-black text-[var(--text-muted)] uppercase tracking-[0.3em] block mb-6 italic">
                                {isVi ? 'Bản đồ nhiệt tâm lý' : 'Psychological Heatmap'}
                            </span>
                            <div className="flex items-end gap-3 h-32">
                                {analysisResult.analysis.psychology.length > 0 ? (
                                    <div className="w-full flex flex-col justify-center items-center h-full gap-4">
                                        <AlertTriangle size={32} className="text-rose-500 animate-bounce" />
                                        <p className="text-[10px] text-rose-400 font-black tracking-widest uppercase">
                                            {isVi ? 'Phát hiện bẫy tâm lý' : 'Traps Detected'}
                                        </p>
                                    </div>
                                ) : (
                                    <div className="w-full flex flex-col justify-center items-center h-full gap-4 text-center">
                                        <CheckCircle size={32} className="text-emerald-500" />
                                        <p className="text-[10px] text-emerald-400 font-black tracking-widest uppercase italic">
                                            {isVi ? 'Trạng thái: Bình tĩnh' : 'Emotional State: Calm'}
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Ruin Probability & Kelly */}
                        <div className="p-8 bg-[var(--bg-surface)] rounded-[2.5rem] border border-[var(--glass-border)]">
                            <span className="text-[8px] font-black text-[var(--text-muted)] uppercase tracking-[0.3em] block mb-6 italic">
                                {isVi ? 'Radar sinh tồn tài khoản' : 'Account Survival HUD'}
                            </span>
                            <div className="space-y-6">
                                <div>
                                    <div className="flex justify-between text-[10px] font-black uppercase mb-2">
                                        <span className="text-[var(--text-secondary)]">
                                            {isVi ? 'Xác suất cháy (50% DD)' : 'Ruin Probability (50% DD)'}
                                        </span>
                                        <span className={analysisResult.analysis.ruinProb > 10 ? 'text-rose-500' : 'text-emerald-400'}>{analysisResult.analysis.ruinProb.toFixed(1)}%</span>
                                    </div>
                                    <div className="h-2 bg-[var(--bg-card)] rounded-full overflow-hidden">
                                        <motion.div
                                            initial={{ width: 0 }}
                                            animate={{ width: `${analysisResult.analysis.ruinProb}%` }}
                                            className={`h-full ${analysisResult.analysis.ruinProb > 10 ? 'bg-rose-600' : 'bg-emerald-500'}`}
                                        />
                                    </div>
                                </div>
                                <div>
                                    <div className="flex justify-between text-[10px] font-black uppercase mb-2">
                                        <span className="text-[var(--text-secondary)]">
                                            {isVi ? 'Rủi ro tối ưu (Kelly)' : 'Kelly Optimized Risk'}
                                        </span>
                                        <span className="text-indigo-400">{(analysisResult.analysis.kelly * 100).toFixed(2)}%</span>
                                    </div>
                                    <div className="flex gap-1 h-3">
                                        {Array(10).fill(0).map((_, i) => (
                                            <div key={i} className={`flex-1 rounded-sm ${i < (analysisResult.analysis.kelly * 100 * 2) ? 'bg-indigo-500' : 'bg-[var(--glass-border)]'}`} />
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Recovery Roadmap */}
                        {analysisResult.analysis.drawdown.maxDrawdownPercent > 5 && (
                            <div className="lg:col-span-2 p-8 bg-indigo-500/10 rounded-[2.5rem] border border-indigo-500/20">
                                <span className="text-[8px] font-black text-indigo-400 uppercase tracking-[0.3em] block mb-6">
                                    {isVi ? 'Lộ trình phục hồi Drawdown' : 'Drawdown Recovery Roadmap'}
                                </span>
                                <div className="flex items-center gap-4">
                                    <div className="flex-1 h-1 bg-[var(--glass-border)] rounded-full relative">
                                        <div className="absolute top-1/2 left-0 -translate-y-1/2 w-4 h-4 bg-indigo-600 rounded-full shadow-lg shadow-indigo-600/50" />
                                        <div className="absolute top-1/2 right-0 -translate-y-1/2 w-4 h-4 bg-[var(--text-muted)] rounded-full" />
                                    </div>
                                    <span className="text-[10px] text-indigo-300 font-bold uppercase">Phần 1: Chặn đứng rò rỉ (Reduce size to 0.25%)</span>
                                </div>
                            </div>
                        )}
                    </motion.div>
                )}

                {stats && (
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                        {[
                            { icon: <Activity className="text-[var(--text-muted)]" />, val: stats.totalTrades, label: isVi ? 'TỔNG SỐ LỆNH' : 'TOTAL MISSIONS' },
                            { icon: <Target className={stats.winRate >= 50 ? 'text-emerald-500' : 'text-rose-600'} />, val: formatPercent(stats.winRate), label: isVi ? 'ĐỘ CHÍNH XÁC' : 'PRECISION' },
                            { icon: <ShieldAlert className="text-rose-600" />, val: risk.label, label: isVi ? 'GIAO THỨC' : 'PROTOCOL' },
                            { icon: <Cpu className="text-indigo-600" />, val: formatNumber(stats.profitFactor), label: isVi ? 'CHỈ SỐ' : 'INDEX' }
                        ].map((s, i) => (
                            <div key={i} className="bg-[var(--bg-card)]/80 p-8 rounded-3xl border border-[var(--glass-border)] text-center group/h hover:border-indigo-600/20 transition-all shadow-xl">
                                <div className="flex justify-center mb-4 group-hover/h:scale-110 transition-transform">{s.icon}</div>
                                <p className="text-2xl font-black text-[var(--text-primary)] tracking-tighter mb-1">{s.val}</p>
                                <p className="text-[9px] font-black text-[var(--text-secondary)] uppercase tracking-[0.3em]">{s.label}</p>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <GeminiChat
                isOpen={isChatOpen}
                onClose={() => setIsChatOpen(false)}
                context={chatContext}
                initialMessage={isVi ? "Hãy phân tích rủi ro của tôi." : "Analyze my risk profile."}
            />
        </motion.div>
    );
}

