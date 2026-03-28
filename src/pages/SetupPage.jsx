import { useState, useEffect } from 'react';
import { Settings, Globe, Moon, Sun, DollarSign, Layout, Save, CheckCircle, Cloud, CloudUpload, CloudDownload, Cpu, Brain, Activity, Zap, Shield, RotateCcw, RefreshCw, Key } from 'lucide-react';
import { store } from '../lib/store';
import { calculateTradeNetPnl } from '../lib/tradeUtils';
import { cloudSync } from '../lib/cloudSync';
import { toast } from '../lib/toast';
import evolutionService from '../lib/evolutionService';


export default function SetupPage() {
    const [appConfig, setAppConfig] = useState({
        language: 'vi',
        theme: 'dark',
        currency: 'USDT',
        vndRate: 25450,
        activeProvider: 'okx',
        tradingFee: 0.1,
        showParticles: true,
        showPets: true,
        forcedSeason: 'auto',
        // Cloud Sync
        autoSync: false,
    });
    const isVi = appConfig.language === 'vi';

    const [aiConfig, setAiConfig] = useState({
        slBuffer: 1.0,
        tpRatio: 2.0,
        riskMode: 'balanced' // conservative, balanced, aggressive
    });

    const [isSaved, setIsSaved] = useState(false);
    const [isFetchingRate, setIsFetchingRate] = useState(false);

    // Cloud Sync states
    const [isSyncing, setIsSyncing] = useState(false);
    const [syncStatus, setSyncStatus] = useState(null);

    useEffect(() => {
        loadConfig();
        loadSyncStatus();
        loadAiConfig();
    }, []);

    const loadConfig = async () => {
        const config = await store.get('appConfig', {
            language: 'vi',
            theme: 'dark',
            currency: 'USDT',
            vndRate: 25450,
            activeProvider: 'okx',
            tradingFee: 0.1,
            showParticles: true,
            showPets: true,
            forcedSeason: 'auto',
            autoSync: false,
        });
        setAppConfig(config);
    };

    const loadAiConfig = () => {
        const config = evolutionService.getConfig();
        setAiConfig({
            slBuffer: config.parameters.slBuffer || 1.0,
            tpRatio: config.parameters.tpRatio || 2.0,
            riskMode: 'balanced' // Logic to infer mode if needed, for now default
        });
    };

    const loadSyncStatus = async () => {
        const status = await cloudSync.getSyncStatus();
        setSyncStatus(status);
    };

    const handleSave = async (updatedConfig = appConfig) => {
        // Save App Config
        await store.set('appConfig', updatedConfig);
        setAppConfig(updatedConfig);

        // Save AI Config
        const currentAiParams = evolutionService.getConfig();
        const newAiParams = {
            ...currentAiParams,
            parameters: {
                ...currentAiParams.parameters,
                slBuffer: aiConfig.slBuffer,
                tpRatio: aiConfig.tpRatio
            }
        };
        evolutionService.saveConfig(newAiParams);

        setIsSaved(true);
        toast.success(appConfig.language === 'vi' ? 'Đã lưu toàn bộ cài đặt!' : 'All settings saved successfully!', false);
        window.dispatchEvent(new CustomEvent('appConfigChanged', { detail: updatedConfig }));
        setTimeout(() => setIsSaved(false), 2000);
    };

    const fetchVndRate = async () => {
        setIsFetchingRate(true);
        try {
            if (window.electronAPI) {
                const rate = await window.electronAPI.fetchExchangeRate();
                if (rate) {
                    const newConfig = { ...appConfig, vndRate: rate };
                    setAppConfig(newConfig);
                    handleSave(newConfig);
                    toast.success(appConfig.language === 'vi' ? `Tỷ giá mới: ${rate} VND` : `New rate: ${rate} VND`);
                }
            }
        } catch (error) {
            console.error('Failed to fetch rate:', error);
            toast.error(appConfig.language === 'vi' ? 'Không thể lấy tỷ giá tự động' : 'Failed to fetch rate');
        } finally {
            setIsFetchingRate(false);
        }
    };

    const updateField = (field, value) => {
        const newConfig = { ...appConfig, [field]: value };
        setAppConfig(newConfig);
    };

    const recalculateAllTrades = async () => {
        setIsSaved(true);
        const providers = ['okx', 'binance', 'bybit', 'bitget', 'bingx']; // Updated list
        const fee = appConfig.tradingFee || 0;

        for (const provider of providers) {
            const key = `trades_${provider}`;
            const tradesData = await store.get(key, []);

            if (tradesData.length > 0) {
                const updatedTrades = tradesData.map(t => {
                    const basePnl = t.basePnl !== undefined ? t.basePnl : t.pnl;
                    return {
                        ...t,
                        basePnl: basePnl,
                        pnl: calculateTradeNetPnl(basePnl, t.volume, fee)
                    };
                });
                await store.set(key, updatedTrades);
            }
        }

        window.dispatchEvent(new CustomEvent('tradesUpdated', { detail: { provider: 'all' } }));
        setTimeout(() => setIsSaved(false), 2000);
        toast.info(appConfig.language === 'vi' ? 'Đã tính toán lại toàn bộ lịch sử giao dịch!' : 'Successfully recalculated all trade history!');
    };

    const toggleTheme = () => {
        const newTheme = appConfig.theme === 'dark' ? 'light' : 'dark';
        const newConfig = { ...appConfig, theme: newTheme };
        setAppConfig(newConfig);
        handleSave(newConfig);
    };

    // Cloud Sync Handlers
    const handleBackup = async () => {
        setIsSyncing(true);
        const result = await cloudSync.backup();
        setIsSyncing(false);
        if (result.success) {
            toast.success(result.message);
            loadSyncStatus();
        } else {
            toast.error(result.message);
        }
    };

    const handleRestore = async () => {
        if (!window.confirm(appConfig.language === 'vi'
            ? 'Dữ liệu local sẽ bị ghi đè bởi dữ liệu từ cloud. Tiếp tục?'
            : 'Local data will be overwritten by cloud data. Continue?')) return;

        setIsSyncing(true);
        const result = await cloudSync.restore();
        setIsSyncing(false);
        if (result.success) {
            toast.success(result.message);
            loadSyncStatus();
            setTimeout(() => window.location.reload(), 1000);
        } else {
            toast.error(result.message);
        }
    };



    return (
        <div className="max-w-5xl mx-auto space-y-8 pb-20">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-[var(--primary)] to-[var(--accent)]">
                        {isVi ? 'Cài đặt hệ thống' : 'System Settings'}
                    </h1>
                    <p className="text-[var(--text-secondary)] mt-1">
                        {isVi ? 'Cấu hình Prophet AI và giao diện' : 'Configure Prophet AI and Interface'}
                    </p>
                </div>
                {isSaved && (
                    <div className="flex items-center gap-2 text-[var(--success)] animate-fadeIn">
                        <CheckCircle size={20} />
                        <span className="font-bold text-sm uppercase">{isVi ? 'Đã Lưu' : 'Saved'}</span>
                    </div>
                )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* 🔑 QUICK LINK: API & CONNECTIONS */}
                <div
                    onClick={() => window.location.hash = '/api'}
                    className="md:col-span-2 p-6 rounded-3xl bg-blue-600/10 border border-blue-500/20 cursor-pointer hover:bg-blue-600/20 transition-all group overflow-hidden relative"
                >
                    <div className="absolute right-0 top-0 p-8 opacity-10 group-hover:scale-110 transition-transform">
                        <Key size={120} />
                    </div>
                    <div className="flex items-center gap-4 relative z-10">
                        <div className="p-3 bg-blue-500/20 rounded-2xl text-blue-400 group-hover:rotate-12 transition-transform">
                            <Key size={28} />
                        </div>
                        <div>
                            <h3 className="font-bold text-xl text-blue-400">
                                {isVi ? 'Kết nối Telegram & Sàn Giao Dịch' : 'Connect Telegram & Exchange APIs'}
                            </h3>
                            <p className="text-sm text-blue-300/60 font-medium">
                                {isVi ? 'Nhấn vào đây để nhập API Key và cấu hình Bot thông báo' : 'Click here to enter API Keys and configure Notification Bot'}
                            </p>
                        </div>
                    </div>
                </div>

                {/* 🧠 SECTION 1: PROPHET AI CONFIGURATION */}
                <div className="md:col-span-2 p-1 rounded-3xl bg-gradient-to-br from-[var(--primary)]/20 to-purple-500/20">
                    <div className="bg-[var(--bg-card)] rounded-[1.4rem] p-6 border border-[var(--glass-border)] h-full">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="p-3 bg-[var(--primary)]/10 rounded-xl border border-[var(--primary)]/20 text-[var(--primary)]">
                                <Brain size={24} />
                            </div>
                            <div>
                                <h3 className="font-bold text-xl text-[var(--text-primary)]">{isVi ? 'Trí tuệ Nhân tạo Prophet AI' : 'Prophet AI Intelligence'}</h3>
                                <p className="text-sm text-[var(--text-secondary)]">{isVi ? 'Cấu hình Neural Engine v23.0' : 'Neural Engine v23.0 Configuration'}</p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {/* SL Buffer */}
                            <div className="space-y-3">
                                <label className="text-xs font-bold text-[var(--text-secondary)] uppercase tracking-widest pl-1">
                                    {isVi ? 'Vùng đệm Stoploss (Buffer)' : 'Stoploss Buffer'}
                                </label>
                                <div className="relative group">
                                    <input
                                        type="number"
                                        step="0.1"
                                        value={aiConfig.slBuffer}
                                        onChange={(e) => setAiConfig({ ...aiConfig, slBuffer: parseFloat(e.target.value) })}
                                        className="w-full bg-[var(--bg-surface)] border border-[var(--glass-border)] rounded-xl py-3 px-4 font-mono font-bold text-lg text-[var(--primary)] focus:outline-none focus:border-[var(--primary)]/50 transition-all"
                                    />
                                    <div className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] font-bold text-xs">ATR</div>
                                </div>
                                <p className="text-[10px] text-[var(--text-secondary)] px-1">
                                    {isVi ? 'Tăng buffer giúp tránh quét râu, nhưng giảm R:R.' : 'Higher buffer avoids wicks, but reduces R:R.'}
                                </p>
                            </div>

                            {/* TP Ratio */}
                            <div className="space-y-3">
                                <label className="text-xs font-bold text-[var(--text-secondary)] uppercase tracking-widest pl-1">
                                    {isVi ? 'Tỷ lệ R:R mục tiêu' : 'Target R:R Ratio'}
                                </label>
                                <div className="relative group">
                                    <input
                                        type="number"
                                        step="0.1"
                                        value={aiConfig.tpRatio}
                                        onChange={(e) => setAiConfig({ ...aiConfig, tpRatio: parseFloat(e.target.value) })}
                                        className="w-full bg-[var(--bg-surface)] border border-[var(--glass-border)] rounded-xl py-3 px-4 font-mono font-bold text-lg text-[var(--success)] focus:outline-none focus:border-[var(--success)]/50 transition-all"
                                    />
                                    <div className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] font-bold text-xs">R</div>
                                </div>
                                <p className="text-[10px] text-[var(--text-secondary)] px-1">
                                    {isVi ? 'AI sẽ cố gắng tìm setup đạt tỷ lệ này.' : 'AI will prioritize setups meeting this ratio.'}
                                </p>
                            </div>

                            {/* Aggression Level */}
                            <div className="space-y-3">
                                <label className="text-xs font-bold text-[var(--text-secondary)] uppercase tracking-widest pl-1">
                                    {isVi ? 'Chế độ rủi ro' : 'Risk Appetite'}
                                </label>
                                <div className="flex bg-[var(--bg-surface)] p-1 rounded-xl border border-[var(--glass-border)]">
                                    {['conservative', 'balanced', 'aggressive'].map((mode) => {
                                        const labels = {
                                            conservative: { vi: 'An toàn', en: 'Conservative' },
                                            balanced: { vi: 'Cân bằng', en: 'Balanced' },
                                            aggressive: { vi: 'Mạo hiểm', en: 'Aggressive' }
                                        };
                                        return (
                                            <button
                                                key={mode}
                                                onClick={() => setAiConfig({ ...aiConfig, riskMode: mode })}
                                                className={`flex-1 py-2 rounded-lg font-bold text-[10px] uppercase transition-all ${aiConfig.riskMode === mode
                                                    ? (mode === 'aggressive' ? 'bg-[var(--danger)] text-white' : (mode === 'balanced' ? 'bg-[var(--primary)] text-white' : 'bg-[var(--success)] text-white'))
                                                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}
                                            >
                                                {isVi ? labels[mode].vi : labels[mode].en}
                                            </button>
                                        );
                                    })}
                                </div>
                                <p className="text-[10px] text-[var(--text-secondary)] px-1">
                                    {aiConfig.riskMode === 'aggressive' ? (isVi ? '⚠️ Chấp nhận rủi ro cao để tối đa lợi nhuận.' : '⚠️ High risk for max profit.') : (isVi ? '🛡️ Ưu tiên bảo toàn vốn.' : '🛡️ Capital preservation priority.')}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* ☁️ SECTION 2: CLOUD SYNC */}
                <div className="md:col-span-2 glass-card p-6 rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-card)]/50">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 bg-cyan-500/20 rounded-lg text-cyan-400">
                            <Cloud size={20} />
                        </div>
                        <div className="flex-1">
                            <h3 className="font-bold text-lg text-cyan-400">{isVi ? 'Sao lưu & Đồng bộ Cloud' : 'Cloud Backup & Sync'}</h3>
                            <p className="text-xs text-[var(--text-secondary)]">{isVi ? 'Lưu trữ mã hóa Firebase' : 'Firebase Encrypted Storage'}</p>
                        </div>
                        {syncStatus?.lastCloudBackup && (
                            <div className="text-right text-xs text-[var(--text-secondary)]">
                                <p className="font-bold">{isVi ? 'Lần backup cuối' : 'Last backup'}</p>
                                <p className="text-cyan-400 font-mono">{new Date(syncStatus.lastCloudBackup).toLocaleString('vi-VN')}</p>
                            </div>
                        )}
                    </div>

                    <div className="flex flex-wrap gap-3">
                        <button
                            onClick={handleBackup}
                            disabled={isSyncing}
                            className="flex items-center gap-2 px-5 py-3 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-xl transition-all disabled:opacity-50 shadow-lg shadow-cyan-900/20"
                        >
                            {isSyncing ? <RotateCcw className="animate-spin" size={18} /> : <CloudUpload size={18} />}
                            {isSyncing ? (isVi ? 'Đang đồng bộ...' : 'Syncing...') : (isVi ? 'Sao lưu lên Cloud' : 'Backup to Cloud')}
                        </button>
                        <button
                            onClick={handleRestore}
                            disabled={isSyncing || !syncStatus?.hasCloudData}
                            className="flex items-center gap-2 px-5 py-3 bg-[var(--bg-surface)] border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10 font-bold rounded-xl transition-all disabled:opacity-50"
                        >
                            <CloudDownload size={18} />
                            {isVi ? 'Đồng bộ về máy' : 'Restore from Cloud'}
                        </button>
                    </div>

                    {syncStatus?.cloudTradeCount > 0 && (
                        <div className="mt-4 flex items-center gap-2 text-xs text-cyan-400/80 bg-cyan-500/5 p-2 rounded-lg border border-cyan-500/10 w-fit">
                            <Shield size={12} />
                            <span>{syncStatus.cloudTradeCount} trades {isVi ? 'được bảo vệ trên cloud' : 'secured on cloud'}</span>
                        </div>
                    )}
                </div>

                {/* 🎨 SECTION 3: SYSTEM SETTINGS */}
                <div className="glass-card p-6 rounded-2xl border border-[var(--glass-border)] space-y-4">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-blue-500/20 rounded-lg text-blue-400">
                            <Globe size={20} />
                        </div>
                        <h3 className="font-bold text-lg text-[var(--text-primary)]">{isVi ? 'Ngôn ngữ' : 'Language'}</h3>
                    </div>
                    <div className="flex gap-2">
                        <button
                            onClick={() => { updateField('language', 'vi'); handleSave({ ...appConfig, language: 'vi' }); }}
                            className={`flex-1 py-3 rounded-xl font-bold transition-all ${appConfig.language === 'vi' ? 'bg-[var(--primary)] text-white shadow-lg' : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--glass-border)]'}`}
                        >
                            🇻🇳 Tiếng Việt
                        </button>
                        <button
                            onClick={() => { updateField('language', 'en'); handleSave({ ...appConfig, language: 'en' }); }}
                            className={`flex-1 py-3 rounded-xl font-bold transition-all ${appConfig.language === 'en' ? 'bg-[var(--primary)] text-white shadow-lg' : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--glass-border)]'}`}
                        >
                            🇬🇧 English
                        </button>
                    </div>
                </div>

                {/* Theme Card */}
                <div className="glass-card p-6 rounded-2xl border border-[var(--glass-border)] space-y-4">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-purple-500/20 rounded-lg text-purple-400">
                            {appConfig.theme === 'dark' ? <Moon size={20} /> : <Sun size={20} />}
                        </div>
                        <h3 className="font-bold text-lg text-[var(--text-primary)]">{isVi ? 'Giao diện' : 'Appearance'}</h3>
                    </div>
                    <button
                        onClick={toggleTheme}
                        className="w-full py-3 rounded-xl font-bold bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--glass-border)] hover:border-[var(--primary)]/50 transition-all flex items-center justify-center gap-3"
                    >
                        {appConfig.theme === 'dark' ? (
                            <><Sun size={18} className="text-amber-400" /> {isVi ? 'Chuyển sang Chế độ Sáng' : 'Switch to Light Mode'}</>
                        ) : (
                            <><Moon size={18} className="text-blue-400" /> {isVi ? 'Chuyển sang Chế độ Tối' : 'Switch to Dark Mode'}</>
                        )}
                    </button>
                </div>

                {/* 💰 SECTION 4: DATA & CURRENCY */}
                <div className="glass-card p-6 rounded-2xl border border-[var(--glass-border)] space-y-6 md:col-span-2">
                    <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-[var(--success)]/20 rounded-lg text-[var(--success)]">
                                <DollarSign size={20} />
                            </div>
                            <h3 className="font-bold text-lg text-[var(--text-primary)]">{isVi ? 'Dữ liệu & Tiền tệ' : 'Data & Currency'}</h3>
                        </div>
                        <button
                            onClick={fetchVndRate}
                            disabled={isFetchingRate}
                            className="text-xs font-bold text-[var(--accent)] hover:text-blue-300 transition-colors flex items-center gap-1 uppercase tracking-wider"
                        >
                            {isFetchingRate ? <RotateCcw className="animate-spin" size={12} /> : <RefreshCw size={12} />}
                            {isFetchingRate ? 'Updating...' : (isVi ? 'Cập nhật tỷ giá' : 'Update Rate')}
                        </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <label className="text-xs font-bold text-[var(--text-secondary)] uppercase tracking-widest pl-1">
                                {isVi ? 'Đơn vị hiển thị' : 'Currency Display'}
                            </label>
                            <div className="flex bg-[var(--bg-surface)] p-1 rounded-xl border border-[var(--glass-border)]">
                                {['USDT', 'VND'].map((cur) => (
                                    <button
                                        key={cur}
                                        onClick={() => { updateField('currency', cur); handleSave({ ...appConfig, currency: cur }); }}
                                        className={`flex-1 py-2 rounded-lg font-bold text-sm transition-all ${appConfig.currency === cur ? 'bg-[var(--success)] text-white shadow-md' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}
                                    >
                                        {cur}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-xs font-bold text-[var(--text-secondary)] uppercase tracking-widest pl-1">
                                {isVi ? 'Tỷ giá (VND/USDT)' : 'Exchange Rate'}
                            </label>
                            <div className="relative group">
                                <input
                                    type="number"
                                    value={appConfig.vndRate}
                                    onChange={(e) => updateField('vndRate', parseInt(e.target.value) || 0)}
                                    // onBlur={() => handleSave()}
                                    className="w-full bg-[var(--bg-surface)] border border-[var(--glass-border)] rounded-xl py-3 px-4 font-mono font-bold text-lg text-[var(--primary)] focus:outline-none focus:border-[var(--primary)]/50 transition-all"
                                />
                                <div className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] font-bold text-xs">VND</div>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-xs font-bold text-[var(--text-secondary)] uppercase tracking-widest pl-1">
                                {isVi ? 'Phí giao dịch' : 'Trading Fee'}
                            </label>
                            <div className="relative group">
                                <input
                                    type="number"
                                    step="0.001"
                                    value={appConfig.tradingFee}
                                    onChange={(e) => updateField('tradingFee', parseFloat(e.target.value) || 0)}
                                    // onBlur={() => handleSave()}
                                    className="w-full bg-[var(--bg-surface)] border border-[var(--glass-border)] rounded-xl py-3 px-4 font-mono font-bold text-lg text-[var(--warning)] focus:outline-none focus:border-[var(--warning)]/50 transition-all"
                                />
                                <div className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] font-bold text-xs">%</div>
                            </div>
                        </div>

                        {/* Data Provider Selection */}
                        <div className="md:col-span-2 mt-4 space-y-2">
                            <label className="text-xs font-bold text-[var(--text-secondary)] uppercase tracking-widest pl-1">
                                {isVi ? 'Nguồn dữ liệu thị trường' : 'Market Data Source'}
                            </label>
                            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                                {['okx', 'binance', 'bybit', 'bitget', 'bingx'].map((provider) => (
                                    <button
                                        key={provider}
                                        onClick={() => { updateField('activeProvider', provider); handleSave({ ...appConfig, activeProvider: provider }); }}
                                        className={`p-3 rounded-xl border transition-all flex flex-col items-center gap-1 ${appConfig.activeProvider === provider
                                            ? 'border-[var(--primary)] bg-[var(--primary)]/10 text-[var(--primary)]'
                                            : 'border-[var(--glass-border)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--primary)]/30'}`}
                                    >
                                        <span className="text-sm font-black uppercase italic tracking-wider">{provider}</span>
                                        <div className={`w-2 h-2 rounded-full ${appConfig.activeProvider === provider ? 'bg-[var(--primary)]' : 'bg-transparent'}`}></div>
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                {/* 🎨 SECTION 5: EXPERIENCE */}
                <div className="glass-card p-6 rounded-2xl border border-[var(--glass-border)] space-y-6 md:col-span-2">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-indigo-500/20 rounded-lg text-indigo-400">
                            <Activity size={20} />
                        </div>
                        <h3 className="font-bold text-lg text-[var(--text-primary)]">{isVi ? 'Trải nghiệm & Hiệu ứng' : 'Experience & Effects'}</h3>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Toggle Particles */}
                        <div className="flex items-center justify-between p-4 bg-[var(--bg-surface)] rounded-xl border border-[var(--glass-border)]">
                            <div>
                                <p className="font-bold text-[var(--text-primary)]">{isVi ? 'Hiệu ứng Lễ hội' : 'Season Effects'}</p>
                                <p className="text-xs text-[var(--text-secondary)]">{isVi ? 'Hoa đào, tuyết rơi (Tự động)' : 'Falling snow, blossoms (Auto)'}</p>
                            </div>
                            <button
                                onClick={() => {
                                    const val = !appConfig.showParticles;
                                    updateField('showParticles', val);
                                    handleSave({ ...appConfig, showParticles: val });
                                }}
                                className={`w-12 h-6 rounded-full transition-all relative ${appConfig.showParticles !== false ? 'bg-[var(--success)]' : 'bg-[var(--bg-surface)] border border-[var(--glass-border)]'}`}
                            >
                                <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all shadow-sm ${appConfig.showParticles !== false ? 'left-7' : 'left-1'}`}></div>
                            </button>
                        </div>

                        {/* Toggle Pets */}
                        <div className="flex items-center justify-between p-4 bg-[var(--bg-surface)] rounded-xl border border-[var(--glass-border)]">
                            <div>
                                <p className="font-bold text-[var(--text-primary)]">{isVi ? 'Bò & Gấu tư vấn' : 'Bull & Bear Pets'}</p>
                                <p className="text-xs text-[var(--text-secondary)]">{isVi ? 'Lời khuyên vui nhộn' : 'Funny trading reminders'}</p>
                            </div>
                            <button
                                onClick={() => {
                                    const val = !appConfig.showPets;
                                    updateField('showPets', val);
                                    handleSave({ ...appConfig, showPets: val });
                                }}
                                className={`w-12 h-6 rounded-full transition-all relative ${appConfig.showPets !== false ? 'bg-[var(--success)]' : 'bg-[var(--bg-surface)] border border-[var(--glass-border)]'}`}
                            >
                                <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all shadow-sm ${appConfig.showPets !== false ? 'left-7' : 'left-1'}`}></div>
                            </button>
                        </div>

                        {/* Forced Season Selection */}
                        <div className="md:col-span-2 space-y-3">
                            <label className="text-xs font-bold text-[var(--text-secondary)] uppercase tracking-widest pl-1">
                                {isVi ? 'Chế độ hiển thị giao diện (Theme lễ hội)' : 'Seasonal Theme Mode'}
                            </label>
                            <div className="flex flex-wrap gap-2">
                                {[
                                    { id: 'auto', label: '🔄 Auto' },
                                    { id: 'theme-tet', label: '🧧 Tết' },
                                    { id: 'theme-midautumn', label: '🌕 Trung Thu' },
                                    { id: 'theme-newyear', label: '🎇 New Year' },
                                    { id: 'theme-christmas', label: '🎄 Xmas' },
                                    { id: 'theme-spring', label: '🌸 Xuân' },
                                    { id: 'theme-summer', label: '☀️ Hạ' },
                                    { id: 'theme-autumn', label: '🍂 Thu' },
                                    { id: 'theme-winter', label: '❄️ Đông' }
                                ].map((s) => (
                                    <button
                                        key={s.id}
                                        onClick={() => {
                                            updateField('forcedSeason', s.id);
                                            handleSave({ ...appConfig, forcedSeason: s.id });
                                        }}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${appConfig.forcedSeason === s.id || (!appConfig.forcedSeason && s.id === 'auto')
                                            ? 'bg-[var(--accent)] border-[var(--accent)] text-white shadow-lg'
                                            : 'bg-[var(--bg-surface)] border-[var(--glass-border)] text-[var(--text-secondary)] hover:border-[var(--accent)]/50'
                                            }`}
                                    >
                                        {s.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Recalculate Utility */}
                <div className="glass-card p-6 rounded-2xl border border-[var(--warning)]/30 bg-[var(--warning)]/5 space-y-4 md:col-span-2">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-[var(--warning)]/20 rounded-xl text-[var(--warning)] shrink-0">
                            <Zap size={24} />
                        </div>
                        <div className="flex-1">
                            <h3 className="font-bold text-lg text-[var(--warning)]">
                                {isVi ? 'Đồng bộ hóa lại Lịch sử' : 'Recalculate Trade History'}
                            </h3>
                            <p className="text-sm text-[var(--text-secondary)] mt-1">
                                {isVi
                                    ? 'Cập nhật lại PnL cho toàn bộ lệnh cũ dựa trên % phí giao dịch mới.'
                                    : 'Recalculate PnL for all past trades based on the new fee %.'}
                            </p>
                        </div>
                        <button
                            onClick={recalculateAllTrades}
                            className="px-6 py-3 bg-[var(--warning)] hover:brightness-110 text-black font-bold rounded-xl transition-all shadow-lg active:scale-95 whitespace-nowrap"
                        >
                            {isVi ? 'CHẠY NGAY' : 'RUN NOW'}
                        </button>
                    </div>
                </div>

            </div>

            <div className="fixed bottom-0 left-0 right-0 p-4 bg-[var(--bg-main)]/80 backdrop-blur-md border-t border-[var(--glass-border)] flex justify-center z-50">
                <button
                    onClick={() => handleSave()}
                    className="flex items-center gap-2 px-12 py-3 bg-gradient-to-r from-[var(--primary)] to-[var(--accent)] text-white font-bold rounded-xl shadow-xl hover:scale-105 transition-transform active:scale-95"
                >
                    <Save size={20} />
                    {isVi ? 'LƯU TẤT CẢ' : 'SAVE ALL SETTINGS'}
                </button>
            </div>
        </div>
    );
}
