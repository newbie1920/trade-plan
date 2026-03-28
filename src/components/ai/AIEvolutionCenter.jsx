import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Cpu,
    TrendingUp,
    ShieldCheck,
    Zap,
    Target,
    Activity,
    Award,
    RefreshCw,
    History,
    ChevronDown,
    Brain,
    Eye,
    Dna,
    Unlock
} from 'lucide-react';
import evolutionService, { EVOLUTION_TRAITS } from '../../lib/evolutionService';
import tradeBrain from '../../lib/tradeBrain';
import candleCache from '../../lib/candleCache';
import okxService from '../../lib/marketService';

export default function AIEvolutionCenter({ language = 'vi', trades }) {
    const [selectedAsset, setSelectedAsset] = useState('BTC'); // 'BTC' or 'XAU'
    const [config, setConfig] = useState(evolutionService.getConfig('BTC'));
    const [isTraining, setIsTraining] = useState(false);
    const [trainingStats, setTrainingStats] = useState({ generation: 0, bestPnL: 0 });
    const isVi = language === 'vi';

    useEffect(() => {
        // Update config when asset changes
        setConfig(evolutionService.getConfig(selectedAsset));

        const interval = setInterval(() => {
            setConfig(evolutionService.getConfig(selectedAsset));
        }, 5000);
        return () => clearInterval(interval);
    }, [selectedAsset]);

    const params = config.parameters;
    const sortedWeights = Object.entries(params.weights).sort((a, b) => b[1] - a[1]);

    const handleTraining = async () => {
        setIsTraining(true);
        const asset = selectedAsset;
        const timeframe = '1H';

        // 1. Get Simulation Data
        let cached = [];
        try {
            cached = await candleCache.getAll(asset, timeframe);
            if (!cached || cached.length < 500) {
                const raw = await okxService.fetchCandlesExt(asset, timeframe, 500);
                if (raw && raw.length > 0) {
                    await candleCache.save(asset, timeframe, raw);
                    cached = raw;
                }
            }
        } catch (e) {
            console.error("Data fetch error:", e);
        }

        if (!cached || cached.length < 200) {
            alert(isVi ? `Không thể tải dữ liệu ${asset}.` : `Cannot load ${asset} data.`);
            setIsTraining(false);
            return;
        }

        try {
            // 2. Run Genetic Evolution (8 Generations)
            // We define a fitness evaluator wrapper that uses the simulation engine
            const evaluator = (individualParams) => {
                const simResult = tradeBrain.runFastSimulation(cached, individualParams);
                return simResult; // { fitness, pnl, winRate, trades, maxDrawdown, sharpe }
            };

            for (let gen = 1; gen <= 8; gen++) {
                // Run one generation
                const result = evolutionService.evolveGeneration(evaluator);

                // Update UI state
                setTrainingStats({
                    generation: result.generation,
                    bestPnL: result.bestMetrics?.pnl || 0,
                    avgFitness: result.populationStats.avgFitness
                });

                // Artificial delay for visual effect (so user sees progress)
                await new Promise(r => setTimeout(r, 800));
            }

            // 3. Refresh Config
            setConfig(evolutionService.getConfig(asset));
        } catch (error) {
            console.error("Training failed:", error);
        } finally {
            setIsTraining(false);
        }
    };

    const containerVariants = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.1 } } };
    const itemVariants = { hidden: { opacity: 0, scale: 0.9 }, visible: { opacity: 1, scale: 1 } };

    return (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8 p-10 bg-[var(--bg-card)] rounded-[3rem] border border-[var(--glass-border)] shadow-2xl relative overflow-hidden">
            {/* Background Glow */}
            <div className={`absolute top-0 right-0 w-1/2 h-1/2 blur-[150px] pointer-events-none transition-colors duration-1000 ${selectedAsset === 'BTC' ? 'bg-indigo-600/5' : 'bg-yellow-500/5'}`} />

            <div className="relative flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-10">
                <div className="flex items-center gap-6">
                    <div className={`p-4 rounded-2xl shadow-xl transition-colors duration-500 ${selectedAsset === 'BTC' ? 'bg-indigo-600 shadow-indigo-500/30' : 'bg-yellow-600 shadow-yellow-500/30'}`}>
                        <Cpu className="text-white" size={32} />
                    </div>
                    <div>
                        <h2 className="text-3xl font-black text-[var(--text-primary)] tracking-tighter uppercase italic flex items-center gap-3">
                            {isVi ? 'Trung tâm Tiến hóa Nơ-ron' : 'Neural Evolution Center'}
                            <span className="text-sm bg-[var(--bg-surface)] px-2 py-1 rounded border border-[var(--glass-border)] font-mono not-italic text-[var(--text-muted)]">v23.0</span>
                        </h2>
                        <div className="flex items-center gap-4 mt-2">
                            <div className="flex bg-[var(--bg-surface)] rounded-lg p-1 border border-[var(--glass-border)]">
                                <button
                                    onClick={() => setSelectedAsset('BTC')}
                                    className={`px-4 py-1 rounded-md text-xs font-bold transition-all ${selectedAsset === 'BTC' ? 'bg-indigo-500 text-white shadow-md' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'}`}
                                >
                                    BTC-AI
                                </button>
                                <button
                                    onClick={() => setSelectedAsset('XAU')}
                                    className={`px-4 py-1 rounded-md text-xs font-bold transition-all ${selectedAsset === 'XAU' ? 'bg-yellow-500 text-black shadow-md' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'}`}
                                >
                                    GOLD-AI
                                </button>
                            </div>
                            <p className="text-[10px] text-[var(--text-muted)] font-bold uppercase tracking-widest border-l border-[var(--glass-border)] pl-4">
                                {selectedAsset === 'BTC'
                                    ? (isVi ? 'Đang kích hoạt não bộ Bitcoin' : 'Bitcoin Cortex Active')
                                    : (isVi ? 'Đang kích hoạt não bộ Vàng' : 'Gold Cortex Active')}
                            </p>
                        </div>
                    </div>
                </div>
                <div className="text-right">
                    <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-1">
                        {isVi ? 'Trạng thái tăng trưởng' : 'Growth Status'}
                    </p>
                    <div className="flex items-center gap-3 bg-[var(--bg-surface)] px-4 py-2 rounded-2xl border border-[var(--glass-border)]">
                        <Award className={selectedAsset === 'BTC' ? 'text-indigo-400' : 'text-yellow-400'} size={16} />
                        <span className="text-xl font-black text-[var(--text-primary)] italic">LVL {config.level}</span>
                    </div>
                </div>
            </div>

            {/* v23.0: MACHINE LEARNING TRAINING MODULE */}
            <div className={`p-8 rounded-[2.5rem] border relative overflow-hidden transition-all duration-500 ${isTraining
                ? (selectedAsset === 'BTC' ? 'bg-indigo-900/20 border-indigo-500/50 shadow-2xl shadow-indigo-500/10' : 'bg-yellow-900/10 border-yellow-500/50 shadow-2xl shadow-yellow-500/10')
                : 'bg-[var(--bg-surface)] border-[var(--glass-border)]'}`}>

                {isTraining && <div className={`absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-${selectedAsset === 'BTC' ? 'indigo' : 'yellow'}-500 to-transparent animate-pulse`} />}

                <div className="flex flex-col md:flex-row justify-between items-center gap-6">
                    <div className="flex items-center gap-5">
                        <div className={`p-4 rounded-2xl transition-all ${isTraining
                            ? (selectedAsset === 'BTC' ? 'bg-indigo-500 scale-110 shadow-lg shadow-indigo-500/30' : 'bg-yellow-500 scale-110 shadow-lg shadow-yellow-500/30')
                            : 'bg-[var(--bg-card)]'}`}>
                            <Dna size={28} className={isTraining ? 'text-white animate-spin' : (selectedAsset === 'BTC' ? 'text-indigo-400' : 'text-yellow-400')} />
                        </div>
                        <div>
                            <h3 className="text-xl font-black text-[var(--text-primary)] uppercase italic tracking-tighter">
                                {isTraining ? (isVi ? `Đang Đào Tạo Gen ${selectedAsset}...` : `Training ${selectedAsset} Model...`) : (isVi ? `Huấn Luyện AI (${selectedAsset})` : `${selectedAsset} Genetic Training`)}
                            </h3>
                            <p className="text-[10px] text-[var(--text-secondary)] font-bold uppercase tracking-widest mt-1">
                                {isTraining ?
                                    (isVi ? `Thế hệ: ${trainingStats.generation}/8 | Hiệu suất: +${trainingStats.bestPnL.toFixed(0)}%` : `Generation: ${trainingStats.generation}/8 | Best PnL: +${trainingStats.bestPnL.toFixed(0)}%`)
                                    : (isVi ? 'Kích hoạt thuật toán tiến hóa (Genetic Algorithm) để tìm thông số tối ưu.' : 'Initiate genetic algorithm optimization to find best parameters.')}
                            </p>
                        </div>
                    </div>

                    <button
                        onClick={handleTraining}
                        disabled={isTraining}
                        className={`px-8 py-4 rounded-xl font-black uppercase tracking-widest text-xs transition-all ${isTraining ? 'bg-[var(--bg-surface)] text-[var(--text-muted)] cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg hover:shadow-indigo-600/30 hover:scale-105 active:scale-95'
                            }`}
                    >
                        {isTraining ? (isVi ? 'Đang Tối Ưu...' : 'Optimizing...') : (isVi ? 'Bắt Đầu Huấn Luyện' : 'Start Training')}
                    </button>
                </div>

                {isTraining && (
                    <div className="mt-8 space-y-2">
                        <div className="flex justify-between text-[9px] font-black uppercase text-indigo-300">
                            <span>Genetic Convergence</span>
                            <span>{((trainingStats.generation / 8) * 100).toFixed(0)}%</span>
                        </div>
                        <div className="h-2 bg-[var(--bg-card)] rounded-full overflow-hidden">
                            <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${(trainingStats.generation / 8) * 100}%` }}
                                className="h-full bg-indigo-500 shadow-[0_0_15px_rgba(99,102,241,0.8)]"
                            />
                        </div>
                    </div>
                )}
            </div>

            {/* TRADING DNA & HABIT ANALYSIS */}
            <TradingDNASection trades={trades} isVi={isVi} />

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {/* Parameter Matrix */}
                <div className="lg:col-span-2 space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {[
                            { label: isVi ? 'Vùng đệm Stop-Loss' : 'Stop-Loss Buffer', val: params.slBuffer.toFixed(2), icon: <ShieldCheck className="text-emerald-400" />, desc: isVi ? 'Tự động điều chỉnh khoảng cách SL để tránh Stop-hunt.' : 'Auto-adjusts SL distance to avoid stop-hunts.' },
                            { label: isVi ? 'Tỷ lệ R:R mục tiêu' : 'Target R:R Ratio', val: `${params.tpRatio.toFixed(1)}:1`, icon: <Target className="text-indigo-400" />, desc: isVi ? 'Tối ưu hóa lợi nhuận dựa trên dữ liệu giá chạy thực tế.' : 'Optimizes profit targets based on actual price action.' },
                            { label: isVi ? 'Độ nhạy xu hướng' : 'Trend Sensitivity', val: `${params.trendSensitivity.toFixed(0)}%`, icon: <Activity className="text-orange-400" />, desc: isVi ? 'Độ nhạy của bộ lọc xu hướng đa khung thời gian.' : 'Sensitivity of the multi-timeframe trend filter.' },
                            { label: isVi ? 'Bài học đã học' : 'Learned Insights', val: config.lessons.length, icon: <History className="text-[var(--text-muted)]" />, desc: isVi ? 'Số lượng bài học thu được từ các chu kỳ tiến hóa.' : 'Number of insights gained from evolution cycles.' }
                        ].map((p, i) => (
                            <motion.div key={i} variants={itemVariants} className="p-8 bg-[var(--bg-surface)] rounded-[2.5rem] border border-[var(--glass-border)] hover:border-indigo-500/20 transition-all shadow-sm">
                                <div className="flex justify-between items-start mb-4">
                                    <div className="p-3 bg-[var(--bg-card)] rounded-xl">{p.icon}</div>
                                    <div className="text-2xl font-black text-[var(--text-primary)] font-mono italic">{p.val}</div>
                                </div>
                                <p className="text-[11px] font-black text-[var(--text-primary)] uppercase tracking-widest mb-2">{p.label}</p>
                                <p className="text-[9px] text-[var(--text-secondary)] font-medium leading-relaxed uppercase">{p.desc}</p>
                            </motion.div>
                        ))}
                    </div>
                </div>

                {/* Pattern Recognition Weights */}
                <div className="space-y-6">
                    <div className="p-8 bg-[var(--primary)]/5 rounded-[2.5rem] border border-[var(--primary)]/10 h-full shadow-lg relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-4 opacity-10"><Brain size={120} /></div>
                        <h4 className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.3em] mb-10 flex items-center gap-3">
                            <Eye size={16} /> {isVi ? 'Trọng số nhận diện nơ-ron' : 'Neural Pattern Weights'}
                        </h4>
                        <div className="space-y-8">
                            {sortedWeights.map(([key, val], idx) => (
                                <div key={key} className="space-y-3">
                                    <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest">
                                        <span className={idx === 0 ? 'text-indigo-400' : 'text-[var(--text-muted)]'}>{key} Model</span>
                                        <span className="text-[var(--text-primary)] font-mono">{val.toFixed(1)}%</span>
                                    </div>
                                    <div className="h-2 bg-[var(--bg-card)] rounded-full overflow-hidden border border-[var(--glass-border)]">
                                        <motion.div
                                            initial={{ width: 0 }}
                                            animate={{ width: `${Math.min(100, val * 2)}%` }}
                                            className={`h-full ${idx === 0 ? 'bg-indigo-600 shadow-[0_0_10px_rgba(99,102,241,0.5)]' : 'bg-slate-700'}`}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Evolution Skill Tree */}
                <div className="lg:col-span-3">
                    <h4 className="text-[11px] font-black text-indigo-400 uppercase tracking-[0.3em] mb-8 flex items-center gap-3">
                        <Unlock size={14} /> {isVi ? 'Cây Kỹ Năng Tiến Hóa' : 'Evolution Skill Tree'}
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {EVOLUTION_TRAITS.map((trait) => {
                            const isUnlocked = config.level >= trait.level;
                            return (
                                <motion.div
                                    key={trait.id}
                                    className={`p-6 rounded-2xl border transition-all ${isUnlocked ? 'bg-indigo-900/10 border-indigo-500/30 shadow-md' : 'bg-[var(--bg-surface)] border-[var(--glass-border)] opacity-60 grayscale'}`}
                                >
                                    <div className="flex justify-between items-start mb-3">
                                        <div className={`p-2 rounded-lg ${isUnlocked ? 'bg-indigo-500 text-white' : 'bg-[var(--bg-card)] text-[var(--text-muted)]'}`}>
                                            <Zap size={16} />
                                        </div>
                                        <span className="text-[9px] font-black text-[var(--text-muted)] uppercase tracking-widest">LVL {trait.level}</span>
                                    </div>
                                    <h5 className={`text-sm font-bold mb-1 ${isUnlocked ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)]'}`}>
                                        {isVi ? trait.name.vi : trait.name.en}
                                    </h5>
                                    <p className="text-[10px] text-[var(--text-secondary)] leading-relaxed">
                                        {isVi ? trait.desc.vi : trait.desc.en}
                                    </p>
                                </motion.div>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* Recent Lessons Log */}
            <div className="p-8 bg-[var(--bg-surface)] rounded-[3rem] border border-[var(--glass-border)] shadow-sm">
                <h4 className="text-[11px] font-black text-indigo-400 uppercase tracking-[0.3em] mb-6 flex items-center gap-2">
                    <RefreshCw size={14} /> {isVi ? 'Nhật ký đào tạo gần đây' : 'Recent Training Insights'}
                </h4>
                <div className="space-y-4">
                    {config.lessons.slice(0, 5).map((lesson, idx) => (
                        <div key={idx} className="flex items-start gap-4 py-4 border-b border-[var(--glass-border)] last:border-0 border-dashed">
                            <p className="text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-tight flex-1">
                                {lesson}
                            </p>
                        </div>
                    ))}
                    {config.lessons.length === 0 && (
                        <p className="text-[10px] text-[var(--text-muted)] uppercase tracking-widest text-center py-6">
                            {isVi ? 'Chưa có dữ liệu đào tạo nào.' : 'No training data recorded yet.'}
                        </p>
                    )}
                </div>
            </div>
        </motion.div>
    );
}

function TradingDNASection({ trades, isVi }) {
    const [dna, setDna] = useState(null);
    const [archetype, setArchetype] = useState('NOVICE-1');

    useEffect(() => {
        const result = evolutionService.analyzeUserHabits(trades);
        setDna(result);
        if (result) {
            setArchetype(evolutionService.getTraderDNA(result));
        }
    }, [trades]);

    const applySettings = () => {
        if (!dna) return;
        localStorage.setItem('ai_plan_settings', JSON.stringify({
            lotSize: dna.recommendedLot,
            leverage: dna.recommendedLeverage
        }));
        // Dispatch event for AITradingPlanGenerator to pick up
        window.dispatchEvent(new Event('storage'));
        alert(isVi ? 'Đã áp dụng thông số tối ưu!' : 'Optimized settings applied!');
    };

    if (!dna) return null;

    return (
        <div className="p-8 bg-gradient-to-br from-indigo-500/5 to-purple-500/5 rounded-[2.5rem] border border-[var(--glass-border)] relative overflow-hidden group">
            <div className="absolute inset-0 bg-indigo-500/5 blur-3xl group-hover:bg-indigo-500/10 transition-colors" />

            <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-6">
                <div>
                    <h4 className="text-[11px] font-black text-indigo-400 uppercase tracking-[0.3em] mb-2 flex items-center gap-2">
                        <Dna size={14} /> {isVi ? 'Mã Gen Giao Dịch (Trading DNA)' : 'Trading DNA Analysis'}
                    </h4>
                    <h2 className="text-2xl font-black text-[var(--text-primary)] italic tracking-tighter">
                        {archetype.replace('_', ' ')}
                    </h2>
                    <p className="text-[10px] text-[var(--text-secondary)] mt-1 max-w-md">
                        {isVi
                            ? `Dựa trên ${dna.totalTrades} lệnh quá khứ. Thời gian giữ lệnh TB: ${dna.avgDuration} phút. Win Rate: ${dna.winRate}%.`
                            : `Based on ${dna.totalTrades} past trades. Avg Duration: ${dna.avgDuration} min. Win Rate: ${dna.winRate}%.`
                        }
                    </p>
                </div>

                <div className="flex items-center gap-4">
                    <div className="text-right">
                        <p className="text-[9px] font-bold text-[var(--text-muted)] uppercase">Rec. Leverage</p>
                        <p className="text-xl font-mono text-indigo-400">{dna.recommendedLeverage}x</p>
                    </div>
                    <div className="h-8 w-px bg-[var(--glass-border)]" />
                    <div className="text-right">
                        <p className="text-[9px] font-bold text-[var(--text-muted)] uppercase">Rec. Lot Size</p>
                        <p className="text-xl font-mono text-indigo-400">{dna.recommendedLot}</p>
                    </div>

                    <button
                        onClick={applySettings}
                        className="ml-4 px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold uppercase tracking-wider shadow-lg shadow-indigo-500/20 hover:scale-105 active:scale-95 transition-all"
                    >
                        {isVi ? 'Áp dụng' : 'Apply'}
                    </button>
                </div>
            </div>
        </div>
    );
}
