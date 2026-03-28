import React, { useState, useEffect } from 'react';
import {
    Brain,
    TrendingUp,
    ShieldCheck,
    AlertTriangle,
    RefreshCw,
    Zap,
    BarChart3,
    Activity,
    Plus,
    Trash2,
    MessageSquare
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { tradeBrain } from '../../lib/tradeBrain';
import okxService from '../../lib/marketService';
import planService from '../../lib/planService';
import { store } from '../../lib/store';
import { toast } from '../../lib/toast.jsx';
import AICompanionReport from './AICompanionReport.jsx';
import GeminiChat from './GeminiChat.jsx';


const AITradingPlanGenerator = ({ trades, language = 'vi', marketData: initialMarketData }) => {
    const isVi = language === 'vi';
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [analysisResult, setAnalysisResult] = useState(null);
    const [error, setError] = useState(null);
    const [currentAsset, setCurrentAsset] = useState('BTCUSDT');
    const [localMarketData, setLocalMarketData] = useState(initialMarketData || null);
    const [accountBalance, setAccountBalance] = useState(1000);
    const [activeProvider, setActiveProvider] = useState('okx');
    const [planStyle, setPlanStyle] = useState('SWING');
    const [analysisMode, setAnalysisMode] = useState('FUTURES');
    const [showManualSettings, setShowManualSettings] = useState(false);
    const [manualOverrideEnabled, setManualOverrideEnabled] = useState(() => {
        return localStorage.getItem('ai_manual_override') === 'true';
    });

    // Custom Assets State
    const [customAssets, setCustomAssets] = useState(() => {
        const saved = localStorage.getItem('ai_custom_assets');
        return saved ? JSON.parse(saved) : [];
    });
    const [newAssetInput, setNewAssetInput] = useState('');
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [chatContext, setChatContext] = useState('');
    const [autoSendTelegram, setAutoSendTelegram] = useState(() => {
        return localStorage.getItem('ai_auto_send_telegram') === 'true';
    });


    // Initial load for balance and provider
    useEffect(() => {
        const loadConfig = async () => {
            const balance = await store.get('accountBalance', 1000);
            setAccountBalance(balance);
            const config = await store.get('appConfig', { activeProvider: 'okx' });
            setActiveProvider(config.activeProvider || 'okx');
        };
        loadConfig();
    }, []);

    // Listen for provider changes from API settings
    useEffect(() => {
        const handleConfigChange = (event) => {
            if (event.detail?.activeProvider) {
                setActiveProvider(event.detail.activeProvider);
            }
        };
        window.addEventListener('appConfigChanged', handleConfigChange);
        return () => window.removeEventListener('appConfigChanged', handleConfigChange);
    }, []);

    // Per-asset overrides stored in an object: { "BTCUSDT": { leverage, ... }, "XAUUSDT": { ... } }
    const [assetOverrides, setAssetOverrides] = useState(() => {
        const saved = localStorage.getItem('ai_trade_overrides');
        return saved ? JSON.parse(saved) : {};
    });

    // Dynamic asset list based on provider
    const defaultAssets = activeProvider === 'bitget'
        ? ['BTCUSDT', 'XAUUSDT', 'XAGUSD', 'NAS100', 'US30', 'US500', 'NVDA', 'TSLA', 'AAPL', 'ETHUSDT', 'SOLUSDT']
        : ['BTCUSDT', 'XAUUSDT', 'ETHUSDT', 'SOLUSDT'];

    const assets = [...new Set([...defaultAssets, ...customAssets])];

    // Persistence Effect
    useEffect(() => {
        localStorage.setItem('ai_trade_overrides', JSON.stringify(assetOverrides));
    }, [assetOverrides]);

    // Persist manual override toggle
    useEffect(() => {
        localStorage.setItem('ai_manual_override', String(manualOverrideEnabled));
    }, [manualOverrideEnabled]);

    // Persist custom assets
    useEffect(() => {
        localStorage.setItem('ai_custom_assets', JSON.stringify(customAssets));
    }, [customAssets]);

    // Persist auto-send toggle
    useEffect(() => {
        localStorage.setItem('ai_auto_send_telegram', String(autoSendTelegram));
    }, [autoSendTelegram]);

    // Current asset's settings (helper)
    const currentOverrides = assetOverrides[currentAsset] || {
        leverage: '',
        riskPercent: '',
        tpRatio: '',
        fixedLot: '',
        marginUSDT: ''
    };

    const updateOverride = (field, value) => {
        setAssetOverrides(prev => ({
            ...prev,
            [currentAsset]: {
                ...(prev[currentAsset] || { leverage: '', riskPercent: '', tpRatio: '', fixedLot: '', marginUSDT: '' }),
                [field]: value
            }
        }));
    };

    const handleAutoTelegramSend = async (planData) => {
        if (!autoSendTelegram) return;

        console.log('[AutoTelegram] Triggering auto-send...');
        try {
            const appConfig = await store.get('appConfig', {});
            if (!appConfig.telegramBotToken || !appConfig.telegramChatId) {
                console.warn('[AutoTelegram] Missing config, skip auto-send');
                return;
            }

            const { telegramService } = await import('../../lib/telegramService');
            const res = await telegramService.sendAIPlanWithChart(
                appConfig.telegramBotToken,
                appConfig.telegramChatId,
                planData
            );

            if (res.success) {
                toast.success(isVi ? `Đã tự động gửi kèo ${planData.asset} lên Telegram` : `Auto-sent ${planData.asset} to Telegram`);
            }
        } catch (err) {
            console.error('[AutoTelegram] Error:', err);
        }
    };

    const performAutoAnalysis = async (assetToAnalyze = currentAsset, style = planStyle) => {
        setIsAnalyzing(true);
        setError(null);

        try {
            // Priority: Prop > Local State > Fetch
            let activeMarketData = initialMarketData?.[assetToAnalyze] || localMarketData?.[assetToAnalyze];

            if (!activeMarketData) {
                // Fetch fresh data if nothing available
                const fetched = await okxService.fetchMarketData(assetToAnalyze);
                if (fetched) {
                    activeMarketData = fetched;
                    setLocalMarketData(prev => ({ ...prev, [assetToAnalyze]: fetched }));
                }
            }

            if (!activeMarketData) {
                throw new Error(isVi ? "Không thể tải dữ liệu thị trường cho " + assetToAnalyze : "Failed to load market data for " + assetToAnalyze);
            }

            console.log('[DEBUG] Market Data:', {
                asset: assetToAnalyze,
                has4H: !!activeMarketData['4H'],
                has1H: !!activeMarketData['1H'],
                has15m: !!activeMarketData['15m']
            });

            // v25.0: Fetch Correlation Data (BTC & XAU 4H)
            let correlationData = null;
            try {
                const [btcCandles, xauCandles] = await Promise.all([
                    okxService.fetchCandlesExt('BTC', '4H', 100),
                    okxService.fetchCandlesExt('XAU', '4H', 100)
                ]);
                if (btcCandles && xauCandles) {
                    correlationData = { btc: btcCandles, xau: xauCandles };
                }
            } catch (e) {
                console.warn('Failed to fetch correlation data', e);
            }

            // Call omnipotentLocalAI (v24.0 Automated)
            const result = await tradeBrain.omnipotentLocalAI(
                trades,
                'plan',
                {
                    mtfData: activeMarketData,
                    asset: assetToAnalyze,
                    style,
                    correlationData,
                    balance: accountBalance,
                    overrides: manualOverrideEnabled ? {
                        leverage: currentOverrides.leverage || null,
                        riskPercent: currentOverrides.riskPercent || null,
                        tpRatio: currentOverrides.tpRatio || null,
                        fixedLot: currentOverrides.fixedLot || null,
                        marginUSDT: currentOverrides.marginUSDT || null
                    } : {} // Empty object = AI decides everything
                }
            );

            console.log('[DEBUG] AI Result:', { success: result?.success, message: result?.message });

            if (result && result.success) {
                setAnalysisResult(result);

                // === AUTO ARCHIVE LOGIC ===
                try {
                    const saved = await planService.archivePlan(result.reportData);
                    if (saved) {
                        toast.success(isVi ? 'Đã tự động lưu & đối soát kế hoạch' : 'Plan auto-archived & audited', 3000, false);
                    } else {
                        console.log('[AIPilot] Skip duplicate archive notification');
                    }

                    // Trigger Auto Telegram if enabled
                    handleAutoTelegramSend(result.reportData);

                } catch (saveErr) {
                    console.error("Auto-archive error:", saveErr);
                    toast.error(isVi ? 'Lỗi lưu trữ tự động' : 'Auto-archive failed', 3000, true);
                }

            } else {
                setError(result?.message || (isVi ? "Phân tích thất bại." : "Analysis failed."));
            }
        } catch (err) {
            console.error("Analysis Error:", err);
            setError(err.message);
        } finally {
            setIsAnalyzing(false);
        }
    };

    const openChat = () => {
        const contextStr = analysisResult?.reportData ?
            `Current Trading Plan Analysis for ${currentAsset}: Bias ${analysisResult.reportData.biasText}, Entry ${analysisResult.reportData.entryPrice}, TP ${analysisResult.reportData.tpPrice}, SL ${analysisResult.reportData.slPrice}. Style: ${planStyle}.` :
            `User is analyzing ${currentAsset} but hasn't generated a full plan yet. Style: ${planStyle}.`;
        setChatContext(contextStr);
        setIsChatOpen(true);
    };


    // Auto-analyze when asset changes or component mounts
    useEffect(() => {
        performAutoAnalysis(currentAsset, planStyle);

        // Truly Automatic: Refresh analysis every 2 minutes
        const timer = setInterval(() => {
            performAutoAnalysis(currentAsset, planStyle);
        }, 120000); // 2 minutes

        return () => clearInterval(timer);
    }, [currentAsset, planStyle]);

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[var(--bg-card)] p-4 rounded-xl border border-[var(--glass-border)] shadow-lg">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-500/10 rounded-full flex items-center justify-center border border-blue-500/20 relative">
                        <Zap className="text-blue-600" size={20} />
                        <div className="absolute -top-1 -right-1 w-3 h-3 bg-[var(--success)] rounded-full border-2 border-[var(--bg-card)] animate-pulse" />
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <h2 className="text-lg font-black text-[var(--text-primary)] uppercase tracking-tight">
                                AUTO PILOT v25.0
                            </h2>
                            <span className="px-1.5 py-0.5 bg-[var(--success)]/10 text-[var(--success)] text-[8px] font-black rounded border border-[var(--success)]/20 animate-pulse">LIVE</span>
                        </div>
                        <p className="text-xs text-[var(--text-secondary)]">
                            {isVi ? 'Hệ thống đang tự động theo dõi thị trường...' : 'System is automatically monitoring market...'}
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {/* Swing/Scalp Toggle */}
                    <div className="flex flex-col gap-1">
                        <div className="flex bg-[var(--bg-surface)] p-1 rounded-lg border border-[var(--glass-border)]">
                            {['SWING', 'SCALP'].map(mode => (
                                <button
                                    key={mode}
                                    onClick={() => setPlanStyle(mode)}
                                    className={`px-3 py-1.5 rounded-md text-[10px] font-black transition-all ${planStyle === mode
                                        ? 'bg-blue-600 text-white shadow-md'
                                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                                        }`}
                                >
                                    {mode === 'SCALP'
                                        ? (isVi ? 'ĐÁNH NGẮN' : 'SCALP')
                                        : (isVi ? 'ĐÁNH DÀI' : 'SWING')}
                                </button>
                            ))}
                        </div>
                        <span className="text-[9px] text-[var(--text-muted)] text-center font-medium italic">
                            {planStyle === 'SCALP'
                                ? (isVi ? 'Đánh ngắn (LF)' : 'Low Timeframe')
                                : (isVi ? 'Đánh dài (HF)' : 'High Timeframe')}
                        </span>
                    </div>

                    {/* Futures/Spot Mode Toggle */}
                    <div className="flex flex-col gap-1">
                        <div className="flex bg-[var(--bg-darker)] p-1 rounded-lg border border-[var(--glass-border)] shadow-inner">
                            <button
                                onClick={() => setAnalysisMode('FUTURES')}
                                className={`px-4 py-1.5 rounded-md text-[10px] font-black transition-all ${analysisMode === 'FUTURES'
                                    ? 'bg-violet-600 text-white shadow-lg'
                                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                                    }`}
                            >
                                {isVi ? '⚡ FUTURES' : '⚡ FUTURES'}
                            </button>
                            <button
                                onClick={() => setAnalysisMode('SPOT')}
                                className={`px-4 py-1.5 rounded-md text-[10px] font-black transition-all ${analysisMode === 'SPOT'
                                    ? 'bg-teal-600 text-white shadow-lg'
                                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                                    }`}
                            >
                                {isVi ? '📊 SPOT DCA' : '📊 SPOT DCA'}
                            </button>
                        </div>
                        <span className="text-[9px] text-[var(--text-muted)] text-center font-medium italic">
                            {analysisMode === 'FUTURES'
                                ? (isVi ? 'Đánh đòn bẩy' : 'Leverage Trading')
                                : (isVi ? 'Tích sản dài hạn' : 'Accumulation')}
                        </span>
                    </div>

                    <div className="flex items-center gap-2">
                        {/* Asset Select Group */}
                        <div className="flex items-center bg-[var(--bg-surface)] rounded-lg border border-[var(--glass-border)] p-0.5">
                            <div className="relative">
                                <select
                                    value={currentAsset}
                                    onChange={(e) => {
                                        setCurrentAsset(e.target.value);
                                        setAnalysisResult(null); // Reset when changing asset
                                    }}
                                    className="bg-transparent text-[var(--text-primary)] text-xs rounded-md pl-3 pr-8 py-1.5 outline-none focus:bg-[var(--bg-hover)] appearance-none cursor-pointer min-w-[100px]"
                                >
                                    {assets.map(a => (
                                        <option key={a} value={a} className="bg-[var(--bg-card)] text-[var(--text-primary)]">
                                            {a} {customAssets.includes(a) ? '(Custom)' : ''}
                                        </option>
                                    ))}
                                </select>
                                <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-[var(--text-muted)]">
                                    <svg width="10" height="6" viewBox="0 0 10 6" fill="none" xmlns="http://www.w3.org/2000/svg">
                                        <path d="M1 1L5 5L9 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                                    </svg>
                                </div>
                            </div>

                            {/* Delete Button (Only for Custom Assets) */}
                            {customAssets.includes(currentAsset) && (
                                <button
                                    onClick={() => {
                                        if (window.confirm(isVi ? `Xóa mã ${currentAsset}?` : `Delete ${currentAsset}?`)) {
                                            const newCustoms = customAssets.filter(a => a !== currentAsset);
                                            setCustomAssets(newCustoms);
                                            // Switch to default
                                            const fallback = defaultAssets.includes('BTCUSDT') ? 'BTCUSDT' : defaultAssets[0];
                                            setCurrentAsset(fallback);
                                            setAnalysisResult(null);
                                            toast.success(isVi ? `Đã xóa ${currentAsset}` : `Deleted ${currentAsset}`);
                                        }
                                    }}
                                    className="px-2 py-1.5 text-[var(--text-muted)] hover:text-red-500 hover:bg-red-500/10 border-l border-[var(--glass-border)] transition-colors"
                                    title={isVi ? "Xóa mã tủy chỉnh này" : "Delete this custom asset"}
                                >
                                    <Trash2 size={14} />
                                </button>
                            )}
                        </div>

                        {/* Quick Add Asset Input */}
                        <div className="hidden md:flex items-center bg-[var(--bg-surface)] rounded-lg border border-[var(--glass-border)] overflow-hidden transition-all focus-within:ring-1 focus-within:ring-blue-500/50">
                            <input
                                type="text"
                                value={newAssetInput}
                                onChange={(e) => setNewAssetInput(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ''))}
                                placeholder={isVi ? "THÊM MÃ" : "ADD SYMBOL"}
                                className="w-20 px-2 py-1.5 text-[10px] bg-transparent outline-none text-[var(--text-primary)] placeholder-[var(--text-muted)] font-bold tracking-tight"
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' && newAssetInput) {
                                        if (!assets.includes(newAssetInput)) {
                                            setCustomAssets(prev => [...prev, newAssetInput]);
                                            setCurrentAsset(newAssetInput);
                                            setNewAssetInput('');
                                            toast.success(isVi ? `Đã thêm ${newAssetInput}` : `Added ${newAssetInput}`);
                                        }
                                    }
                                }}
                            />
                            <button
                                onClick={() => {
                                    if (newAssetInput && !assets.includes(newAssetInput)) {
                                        setCustomAssets(prev => [...prev, newAssetInput]);
                                        setCurrentAsset(newAssetInput);
                                        setNewAssetInput('');
                                        toast.success(isVi ? `Đã thêm ${newAssetInput}` : `Added ${newAssetInput}`);
                                    }
                                }}
                                disabled={!newAssetInput}
                                className="px-2 py-1.5 hover:bg-blue-500/10 text-blue-500 disabled:opacity-30 disabled:cursor-not-allowed border-l border-[var(--glass-border)]"
                            >
                                <Plus size={14} strokeWidth={3} />
                            </button>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 bg-[var(--bg-surface)] px-3 py-2 rounded-lg border border-[var(--glass-border)]">
                        <button
                            onClick={() => setManualOverrideEnabled(!manualOverrideEnabled)}
                            className={`relative w-12 h-6 rounded-full transition-all ${manualOverrideEnabled
                                ? 'bg-amber-600'
                                : 'bg-[var(--bg-darker)]'
                                }`}
                            title={isVi ? 'Bật/Tắt cấu hình thủ công' : 'Toggle Manual Override'}
                        >
                            <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition-all ${manualOverrideEnabled ? 'right-0.5' : 'left-0.5'
                                }`} />
                        </button>
                        <div className="flex flex-col">
                            <span className="text-[10px] font-black uppercase tracking-tight text-[var(--text-primary)]">
                                {manualOverrideEnabled
                                    ? (isVi ? 'THỦ CÔNG' : 'MANUAL')
                                    : (isVi ? 'TỰ ĐỘNG AI' : 'AUTO AI')}
                            </span>
                            <span className="text-[8px] text-[var(--text-muted)]">
                                {isVi ? 'Cấu hình' : 'Config'}
                            </span>
                        </div>
                    </div>

                    {/* Auto Telegram Toggle */}
                    <div className="flex items-center gap-2 bg-[var(--bg-surface)] px-3 py-2 rounded-lg border border-[var(--glass-border)]">
                        <button
                            onClick={() => setAutoSendTelegram(!autoSendTelegram)}
                            className={`relative w-12 h-6 rounded-full transition-all ${autoSendTelegram
                                ? 'bg-blue-600'
                                : 'bg-[var(--bg-darker)]'
                                }`}
                            title={isVi ? 'Tự động gửi Telegram khi có kèo' : 'Auto-send to Telegram'}
                        >
                            <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition-all ${autoSendTelegram ? 'right-0.5' : 'left-0.5'
                                }`} />
                        </button>
                        <div className="flex flex-col">
                            <span className="text-[10px] font-black uppercase tracking-tight text-blue-500">
                                {autoSendTelegram
                                    ? (isVi ? 'AUTO TELE' : 'AUTO TELE')
                                    : (isVi ? 'OFF TELE' : 'OFF TELE')}
                            </span>
                            <span className="text-[8px] text-[var(--text-muted)]">
                                {isVi ? 'Tự động gửi' : 'Auto Push'}
                            </span>
                        </div>
                    </div>

                    <button
                        onClick={() => setShowManualSettings(!showManualSettings)}
                        className={`p-2 rounded-lg border transition-all ${showManualSettings
                            ? 'bg-amber-500/10 border-amber-500/30 text-amber-600'
                            : 'bg-[var(--bg-surface)] border-[var(--glass-border)] text-[var(--text-muted)]'
                            }`}
                        title={isVi ? 'Hiện cài đặt' : 'Show Settings'}
                    >
                        <ShieldCheck size={18} />
                    </button>

                    <button
                        onClick={() => performAutoAnalysis()}
                        disabled={isAnalyzing}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${isAnalyzing
                            ? 'bg-[var(--bg-hover)] text-[var(--text-muted)] cursor-not-allowed'
                            : 'bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-500/20'
                            }`}
                    >
                        {isAnalyzing ? <RefreshCw className="animate-spin" size={14} /> : <TrendingUp size={14} />}
                        {isAnalyzing ? (isVi ? 'Đang soi...' : 'Analyzing...') : (isVi ? 'QUÉT LẠI' : 'RE-SCAN')}
                    </button>

                    <button
                        onClick={openChat}
                        className="p-2 rounded-lg border border-indigo-500/30 text-indigo-500 hover:bg-indigo-500/10 transition-all flex items-center justify-center"
                        title={isVi ? 'Chat với AI' : 'Chat with AI'}
                    >
                        <MessageSquare size={18} />
                    </button>
                </div>
            </div>


            <AnimatePresence>
                {showManualSettings && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                    >
                        <div className="bg-amber-500/5 border border-amber-500/20 rounded-xl p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-black text-amber-600 uppercase tracking-widest ml-1">{isVi ? 'Đòn bẩy (Leverage)' : 'Leverage'}</label>
                                <input
                                    type="number"
                                    placeholder={isVi ? "Ví dụ: 20" : "e.g. 20"}
                                    value={currentOverrides.leverage}
                                    onChange={(e) => updateOverride('leverage', e.target.value)}
                                    className="w-full bg-[var(--bg-card)] border border-amber-500/30 text-[var(--text-primary)] text-xs rounded-lg px-3 py-2 outline-none focus:ring-1 focus:ring-amber-500"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-black text-amber-600 uppercase tracking-widest ml-1">{isVi ? '% Rủi ro (Risk %)' : 'Risk Per Trade %'}</label>
                                <input
                                    type="number"
                                    step="0.1"
                                    placeholder={isVi ? "Ví dụ: 1.5" : "e.g. 1.5"}
                                    value={currentOverrides.riskPercent}
                                    onChange={(e) => updateOverride('riskPercent', e.target.value)}
                                    className="w-full bg-[var(--bg-card)] border border-amber-500/30 text-[var(--text-primary)] text-xs rounded-lg px-3 py-2 outline-none focus:ring-1 focus:ring-amber-500"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-black text-amber-600 uppercase tracking-widest ml-1">{isVi ? 'Ký quỹ (USDT Amt)' : 'Margin (USDT)'}</label>
                                <input
                                    type="number"
                                    step="10"
                                    placeholder={isVi ? "Ví dụ: 500" : "e.g. 500"}
                                    value={currentOverrides.marginUSDT}
                                    onChange={(e) => updateOverride('marginUSDT', e.target.value)}
                                    className="w-full bg-[var(--bg-card)] border border-amber-500/30 text-[var(--text-primary)] text-xs rounded-lg px-3 py-2 outline-none focus:ring-1 focus:ring-amber-500"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-black text-amber-600 uppercase tracking-widest ml-1">{isVi ? 'Khối lượng (Lot)' : 'Volume (Lot)'}</label>
                                <input
                                    type="number"
                                    step="0.01"
                                    placeholder={isVi ? "Ví dụ: 0.25" : "e.g. 0.25"}
                                    value={currentOverrides.fixedLot}
                                    onChange={(e) => updateOverride('fixedLot', e.target.value)}
                                    className="w-full bg-[var(--bg-card)] border border-amber-500/30 text-[var(--text-primary)] text-xs rounded-lg px-3 py-2 outline-none focus:ring-1 focus:ring-amber-500"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-black text-amber-600 uppercase tracking-widest ml-1">{isVi ? 'Tỷ lệ R:R mong muốn' : 'Target R:R'}</label>
                                <input
                                    type="number"
                                    step="0.1"
                                    placeholder={isVi ? "Ví dụ: 2.5" : "e.g. 2.5"}
                                    value={currentOverrides.tpRatio}
                                    onChange={(e) => updateOverride('tpRatio', e.target.value)}
                                    className="w-full bg-[var(--bg-card)] border border-amber-500/30 text-[var(--text-primary)] text-xs rounded-lg px-3 py-2 outline-none focus:ring-1 focus:ring-amber-500"
                                />
                            </div>
                            <div className="md:col-span-2 lg:col-span-4 flex justify-between items-center text-[9px] text-amber-600/70 italic font-medium pt-2 border-t border-amber-500/10">
                                <span>* {isVi ? `Ghi đè riêng cho ${currentAsset}. Lot > USDT > Risk %` : `Overrides for ${currentAsset}. Priority: Lot > USDT > Risk %`}</span>
                                <button
                                    onClick={() => setAssetOverrides(prev => {
                                        const next = { ...prev };
                                        delete next[currentAsset];
                                        return next;
                                    })}
                                    className="text-amber-600 font-bold underline hover:text-amber-500"
                                >
                                    {isVi ? 'Xóa ghi đè tài sản này' : 'Clear Asset Overrides'}
                                </button>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {
                error && (
                    <div className="bg-[var(--danger)]/10 border border-[var(--danger)]/50 rounded-lg p-4 text-[var(--danger)] text-xs flex items-center gap-2">
                        <AlertTriangle size={14} /> {error}
                    </div>
                )
            }

            <AnimatePresence mode="wait">
                {isAnalyzing ? (
                    <motion.div
                        key="loading"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="flex flex-col items-center justify-center py-20 bg-[var(--bg-card)]/50 rounded-2xl border border-[var(--glass-border)] border-dashed"
                    >
                        <div className="relative">
                            <div className="w-16 h-16 border-4 border-blue-500/20 border-t-blue-600 rounded-full animate-spin" />
                            <Brain className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-blue-600 animate-pulse" size={24} />
                        </div>
                        <p className="mt-4 text-[var(--text-muted)] text-[10px] font-medium animate-pulse uppercase tracking-widest italic font-mono">
                            {isVi ? 'Đang chạy thuật toán SMC Institutional v28.0...' : 'Running SMC Institutional v28.0...'}
                        </p>
                    </motion.div>
                ) : analysisResult ? (
                    <motion.div
                        key="result"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="grid grid-cols-1 gap-6"
                    >
                        <AICompanionReport data={analysisResult} isVi={isVi} initialTab={analysisMode.toLowerCase()} />
                    </motion.div>
                ) : (
                    <motion.div
                        key="empty"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="text-center py-20 bg-[var(--bg-card)]/50 rounded-2xl border border-[var(--glass-border)] border-dashed"
                    >
                        <BarChart3 className="mx-auto text-[var(--text-muted)] mb-4" size={48} />
                        <p className="text-[var(--text-secondary)] text-sm">{isVi ? 'Dữ liệu chưa sẵn sàng. Vui lòng nhấn Quét.' : 'Data not ready. Please click Scan.'}</p>
                    </motion.div>
                )}
            </AnimatePresence>

            <GeminiChat
                isOpen={isChatOpen}
                onClose={() => setIsChatOpen(false)}
                context={chatContext}
                initialMessage={isVi ? `Hãy phân tích kế hoạch giao dịch ${currentAsset} của tôi.` : `Analyze my trading plan for ${currentAsset}.`}
            />
        </div >

    );
};

export default AITradingPlanGenerator;
