import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Target,
    Radar,
    TrendingUp,
    TrendingDown,
    AlertTriangle,
    CheckCircle,
    Calendar,
    Clock,
    Lightbulb,
    BarChart3,
    Zap,
    Brain,
    RefreshCw,
    Activity,
    Cpu,
    ShieldCheck,
    Crosshair,
    Terminal,
    Eye,
    Award,
    Play,
    History as HistoryIcon,
    ChevronRight,
    Search,
    Sun,
    Sunrise,
    Moon,
    MessageSquare
} from 'lucide-react';
import { analyzeRisk, analyzeByHour, analyzeByDayOfWeek } from '../../lib/riskAnalysisEngine';
import { omnipotentLocalAI } from '../../lib/tradeBrain';
import evolutionService from '../../lib/evolutionService';
import okxService from '../../lib/marketService';
import GeminiChat from './GeminiChat';


export default function AIBacktestAnalysis({ trades, rules = {}, language = 'vi' }) {
    const [analysisResult, setAnalysisResult] = useState(null);
    const [habits, setHabits] = useState(null);
    const [isThinking, setIsThinking] = useState(false);
    const [llmResponse, setLlmResponse] = useState('');
    const [isLearned, setIsLearned] = useState(false);
    const [isHistorical, setIsHistorical] = useState(false);
    const [historicalTime, setHistoricalTime] = useState(new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16));
    const [backtestProgress, setBacktestProgress] = useState(0);
    const [selectedAsset, setSelectedAsset] = useState('ALL');
    const [backtestDuration, setBacktestDuration] = useState('7d');
    const [startDate, setStartDate] = useState(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]);
    const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
    const [timeframe, setTimeframe] = useState('15m'); // v23.0: Added timeframe selection
    const [stats, setStats] = useState({ win: 0, loss: 0 });
    const [isSimMode, setIsSimMode] = useState(false);
    const [simResults, setSimResults] = useState([]);
    const [evoConfig, setEvoConfig] = useState(evolutionService.getConfig());
    const [isPlayback, setIsPlayback] = useState(false);
    const [playbackIndex, setPlaybackIndex] = useState(-1);
    const [playbackStats, setPlaybackStats] = useState({ win: 0, loss: 0 });
    const [sessionScores, setSessionScores] = useState({ morning: 0, afternoon: 0, evening: 0 });
    const [simDate, setSimDate] = useState("");
    const [uiSection, setUiSection] = useState('selection'); // 'selection', 'audit', 'simulation'
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [chatContext, setChatContext] = useState('');


    const isVi = language === 'vi';

    useEffect(() => {
        if (trades && trades.length >= 5) {
            const result = analyzeRisk(trades, { language });
            setAnalysisResult(result);
        }
        setEvoConfig(evolutionService.getConfig());
    }, [trades, language]);

    const runNeuralSimulation = async () => {
        if (selectedAsset === 'ALL') return alert(isVi ? 'Vui lòng chọn một tài sản cụ thể.' : 'Please select a specific asset.');

        setIsThinking(true);
        setLlmResponse('');
        setSimResults([]);
        setPlaybackIndex(-1);
        setIsPlayback(true);
        setPlaybackStats({ win: 0, loss: 0 });
        setSessionScores({ morning: 0, afternoon: 0, evening: 0 });
        setBacktestProgress(10);

        try {
            // v19.0: Calculate timestamps from selected dates
            const startTs = new Date(startDate).getTime();
            const endTs = new Date(endDate + 'T23:59:59').getTime();

            if (startTs >= endTs) {
                throw new Error(isVi ? 'Ngày bắt đầu phải trước ngày kết thúc.' : 'Start date must be before end date.');
            }

            setBacktestProgress(20);

            // v19.0: Fetch with absolute range
            // v23.0: Use selected timeframe
            let candleData = [];
            try {
                candleData = await okxService.fetchLargeCandleRange(
                    selectedAsset,
                    timeframe,
                    { startTs, endTs },
                    (p) => setBacktestProgress(30 + Math.floor(p * 0.4))
                );
            } catch (fetchError) {
                // Specific error handling for missing data
                if (fetchError.message.includes('No data') || fetchError.message.includes('Data too thin')) {
                    throw new Error(isVi
                        ? `Không có dữ liệu ${timeframe} cho khoảng thời gian này. Vui lòng thử khung H1 hoặc H4.`
                        : `No ${timeframe} data available for this range. Please try 1H or 4H timeframe.`
                    );
                }
                throw fetchError;
            }

            if (!candleData || candleData.length === 0) {
                throw new Error(isVi ? 'Không thể tải dữ liệu nến từ OKX.' : 'Failed to fetch candle data from OKX.');
            }

            // v19.3: Estimate expected length correctly based on timeframe
            const candlesPerDay = timeframe === '15m' ? 96 : (timeframe === '1H' ? 24 : (timeframe === '4H' ? 6 : 1));
            const expectedDays = Math.ceil((endTs - startTs) / (24 * 60 * 60 * 1000));
            const expectedLen = expectedDays * candlesPerDay;

            if (candleData.length < expectedLen * 0.8) {
                console.log(`Using partial data: got ${candleData.length}, expected ~${expectedLen}`);
            } else {
                console.log(`v19.4: Smart Cache Sync Complete. Data efficiency optimized.`);
            }

            setBacktestProgress(70);

            const result = omnipotentLocalAI(null, 'simulation', {
                candleData,
                asset: selectedAsset,
                language
            });

            if (result && result.success) {
                setLlmResponse(result.report);
                const tradesData = result.simulatedTrades || [];

                if (tradesData.length === 0) {
                    throw new Error(isVi ? 'AI không tìm thấy cơ hội nào trong khoảng thời gian này.' : 'AI found no trading opportunities in this period.');
                }

                for (let i = 0; i < tradesData.length; i++) {
                    await new Promise(resolve => setTimeout(resolve, 300));
                    setPlaybackIndex(i);
                    setSimResults(prev => [...prev, tradesData[i]]);
                    setSimDate(tradesData[i].date);

                    setPlaybackStats(prev => ({
                        win: prev.win + (tradesData[i].result === 'WIN' ? 1 : 0),
                        loss: prev.loss + (tradesData[i].result === 'LOSS' ? 1 : 0)
                    }));

                    setSessionScores(prev => ({
                        ...prev,
                        [tradesData[i].session]: prev[tradesData[i].session] + (tradesData[i].result === 'WIN' ? 1 : -1)
                    }));

                    setEvoConfig(prev => ({
                        ...prev,
                        tradesProcessed: prev.tradesProcessed + 1,
                        level: Math.floor((prev.tradesProcessed + 1) / 15) + 1
                    }));
                }

                const finalConfig = evolutionService.evolveFromSimulation(tradesData, result.insights);
                setEvoConfig(finalConfig);
            } else {
                throw new Error(result?.message || (isVi ? 'Lỗi logic khi chạy mô phỏng AI.' : 'AI logic error during simulation.'));
            }
        } catch (err) {
            console.error('Simulation Error:', err);
            alert(`${isVi ? 'LỖI MÔ PHỎNG:' : 'SIMULATION ERROR:'} ${err.message}`);
        } finally {
            setIsThinking(false);
            setBacktestProgress(0);
            setIsPlayback(false);
        }
    };

    const askLLM = async () => {
        setIsThinking(true);
        setLlmResponse('');
        setSessionScores({ morning: 0, afternoon: 0, evening: 0 });

        // Calculate Session Scores from real trades
        if (trades && trades.length > 0) {
            const scores = { morning: 0, afternoon: 0, evening: 0 };
            trades.forEach(t => {
                const hour = new Date(t.date || t.openTime).getHours();
                let session = 'evening';
                if (hour >= 6 && hour < 14) session = 'morning';
                else if (hour >= 14 && hour < 20) session = 'afternoon';

                scores[session] += (t.result === 'WIN' || t.pnl > 0 ? 1 : -1);
            });
            setSessionScores(scores);
        }

        const result = omnipotentLocalAI(trades, 'backtest', { asset: selectedAsset, language });
        if (result.success) setLlmResponse(result.report);
        setIsThinking(false);
    };

    const openChat = () => {
        const contextStr = llmResponse ?
            `Analysis report for ${selectedAsset}: ${llmResponse.substring(0, 500)}...` :
            `User is looking at ${selectedAsset} backtest/audit section.`;
        setChatContext(contextStr);
        setIsChatOpen(true);
    };


    return (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-12">
            {/* Evolution HUD */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="p-8 bg-[var(--primary)]/10 border border-[var(--primary)]/20 rounded-[2.5rem] flex items-center gap-6">
                    <div className="w-16 h-16 bg-[var(--primary)] rounded-2xl flex items-center justify-center text-2xl font-black text-white shadow-xl shadow-indigo-500/20">
                        {evoConfig.level}
                    </div>
                    <div>
                        <p className="text-[10px] font-black text-[var(--primary)] uppercase tracking-widest">{isVi ? 'CẤP ĐỘ NEURAL' : 'NEURAL LEVEL'}</p>
                        <p className="text-xl font-black text-[var(--text-primary)] leading-tight">Prophet AI v23.0</p>
                    </div>
                </div>
                <div className="p-8 bg-[var(--bg-card)] border border-[var(--glass-border)] rounded-[2.5rem] flex items-center gap-6 md:col-span-2 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/5 blur-[50px] rounded-full" />
                    <div className="flex-1 space-y-3 relative z-10">
                        <div className="flex justify-between text-[10px] font-black uppercase tracking-widest">
                            <span className="text-[var(--text-muted)]">{isVi ? 'TIẾN HÓA TRÍ TUỆ' : 'INTELLIGENCE EVOLUTION'}</span>
                            <span className="text-cyan-500 animate-pulse">XP: {evoConfig.tradesProcessed * 15}</span>
                        </div>
                        <div className="h-2 bg-[var(--bg-surface)] rounded-full overflow-hidden">
                            <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${(evoConfig.tradesProcessed % 15) / 15 * 100}%` }}
                                className="h-full bg-cyan-500 shadow-[0_0_15px_rgba(6,182,212,0.8)]"
                            />
                        </div>
                    </div>
                </div>
            </div>

            {uiSection === 'selection' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-10 py-12 max-w-6xl mx-auto">
                    {/* AUDIT CARD */}
                    <motion.div
                        whileHover={{ scale: 1.02, y: -5 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => { setUiSection('audit'); setIsSimMode(false); }}
                        className="group relative p-1 rounded-[4rem] bg-gradient-to-br from-indigo-500/20 via-transparent to-[var(--bg-surface)] cursor-pointer overflow-hidden transition-all shadow-xl border border-[var(--glass-border)]"
                    >
                        <div className="absolute inset-0 bg-[var(--bg-card)]/90 rounded-[3.9rem]" />
                        <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-600/5 blur-[120px] rounded-full group-hover:bg-indigo-600/10 transition-colors" />

                        {/* Scanner Beam Effect */}
                        <motion.div
                            animate={{ y: [0, 400, 0] }}
                            transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
                            className="absolute inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-indigo-400/30 to-transparent z-10 opacity-0 group-hover:opacity-100"
                        />

                        <div className="relative z-20 p-12 space-y-10">
                            <div className="flex justify-between items-start">
                                <div className="w-20 h-20 bg-indigo-500/20 rounded-3xl flex items-center justify-center text-indigo-500 border border-indigo-500/30 shadow-[0_0_20px_rgba(99,102,241,0.2)]">
                                    <HistoryIcon size={40} />
                                </div>
                                <span className="px-4 py-1.5 rounded-full bg-[var(--bg-surface)] border border-indigo-500/30 text-[9px] font-black text-indigo-400 uppercase tracking-widest">
                                    Reality Audit
                                </span>
                            </div>

                            <div className="space-y-4">
                                <h3 className="text-4xl font-black text-[var(--text-primary)] italic uppercase tracking-tighter leading-none">
                                    {isVi ? 'ĐỐI SOÁT' : 'HISTORY'}<br />
                                    <span className="text-indigo-500">{isVi ? 'LỊCH SỬ' : 'AUDIT'}</span>
                                </h3>
                                <p className="text-[var(--text-secondary)] text-sm font-bold leading-relaxed max-w-[280px]">
                                    {isVi ? 'Phân tích nạp/rút và các lệnh thực tế từ sàn OKX để tìm kẽ hở tâm lý.' : 'Institutional analysis of your actual OKX execution to find psychological flaws.'}
                                </p>
                            </div>

                            <button className="w-full py-5 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-500 text-xs font-black uppercase tracking-[0.2em] group-hover:bg-indigo-600 group-hover:text-white transition-all flex items-center justify-center gap-3">
                                {isVi ? 'BẮT ĐẦU ĐỐI XOÁT' : 'START AUDIT'} <ChevronRight size={16} />
                            </button>
                        </div>
                    </motion.div>

                    {/* SIMULATION CARD */}
                    <motion.div
                        whileHover={{ scale: 1.02, y: -5 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => { setUiSection('simulation'); setIsSimMode(true); }}
                        className="group relative p-1 rounded-[4rem] bg-gradient-to-br from-cyan-500/20 via-transparent to-[var(--bg-surface)] cursor-pointer overflow-hidden transition-all shadow-xl border border-[var(--glass-border)]"
                    >
                        <div className="absolute inset-0 bg-[var(--bg-card)]/90 rounded-[3.9rem]" />
                        <div className="absolute top-0 right-0 w-80 h-80 bg-cyan-600/5 blur-[120px] rounded-full group-hover:bg-cyan-600/10 transition-colors" />

                        {/* Scanner Beam Effect */}
                        <motion.div
                            animate={{ y: [0, 400, 0] }}
                            transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
                            className="absolute inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-cyan-400/30 to-transparent z-10 opacity-0 group-hover:opacity-100"
                        />

                        <div className="relative z-20 p-12 space-y-10">
                            <div className="flex justify-between items-start">
                                <div className="w-20 h-20 bg-cyan-500/20 rounded-3xl flex items-center justify-center text-cyan-500 border border-cyan-500/30 shadow-[0_0_20px_rgba(6,182,212,0.2)]">
                                    <Zap size={40} />
                                </div>
                                <div className="flex flex-col items-end gap-1">
                                    <span className="px-4 py-1.5 rounded-full bg-[var(--bg-surface)] border border-cyan-500/30 text-[9px] font-black text-cyan-500 uppercase tracking-widest">
                                        MTF v23.0
                                    </span>
                                    <span className="text-[8px] font-black text-[var(--text-muted)] uppercase tracking-widest italic">Institutional</span>
                                </div>
                            </div>

                            <div className="space-y-4">
                                <h3 className="text-4xl font-black text-[var(--text-primary)] italic uppercase tracking-tighter leading-none">
                                    {isVi ? 'MÔ PHỎNG' : 'DEEP MTF'}<br />
                                    <span className="text-cyan-500">{isVi ? 'DEEP MTF' : 'SIMULATION'}</span>
                                </h3>
                                <p className="text-[var(--text-secondary)] text-sm font-bold leading-relaxed max-w-[280px]">
                                    {isVi ? 'Dùng AI nơ-ron đa khung rình điểm vào lệnh và tối ưu hóa phiên giao dịch.' : 'Prophet Neural MTF engine to find surgical entries and session probability.'}
                                </p>
                            </div>

                            <button className="w-full py-5 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-500 text-xs font-black uppercase tracking-[0.2em] group-hover:bg-cyan-600 group-hover:text-white transition-all flex items-center justify-center gap-3">
                                {isVi ? 'CHẠY MÔ PHỎNG AI' : 'LAUNCH AI SIM'} <ChevronRight size={16} />
                            </button>
                        </div>
                    </motion.div>
                </div>
            ) : (
                <div className="group relative glass-card p-12 rounded-[4rem] border border-[var(--glass-border)] bg-[var(--bg-card)] shadow-2xl overflow-hidden">
                    <button
                        onClick={() => { setUiSection('selection'); setLlmResponse(''); setSimResults([]); }}
                        className="absolute top-12 left-12 text-[10px] font-black text-[var(--text-muted)] uppercase tracking-widest hover:text-[var(--text-primary)] transition-colors flex items-center gap-2 z-50"
                    >
                        <ChevronRight className="rotate-180" size={12} /> {isVi ? 'Quay lại' : 'Back'}
                    </button>

                    <div className="relative flex flex-col md:flex-row justify-between items-start md:items-center gap-10 mb-12 mt-16 pb-12 border-b border-[var(--glass-border)]">
                        <div className="flex items-center gap-6">
                            <div className={`relative p-4 rounded-xl shadow-lg ${isSimMode ? 'bg-cyan-600' : 'bg-indigo-600'} border border-white/10`}>
                                {isSimMode ? <Zap className="text-white" size={28} /> : <Radar className="text-white" size={28} />}
                            </div>
                            <div>
                                <h3 className="text-2xl font-black text-[var(--text-primary)] tracking-tighter uppercase italic">
                                    {isSimMode ? (isVi ? 'Mô phỏng Deep MTF' : 'Deep MTF Simulation') : (isVi ? 'Đối soát Lịch sử' : 'Audit History')}
                                    <span className="ml-3 text-[8px] bg-[var(--bg-surface)] px-3 py-1 rounded-full text-indigo-400 font-mono not-italic tracking-widest border border-indigo-500/20">
                                        v23.0
                                    </span>
                                </h3>
                                <p className="text-[9px] text-[var(--text-secondary)] font-black uppercase tracking-widest mt-1">
                                    {isSimMode ? (isVi ? 'Kỷ luật Đa khung & Phân tích Phiên' : 'Institutional MTF & Session Mastery') : (isVi ? 'Nhận diện sai lầm thực tế' : 'Real-world Error Detection')}
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-4">
                            {/* Timeframe Selector */}
                            <div className="flex bg-[var(--bg-surface)] rounded-xl p-1 border border-[var(--glass-border)]">
                                {['15m', '1H', '4H', '1D'].map(tf => (
                                    <button
                                        key={tf}
                                        onClick={() => setTimeframe(tf)}
                                        className={`px-3 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${timeframe === tf ? (isSimMode ? 'bg-cyan-600' : 'bg-indigo-600') + ' text-white shadow-lg' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'}`}
                                    >
                                        {tf}
                                    </button>
                                ))}
                            </div>

                            <div className="flex bg-[var(--bg-surface)] rounded-xl p-1 border border-[var(--glass-border)]">
                                {['ALL', 'BTC', 'XAU'].map(a => (
                                    <button key={a} onClick={() => setSelectedAsset(a)} className={`px-6 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${selectedAsset === a ? (isSimMode ? 'bg-cyan-600' : 'bg-indigo-600') + ' text-white shadow-lg' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'}`}>{a}</button>
                                ))}
                            </div>


                            <button
                                onClick={openChat}
                                className="p-2 rounded-xl border border-indigo-500/30 text-indigo-500 hover:bg-indigo-500/10 transition-all flex items-center justify-center gap-2 px-4 text-[10px] font-black uppercase tracking-widest"
                            >
                                <MessageSquare size={16} /> {isVi ? 'Chat AI' : 'AI Chat'}
                            </button>
                        </div>
                    </div>


                    <AnimatePresence mode="wait">
                        {llmResponse ? (
                            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-1 rounded-[3.5rem] bg-gradient-to-br from-indigo-500/20 to-[var(--bg-surface)] shadow-2xl">
                                <div className="p-12 bg-[var(--bg-card)] rounded-[3.3rem] border border-[var(--glass-border)] overflow-hidden relative">
                                    {isPlayback && (
                                        <div className="absolute top-12 right-12 flex flex-col items-end gap-2 text-right">
                                            <div className="flex items-center gap-3 bg-cyan-600/20 px-4 py-2 rounded-full border border-cyan-500/30">
                                                <Activity size={14} className="text-cyan-400 animate-pulse" />
                                                <span className="text-[10px] font-black text-[var(--text-primary)] font-mono uppercase tracking-[0.2em]">{simDate}</span>
                                            </div>
                                            <p className="text-[9px] font-black text-[var(--text-muted)] uppercase tracking-widest">{isVi ? 'ĐANG PHÁT LẠI MÔ PHỎNG...' : 'PLAYING BACK SIMULATION...'}</p>
                                        </div>
                                    )}

                                    <div className="flex items-center gap-3 mb-8 border-b border-[var(--glass-border)] pb-4">
                                        <Sunrise size={18} className="text-indigo-400 animate-pulse" />
                                        <span className="text-[10px] font-black tracking-widest text-indigo-300 uppercase italic">
                                            {isVi ? 'BẬC THẦY GIAO DỊCH v23.0' : 'Session Mastery Engine v23.0'}
                                        </span>
                                    </div>

                                    <div className="text-sm text-[var(--text-secondary)] space-y-6 leading-relaxed font-bold tracking-tight">
                                        {llmResponse.split('\n').slice(0, 15).map((line, i) => {
                                            if (line.startsWith('# ')) return <h1 key={i} className="text-4xl font-black text-[var(--text-primary)] mt-8 mb-6 tracking-tighter uppercase italic">{line.replace('# ', '')}</h1>;
                                            if (line.startsWith('### ')) return <h3 key={i} className="text-[10px] font-black text-indigo-400 mt-10 border-l-4 border-indigo-600 pl-5 tracking-[0.4em] uppercase">{line.replace('### ', '')}</h3>;
                                            if (line.startsWith('> ')) return <blockquote key={i} className="p-8 bg-[var(--primary)]/10 rounded-[2rem] text-xs font-mono text-[var(--primary)] border border-[var(--glass-border)] italic my-6 shadow-sm">{line.replace('> ', '')}</blockquote>;
                                            return null;
                                        })}
                                    </div>

                                    {/* Session Mastery HUD */}
                                    <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
                                        {[
                                            { id: 'morning', label: isVi ? 'PHIÊN Á (ASIA)' : 'ASIA SESSION', icon: <Sunrise size={20} className="text-amber-400" /> },
                                            { id: 'afternoon', label: isVi ? 'PHIÊN ÂU (EURO)' : 'EURO SESSION', icon: <Sun size={20} className="text-indigo-400" /> },
                                            { id: 'evening', label: isVi ? 'PHIÊN MỸ (US)' : 'US SESSION', icon: <Moon size={20} className="text-rose-400" /> }
                                        ].map(sess => (
                                            <div key={sess.id} className="p-6 bg-[var(--bg-surface)] border border-[var(--glass-border)] rounded-[2rem] relative overflow-hidden group">
                                                <div className="flex justify-between items-start mb-4">
                                                    {sess.icon}
                                                    <span className={`text-[10px] font-black px-2 py-0.5 rounded ${sessionScores[sess.id] > 0 ? 'bg-emerald-500/20 text-emerald-400' : (sessionScores[sess.id] < 0 ? 'bg-rose-500/20 text-rose-400' : 'bg-[var(--bg-card)] text-[var(--text-muted)]')}`}>
                                                        {sessionScores[sess.id] > 0 ? 'OPTIMAL' : (sessionScores[sess.id] < 0 ? 'AVOID' : 'STABLE')}
                                                    </span>
                                                </div>
                                                <p className="text-[9px] font-black text-[var(--text-muted)] uppercase tracking-widest">{sess.label}</p>
                                                <div className="mt-2 flex items-baseline gap-2">
                                                    <span className="text-2xl font-black text-[var(--text-primary)]">{sessionScores[sess.id]}</span>
                                                    <span className="text-[10px] text-[var(--text-muted)]">Score</span>
                                                </div>
                                                <div className="absolute bottom-0 left-0 h-1 bg-gradient-to-r from-transparent via-indigo-500 to-transparent w-full opacity-0 group-hover:opacity-100 transition-opacity" />
                                            </div>
                                        ))}
                                    </div>

                                    {/* Simulated Trades Table */}
                                    {isSimMode && simResults.length > 0 && (
                                        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mt-12 p-8 bg-[var(--bg-card)] rounded-[3rem] border border-[var(--glass-border)]">
                                            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4 px-2">
                                                <div>
                                                    <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-indigo-400">
                                                        {isVi ? 'NHẬT KÝ BLIND TEST' : 'BLIND TEST LOG'}
                                                    </h4>
                                                    <p className="text-[8px] text-[var(--text-muted)] mt-1 uppercase font-bold tracking-widest">
                                                        {isVi ? `Dữ liệu nạp: ${new Date(startDate).toLocaleDateString()} đến ${new Date(endDate).toLocaleDateString()}` : `Data Pool: ${new Date(startDate).toLocaleDateString()} to ${new Date(endDate).toLocaleDateString()}`}
                                                    </p>
                                                </div>
                                                <span className="text-[10px] bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-4 py-1.5 rounded-full font-black">
                                                    {isVi ? `TỔNG CỘNG: ${simResults.length} LỆNH` : `TOTAL: ${simResults.length} TRADES`}
                                                </span>
                                            </div>
                                            <div className="max-h-[450px] overflow-y-auto custom-scrollbar pr-2">
                                                <table className="w-full text-left text-[10px] font-bold text-[var(--text-secondary)]">
                                                    <thead>
                                                        <tr className="border-b border-[var(--glass-border)]">
                                                            <th className="pb-4 uppercase tracking-widest">{isVi ? 'Giờ' : 'Time'}</th>
                                                            <th className="pb-4 uppercase tracking-widest">{isVi ? 'Khung' : 'TF'}</th>
                                                            <th className="pb-4 uppercase tracking-widest">{isVi ? 'Phiên' : 'Sess'}</th>
                                                            <th className="pb-4 uppercase tracking-widest">{isVi ? 'Vị thế' : 'Pos'}</th>
                                                            <th className="pb-4 uppercase tracking-widest">{isVi ? 'Kết quả' : 'Result'}</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="divide-y divide-[var(--glass-border)] font-mono">
                                                        {[...simResults].reverse().map((t, idx) => (
                                                            <motion.tr initial={{ x: -20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} key={idx} className="group/tr hover:bg-[var(--bg-hover)] transition-colors">
                                                                <td className="py-4 text-[var(--text-secondary)] whitespace-nowrap">
                                                                    <span className="text-[var(--text-primary)] mr-2">{t.date.split(',')[0]}</span>
                                                                    {t.date.split(' ')[1]}
                                                                </td>
                                                                <td className="py-4"><span className="text-[8px] bg-[var(--bg-surface)] px-1.5 py-0.5 rounded text-indigo-400 font-black">H4+H1+M15</span></td>
                                                                <td className="py-4">
                                                                    <span className={`px-2 py-0.5 rounded text-[8px] font-black border ${t.session === 'morning' ? 'border-amber-500/30 text-amber-400 bg-amber-500/10' :
                                                                        (t.session === 'afternoon' ? 'border-indigo-500/30 text-indigo-400 bg-indigo-500/10' : 'border-rose-500/30 text-rose-400 bg-rose-500/10')
                                                                        }`}>
                                                                        {t.session === 'morning' ? (isVi ? 'Á' : 'ASIA') : (t.session === 'afternoon' ? (isVi ? 'ÂU' : 'EURO') : (isVi ? 'MỸ' : 'US'))}
                                                                    </span>
                                                                </td>
                                                                <td className={`py-4 font-black ${t.type === 'LONG' ? 'text-emerald-500' : 'text-rose-500'}`}>{t.type}</td>
                                                                <td className={`py-4 font-black ${t.result === 'WIN' ? 'text-emerald-400' : 'text-rose-400'}`}>{t.result === 'WIN' ? '✅' : '❌'}</td>
                                                            </motion.tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </motion.div>
                                    )}

                                    {!isPlayback && (
                                        <button onClick={() => { setUiSection('selection'); setLlmResponse(''); setSimResults([]); }} className="mt-12 px-8 py-3 bg-indigo-600 hover:bg-indigo-500 rounded-2xl text-[10px] font-black uppercase tracking-widest text-white transition-all shadow-xl shadow-indigo-600/20">
                                            {isVi ? 'Hoàn tất & Lưu kinh nghiệm' : 'Finish & Save XP'}
                                        </button>
                                    )}
                                </div>
                            </motion.div>
                        ) : (
                            <div className="py-12 flex flex-col items-center">
                                {/* v19.0: Custom Date Range Selector */}
                                {isSimMode && (
                                    <div className="flex flex-wrap items-center justify-center gap-4 mb-10 w-full max-w-2xl">
                                        <div className="flex-1 min-w-[200px] flex items-center gap-4 bg-[var(--bg-surface)] p-4 rounded-3xl border border-[var(--glass-border)] group/date">
                                            <Calendar className="text-cyan-400 group-hover/date:scale-110 transition-transform" size={18} />
                                            <div className="flex flex-col flex-1">
                                                <span className="text-[8px] font-black text-[var(--text-muted)] uppercase tracking-[0.2em] mb-1">{isVi ? 'Từ ngày' : 'Start Date'}</span>
                                                <input
                                                    type="date"
                                                    value={startDate}
                                                    onChange={(e) => setStartDate(e.target.value)}
                                                    className="bg-transparent text-xs font-black text-[var(--text-primary)] appearance-none focus:outline-none w-full"
                                                />
                                            </div>
                                        </div>
                                        <div className="flex-1 min-w-[200px] flex items-center gap-4 bg-[var(--bg-surface)] p-4 rounded-3xl border border-[var(--glass-border)] group/date">
                                            <Calendar className="text-purple-400 group-hover/date:scale-110 transition-transform" size={18} />
                                            <div className="flex flex-col flex-1">
                                                <span className="text-[8px] font-black text-[var(--text-muted)] uppercase tracking-[0.2em] mb-1">{isVi ? 'Đến ngày' : 'End Date'}</span>
                                                <input
                                                    type="date"
                                                    value={endDate}
                                                    onChange={(e) => setEndDate(e.target.value)}
                                                    className="bg-transparent text-xs font-black text-[var(--text-primary)] appearance-none focus:outline-none w-full"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                )}

                                <button
                                    onClick={isSimMode ? runNeuralSimulation : askLLM}
                                    disabled={isThinking}
                                    className="relative w-full py-32 border-2 border-dashed border-[var(--glass-border)] rounded-[4rem] bg-[var(--bg-card)]/50 hover:bg-[var(--bg-card)] transition-all group flex flex-col items-center justify-center gap-8 shadow-xl overflow-hidden"
                                >
                                    <div className={`absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity blur-[100px] ${isSimMode ? 'bg-cyan-600/10' : 'bg-indigo-600/10'}`} />
                                    <div className="relative">
                                        <div className={`w-24 h-24 rounded-[2rem] flex items-center justify-center transition-all group-hover:scale-110 group-hover:rotate-12 ${isSimMode ? 'bg-cyan-600/20 text-cyan-400' : 'bg-indigo-600/20 text-indigo-400'}`}>
                                            {isThinking ? <RefreshCw className="animate-spin" size={48} /> : (isSimMode ? <Play size={48} /> : <Search size={48} />)}
                                        </div>
                                        {!isThinking && <Crosshair size={24} className="absolute -top-2 -right-2 text-[var(--text-primary)] animate-spin-slow" />}
                                    </div>
                                    <div className="text-center space-y-3 relative z-10">
                                        <p className="text-2xl font-black text-[var(--text-primary)] uppercase tracking-[0.4em] italic leading-tight">
                                            {isSimMode ? (isVi ? 'CHẠY MÔ PHỎNG DEEP MTF' : 'RUN DEEP MTF SIMULATION') : (isVi ? 'BẮT ĐẦU ĐỐI XOÁT LỊCH SỬ' : 'START HISTORY AUDIT')}
                                        </p>
                                        <p className="text-[11px] font-black text-[var(--text-muted)] uppercase tracking-widest">
                                            {isVi ? `Đang chuẩn bị quét: ${selectedAsset} (Institutional v23.0)` : `Ready to scan: ${selectedAsset} (Institutional v23.0)`}
                                        </p>
                                    </div>
                                </button>

                                <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 w-full">
                                    {[
                                        { label: isVi ? 'Asset Focus' : 'Asset Focus', val: selectedAsset, icon: <Target size={14} className="text-indigo-400" /> },
                                        { label: isVi ? 'Deep Context' : 'Deep Context', val: '400 Candles (H4+H1)', icon: <Brain size={14} className="text-indigo-400" /> },
                                        { label: isVi ? 'Mode' : 'Mode', val: isSimMode ? 'Deep MTF Simulation' : 'Audit', icon: <Cpu size={14} className="text-indigo-400" /> }
                                    ].map((item, i) => (
                                        <div key={i} className="p-6 bg-[var(--bg-surface)] rounded-3xl border border-[var(--glass-border)] flex items-center justify-between">
                                            <div>
                                                <p className="text-[9px] font-black text-[var(--text-muted)] uppercase tracking-widest mb-1">{item.label}</p>
                                                <p className="text-sm font-black text-[var(--text-primary)]">{item.val}</p>
                                            </div>
                                            {item.icon}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </AnimatePresence>
                </div>
            )}

            <AnimatePresence>
                {backtestProgress > 0 && (
                    <motion.div initial={{ opacity: 0, y: 100 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9 }} className="fixed bottom-14 left-1/2 -translate-x-1/2 w-[550px] z-50">
                        <div className="bg-[var(--bg-card)]/90 backdrop-blur-3xl p-8 rounded-[3rem] border border-[var(--glass-border)] shadow-2xl flex items-center gap-8">
                            <div className="p-4 bg-indigo-600 rounded-2xl shadow-lg">
                                {isSimMode ? <Sunrise className="text-white animate-pulse" size={24} /> : <Cpu className="text-white animate-spin" size={24} />}
                            </div>
                            <div className="flex-1 space-y-4">
                                <div className="flex justify-between items-center">
                                    <p className="text-[10px] font-black text-[var(--text-primary)] uppercase tracking-[0.4em] italic leading-none">{isVi ? (isSimMode ? 'Đang chuẩn bị dữ liệu Đa khung...' : 'Đang đối soát dữ liệu...') : 'Preparing Institutional Data...'}</p>
                                    <p className="text-[10px] font-black text-indigo-400 uppercase font-mono tracking-widest leading-none">{backtestProgress}%</p>
                                </div>
                                <div className="h-2.5 bg-[var(--bg-surface)] rounded-full overflow-hidden border border-[var(--glass-border)]">
                                    <motion.div initial={{ width: 0 }} animate={{ width: `${backtestProgress}%` }} className={`h-full bg-gradient-to-r ${isSimMode ? 'from-cyan-600 to-blue-500' : 'from-indigo-600 to-purple-500'}`} />
                                </div>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
            <GeminiChat
                isOpen={isChatOpen}
                onClose={() => setIsChatOpen(false)}
                context={chatContext}
                initialMessage={isVi ? `Tôi muốn thảo luận về kết quả phân tích ${selectedAsset} của mình.` : `I'd like to discuss the analysis results for ${selectedAsset}.`}
            />
        </motion.div>


    );
}
