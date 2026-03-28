import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Target, Play, RotateCcw, TrendingUp, TrendingDown, Filter, Brain, Sparkles,
    Layers, ArrowRight, X, Plus, AlertCircle, CheckCircle, Smartphone
} from 'lucide-react';
import { store } from '../lib/store';
const AIBacktestAnalysis = lazy(() => import('../components/ai/AIBacktestAnalysis'));
import BacktestChart from '../components/trading/BacktestChart';

export default function BacktestingPage() {
    const [trades, setTrades] = useState([]);
    const [appConfig, setAppConfig] = useState({ language: 'vi' });
    const [apiKey, setApiKey] = useState('');
    const [showAI, setShowAI] = useState(false);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        const config = await store.get('appConfig', { language: 'vi', activeProvider: 'okx' });
        setAppConfig(config);

        const provider = config.activeProvider || 'okx';
        const savedTrades = await store.get(`trades_${provider}`, []);
        setTrades(Array.isArray(savedTrades) ? savedTrades : []);
    };
    // ... (rest of logic)

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="max-w-[1400px] mx-auto pb-10 space-y-6"
        >
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-purple-500 flex items-center gap-3">
                        <Layers className="text-cyan-400" />
                        {isVi ? 'Visual Backtest Studio' : 'Visual Backtest Studio'}
                        <span className="text-[10px] bg-[var(--bg-card)] px-3 py-1 rounded-full text-cyan-600 font-mono not-italic tracking-widest border border-cyan-500/20">
                            v23.0
                        </span>
                    </h1>
                    <p className="text-text-secondary mt-1">
                        {isVi ? 'Hệ thống đối soát Neural IQ & Tinh chỉnh Rules' : 'Neural IQ Backtest Studio & Rule Optimization'}
                    </p>
                </div>

                <div className="flex gap-3">
                    <button
                        onClick={() => setShowAI(!showAI)}
                        className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold transition-all shadow-lg ${showAI
                            ? 'bg-purple-600 text-white shadow-purple-500/20 ring-2 ring-purple-400/50'
                            : 'bg-indigo-600 text-white shadow-indigo-500/20 hover:bg-indigo-500'
                            }`}
                    >
                        <Brain size={18} className={showAI ? 'animate-pulse' : ''} />
                        {isVi ? 'AI Đối Soát' : 'AI Audit'}
                    </button>
                    <button
                        onClick={() => setRules({ excludeDays: [], excludeSymbols: [], excludeEmotions: [], onlySide: '' })}
                        className="flex items-center gap-2 px-5 py-2.5 bg-[var(--bg-card)] border border-[var(--glass-border)] rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-all"
                    >
                        <RotateCcw size={18} />
                        {isVi ? 'Reset' : 'Reset'}
                    </button>
                </div>
            </div>

            {/* AI Analysis Panel */}
            <AnimatePresence>
                {showAI && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden"
                    >
                        <div className="glass-card rounded-3xl border border-indigo-500/30 bg-indigo-500/5 p-1 mb-6">
                            <Suspense fallback={<div className="h-64 animate-pulse bg-white/5 rounded-3xl" />}>
                                <AIBacktestAnalysis trades={trades} language={appConfig.language} />
                            </Suspense>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Main Studio Grid */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">

                {/* LEFT COLUMN: Strategy Pipeline (4 cols) */}
                <div className="xl:col-span-4 space-y-6">
                    {/* ... (Pipeline content unchanged) */}
                    <div className="glass-card p-6 rounded-2xl border border-[var(--glass-border)] bg-gradient-to-b from-[var(--bg-card)] to-transparent relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-3 opacity-10 pointer-events-none">
                            <Layers size={100} />
                        </div>
                        <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                            <Filter className="text-cyan-400" size={20} />
                            {isVi ? 'Strategy Pipeline' : 'Strategy Pipeline'}
                        </h3>
                        {/* ... */}
                        <div className="space-y-4 relative">
                            {/* Input Node */}
                            <div className="flex items-center gap-3 p-3 bg-[var(--bg-dark)]/50 rounded-xl border border-[var(--glass-border)]">
                                <div className="p-2 bg-blue-500/20 text-blue-400 rounded-lg"><Target size={16} /></div>
                                <div className="flex-1">
                                    <p className="text-xs font-bold text-text-secondary uppercase">{isVi ? 'Dữ liệu đầu vào' : 'Input Data'}</p>
                                    <p className="font-mono text-sm">{results?.original.tradeCount || 0} {isVi ? 'lệnh' : 'trades'}</p>
                                </div>
                            </div>

                            <div className="flex justify-center"><ArrowRight className="rotate-90 text-text-secondary/30" size={20} /></div>

                            {/* Filters */}
                            <div className="space-y-2">
                                <p className="text-xs font-bold text-text-secondary uppercase pl-1">{isVi ? 'Bộ lọc đang áp dụng' : 'Active Filters'}</p>
                                {rules.excludeDays.length === 0 && rules.excludeSymbols.length === 0 && rules.excludeEmotions.length === 0 && !rules.onlySide ? (
                                    <div className="p-3 border border-dashed border-[var(--glass-border)] rounded-xl text-center text-xs text-text-secondary italic">
                                        {isVi ? 'Chưa có bộ lọc nào. Hãy thêm bên dưới!' : 'No filters applied. Add some below!'}
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                        {rules.excludeDays.map(d => (
                                            <div key={`d-${d}`} className="flex items-center justify-between p-2 bg-red-500/10 border border-red-500/20 rounded-lg text-xs animate-fadeIn">
                                                <span className="text-red-400 font-bold">{isVi ? 'Loại bỏ' : 'Exclude'}: {dayNames[d]}</span>
                                                <button onClick={() => toggleRule('excludeDays', d)}><X size={14} className="text-red-400" /></button>
                                            </div>
                                        ))}
                                        {rules.excludeSymbols.map(s => (
                                            <div key={`s-${s}`} className="flex items-center justify-between p-2 bg-red-500/10 border border-red-500/20 rounded-lg text-xs animate-fadeIn">
                                                <span className="text-red-400 font-bold">{isVi ? 'Loại bỏ' : 'Exclude'}: {s}</span>
                                                <button onClick={() => toggleRule('excludeSymbols', s)}><X size={14} className="text-red-400" /></button>
                                            </div>
                                        ))}
                                        {rules.excludeEmotions.map(e => (
                                            <div key={`e-${e}`} className="flex items-center justify-between p-2 bg-red-500/10 border border-red-500/20 rounded-lg text-xs animate-fadeIn">
                                                <span className="text-red-400 font-bold">{isVi ? 'Loại bỏ' : 'Exclude'}: {emotions.find(emo => emo.id === e)?.label}</span>
                                                <button onClick={() => toggleRule('excludeEmotions', e)}><X size={14} className="text-red-400" /></button>
                                            </div>
                                        ))}
                                        {rules.onlySide && (
                                            <div className="flex items-center justify-between p-2 bg-green-500/10 border border-green-500/20 rounded-lg text-xs animate-fadeIn">
                                                <span className="text-green-400 font-bold">{isVi ? 'Chỉ đánh' : 'Only Trade'}: {rules.onlySide.toUpperCase()}</span>
                                                <button onClick={() => setRules(r => ({ ...r, onlySide: '' }))}><X size={14} className="text-green-400" /></button>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>

                            <div className="flex justify-center"><ArrowRight className="rotate-90 text-text-secondary/30" size={20} /></div>

                            {/* Output Node */}
                            <div className="flex items-center gap-3 p-3 bg-gradient-to-r from-cyan-500/10 to-purple-500/10 rounded-xl border border-cyan-500/30 shadow-lg shadow-cyan-500/10">
                                <div className="p-2 bg-cyan-500/20 text-cyan-400 rounded-lg"><CheckCircle size={16} /></div>
                                <div className="flex-1">
                                    <p className="text-xs font-bold text-cyan-400 uppercase">{isVi ? 'Kết quả tối ưu' : 'Optimized Result'}</p>
                                    <div className="flex justify-between items-end">
                                        <p className="font-mono text-sm font-bold text-text-primary">{results?.filteredCount || 0} {isVi ? 'lệnh' : 'trades'}</p>
                                        <p className={`text-sm font-bold ${results?.improvementPnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                                            {results?.improvementPnl >= 0 ? '+' : ''}{results?.improvementPnl?.toFixed(2)}$
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Quick Builder Tools */}
                    <div className="space-y-4">
                        <div className="glass-card p-4 rounded-xl border border-[var(--glass-border)]">
                            <p className="text-xs font-bold text-text-secondary uppercase mb-3 flex items-center gap-2">
                                <Plus size={14} /> {isVi ? 'Thêm Rules: Ngày & Giờ' : 'Add Rules: Date & Time'}
                            </p>
                            <div className="flex flex-wrap gap-2">
                                {dayNames.map((day, idx) => (
                                    <button
                                        key={idx}
                                        onClick={() => toggleRule('excludeDays', idx)}
                                        disabled={rules.excludeDays.includes(idx)}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${rules.excludeDays.includes(idx)
                                            ? 'bg-[var(--bg-dark)] text-text-secondary opacity-50 cursor-not-allowed'
                                            : 'bg-[var(--bg-card)] border border-[var(--glass-border)] hover:bg-red-500/10 hover:text-red-400 hover:border-red-500/30'
                                            }`}
                                    >
                                        {day}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="glass-card p-4 rounded-xl border border-[var(--glass-border)]">
                            <p className="text-xs font-bold text-text-secondary uppercase mb-3 flex items-center gap-2">
                                <Plus size={14} /> {isVi ? 'Thêm Rules: Cảm xúc' : 'Add Rules: Emotions'}
                            </p>
                            <div className="flex flex-wrap gap-2">
                                {emotions.map(em => (
                                    <button
                                        key={em.id}
                                        onClick={() => toggleRule('excludeEmotions', em.id)}
                                        disabled={rules.excludeEmotions.includes(em.id)}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${rules.excludeEmotions.includes(em.id)
                                            ? 'bg-[var(--bg-dark)] text-text-secondary opacity-50 cursor-not-allowed'
                                            : 'bg-[var(--bg-card)] border border-[var(--glass-border)] hover:bg-red-500/10 hover:text-red-400 hover:border-red-500/30'
                                            }`}
                                    >
                                        {em.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="glass-card p-4 rounded-xl border border-[var(--glass-border)]">
                            <p className="text-xs font-bold text-text-secondary uppercase mb-3 flex items-center gap-2">
                                <Plus size={14} /> {isVi ? 'Thêm Rules: Coins' : 'Add Rules: Coins'}
                            </p>
                            <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto custom-scrollbar">
                                {uniqueSymbols.map(s => (
                                    <button
                                        key={s}
                                        onClick={() => toggleRule('excludeSymbols', s)}
                                        disabled={rules.excludeSymbols.includes(s)}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${rules.excludeSymbols.includes(s)
                                            ? 'bg-[var(--bg-dark)] text-text-secondary opacity-50 cursor-not-allowed'
                                            : 'bg-[var(--bg-card)] border border-[var(--glass-border)] hover:bg-red-500/10 hover:text-red-400 hover:border-red-500/30'
                                            }`}
                                    >
                                        {s}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                {/* RIGHT COLUMN: Simulation & Charts (8 cols) */}
                <div className="xl:col-span-8 space-y-6">
                    {/* AI Analysis Panel (REMOVED) */}

                    {/* Metrics Comparison */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="glass-card p-4 rounded-xl border border-[var(--glass-border)] bg-[var(--bg-card)]/50">
                            <p className="text-xs text-text-secondary mb-1">Total PnL</p>
                            <div className="flex items-end gap-2">
                                <span className={`text-xl font-bold ${results?.filtered.totalPnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                                    ${results?.filtered.totalPnl.toFixed(2)}
                                </span>
                                <span className={`text-xs ${results?.improvementPnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                                    {results?.improvementPnl >= 0 ? '+' : ''}{results?.improvementPnl.toFixed(2)}
                                </span>
                            </div>
                        </div>

                        <div className="glass-card p-4 rounded-xl border border-[var(--glass-border)] bg-[var(--bg-card)]/50">
                            <p className="text-xs text-text-secondary mb-1">Win Rate</p>
                            <div className="flex items-end gap-2">
                                <span className="text-xl font-bold text-text-primary">
                                    {results?.filtered.winRate.toFixed(1)}%
                                </span>
                                <span className={`text-xs ${results?.improvementWinRate >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                                    {results?.improvementWinRate >= 0 ? '+' : ''}{results?.improvementWinRate.toFixed(1)}%
                                </span>
                            </div>
                        </div>

                        <div className="glass-card p-4 rounded-xl border border-[var(--glass-border)] bg-[var(--bg-card)]/50">
                            <p className="text-xs text-text-secondary mb-1">Profit Factor</p>
                            <span className="text-xl font-bold text-blue-400">
                                {results?.filtered.profitFactor.toFixed(2)}
                            </span>
                        </div>

                        <div className="glass-card p-4 rounded-xl border border-[var(--glass-border)] bg-[var(--bg-card)]/50">
                            <p className="text-xs text-text-secondary mb-1">Trades</p>
                            <div className="flex items-end gap-2">
                                <span className="text-xl font-bold text-text-primary">
                                    {results?.filteredCount}
                                </span>
                                <span className="text-xs text-red-400">
                                    -{results?.excludedCount}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Comparative Charts */}
                    <div className="glass-card p-6 rounded-2xl border border-[var(--glass-border)]">
                        <div className="flex items-center justify-between mb-6">
                            <h3 className="font-bold text-lg flex items-center gap-2">
                                <TrendingUp className="text-blue-400" size={20} />
                                {isVi ? 'Biểu đồ Tăng trưởng (Equity Curve)' : 'Equity Simulation'}
                            </h3>
                            <div className="flex items-center gap-4 text-xs font-bold">
                                <div className="flex items-center gap-2">
                                    <div className="w-3 h-3 rounded-full bg-[var(--text-muted)]"></div>
                                    <span className="text-text-secondary">{isVi ? 'Gốc' : 'Original'}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <div className="w-3 h-3 rounded-full bg-green-500"></div>
                                    <span className="text-green-400">{isVi ? 'Tối ưu' : 'Optimized'}</span>
                                </div>
                            </div>
                        </div>

                        {/* Chart Area */}
                        {results && (
                            <div className="space-y-8">
                                <div className="relative h-[300px] w-full bg-[var(--bg-dark)]/30 rounded-xl border border-[var(--glass-border)] p-2 overflow-hidden">
                                    {/* Overlay Filtered on top of Original? Or Side by side? 
                                        Recharts AreaChart doesn't easily support dual mismatched data series unless merged.
                                        For simplicity, let's show the Optimized chart prominently.
                                    */}
                                    <BacktestChart data={results.filteredEquity} language={appConfig.language} />

                                    {/* Small Original Comparison Badge */}
                                    <div className="absolute top-4 left-4 p-2 bg-black/40 backdrop-blur-sm rounded-lg border border-white/10 text-xs">
                                        <div className="flex gap-4">
                                            <div>
                                                <p className="text-text-secondary opacity-70">Original Final</p>
                                                <p className="font-mono">${results.original.totalPnl.toFixed(2)}</p>
                                            </div>
                                            <div>
                                                <p className="text-green-400">Optimized Final</p>
                                                <p className="font-mono text-green-400">${results.filtered.totalPnl.toFixed(2)}</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </motion.div>
    );
}
