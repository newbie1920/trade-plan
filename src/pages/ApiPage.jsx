import { useState, useEffect } from 'react';
import { Key, Shield, Eye, EyeOff, Save, CheckCircle, AlertCircle, AlertTriangle, RefreshCw, Bot, Send, Bell, Settings, Trash2 } from 'lucide-react';
import { store } from '../lib/store';
import { telegramService } from '../lib/telegramService';
import { syncTrades } from '../lib/syncService';
import { toast } from '../lib/toast';

export default function ApiPage() {
    const [configs, setConfigs] = useState({
        okx: { apiKey: '', secretKey: '', passphrase: '' },
        binance: { apiKey: '', secretKey: '' },
        bybit: { apiKey: '', secretKey: '' },
        bitget: { apiKey: '', secretKey: '', passphrase: '' },
        bitfinex: { apiKey: '', secretKey: '' },
        bingx: { apiKey: '', secretKey: '' }
    });
    const [activeProvider, setActiveProvider] = useState('okx');
    const [activeTab, setActiveTab] = useState('exchanges'); // 'exchanges', 'gemini', 'telegram'
    const [showKeys, setShowKeys] = useState(false);
    const [isSaved, setIsSaved] = useState(false);
    const [isTelegramTesting, setIsTelegramTesting] = useState(false);
    const [isManualSyncing, setIsManualSyncing] = useState(false);
    const [appConfig, setAppConfig] = useState({
        language: 'vi',
        geminiApiKeys: [],
        geminiApiKey: '',
        telegramBotToken: '',
        telegramChatId: '',
        telegramDailyReport: false,
        telegramDrawdownAlert: false
    });

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        // Default configurations
        const defaultConfigs = {
            okx: { apiKey: '', secretKey: '', passphrase: '' },
            binance: { apiKey: '', secretKey: '' },
            bybit: { apiKey: '', secretKey: '' },
            bitget: { apiKey: '', secretKey: '', passphrase: '' },
            bitfinex: { apiKey: '', secretKey: '' },
            bingx: { apiKey: '', secretKey: '' }
        };

        const savedConfigs = await store.get('apiConfigs', {});

        // Deep merge logic to ensure all keys exist
        const mergedConfigs = { ...defaultConfigs };
        Object.keys(defaultConfigs).forEach(provider => {
            mergedConfigs[provider] = {
                ...defaultConfigs[provider],
                ...(savedConfigs[provider] || {})
            };
        });

        setConfigs(mergedConfigs);

        const defaultAppConfig = {
            language: 'vi',
            activeProvider: 'okx',
            geminiApiKeys: [],
            geminiApiKey: '',
            telegramBotToken: '',
            telegramChatId: '',
            telegramDailyReport: false,
            telegramDrawdownAlert: false
        };

        const config = await store.get('appConfig', {});
        // Merge saved app config with defaults
        setAppConfig({ ...defaultAppConfig, ...config });

        setActiveProvider(config.activeProvider || 'okx');
    };

    const handleSave = async (updatedAppConfig = appConfig) => {
        await store.set('apiConfigs', configs);
        await store.set('appConfig', updatedAppConfig);

        // Also save to old location for compatibility
        if (activeProvider === 'okx') {
            await store.set('apiConfig', configs.okx);
        }

        setIsSaved(true);
        toast.success(appConfig.language === 'vi' ? 'Đã lưu cấu hình an toàn!' : 'Configuration saved securely!');
        window.dispatchEvent(new CustomEvent('appConfigChanged', { detail: updatedAppConfig }));
        setTimeout(() => setIsSaved(false), 2000);
    };

    const updateAppField = (field, value) => {
        const newConfig = { ...appConfig, [field]: value };
        setAppConfig(newConfig);
        return newConfig;
    };

    const handleTelegramTest = async () => {
        setIsTelegramTesting(true);
        const result = await telegramService.testConnection(
            appConfig.telegramBotToken,
            appConfig.telegramChatId
        );
        setIsTelegramTesting(false);
        if (result.success) {
            toast.success(result.message);
        } else {
            toast.error(result.message);
        }
    };

    const updateField = (provider, field, value) => {
        setConfigs(prev => ({
            ...prev,
            [provider]: {
                ...prev[provider],
                [field]: value
            }
        }));
    };

    return (
        <div className="max-w-5xl mx-auto space-y-8">
            <div className="flex justify-between items-end">
                <div>
                    <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-500">
                        {appConfig.language === 'vi' ? 'Cấu hình API' : 'API Configuration'}
                    </h1>
                    <p className="text-text-secondary mt-1">
                        {appConfig.language === 'vi' ? 'Kết nối an toàn với sàn giao dịch qua API Key' : 'Securely connect to exchanges via API Keys'}
                    </p>
                </div>
                {isSaved && (
                    <div className="flex items-center gap-2 text-green-400 animate-fadeIn bg-green-500/5 px-4 py-2 rounded-lg border border-green-500/20">
                        <CheckCircle size={18} />
                        <span className="font-bold text-xs uppercase tracking-tighter">Updated & Secured</span>
                    </div>
                )}
            </div>

            {/* Tab Selection */}
            <div className="flex gap-2 p-1 bg-[var(--bg-card)] border border-[var(--glass-border)] rounded-2xl w-fit">
                {[
                    { id: 'exchanges', label: appConfig.language === 'vi' ? 'Sàn giao dịch' : 'Exchanges', icon: Key },
                    { id: 'gemini', label: 'Gemini AI', icon: Bot },
                    { id: 'telegram', label: 'Telegram Bot', icon: Send }
                ].map(tab => {
                    const Icon = tab.icon;
                    return (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-sm transition-all ${activeTab === tab.id ? 'bg-blue-600 text-white shadow-lg' : 'text-text-secondary hover:text-text-primary hover:bg-[var(--glass-border)]'}`}
                        >
                            <Icon size={16} />
                            {tab.label}
                        </button>
                    );
                })}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                {activeTab === 'exchanges' && (
                    <>
                        {/* Sidebar - Provider Selection */}
                        <div className="lg:col-span-1 space-y-3">
                            {['okx', 'binance', 'bybit', 'bitget', 'bitfinex', 'bingx'].map(p => (
                                <button
                                    key={p}
                                    onClick={async () => {
                                        setActiveProvider(p);
                                        // Save to appConfig immediately
                                        const newConfig = { ...appConfig, activeProvider: p };
                                        setAppConfig(newConfig);
                                        await store.set('appConfig', newConfig);
                                        window.dispatchEvent(new CustomEvent('appConfigChanged', { detail: newConfig }));
                                        toast.success(appConfig.language === 'vi' ? `Đã chuyển sang ${p.toUpperCase()}` : `Switched to ${p.toUpperCase()}`);
                                    }}
                                    className={`w-full p-4 rounded-2xl border transition-all flex flex-col items-start gap-4 ${activeProvider === p
                                        ? 'bg-[var(--primary)] border-[var(--primary)] text-white shadow-xl shadow-[var(--primary)]/20 translate-x-2'
                                        : 'bg-[var(--bg-card)] border-[var(--glass-border)] text-[var(--text-secondary)] hover:bg-[var(--glass-border)]'}`}
                                >
                                    <span className="text-2xl font-black italic uppercase tracking-tighter">{p}</span>
                                    <div className={`text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded ${activeProvider === p ? 'bg-white/20 text-white' : 'bg-[var(--bg-surface)] text-[var(--text-muted)]'}`}>
                                        {!['okx', 'binance', 'bitget', 'bitfinex'].includes(p) ? 'Coming Soon' : (configs[p]?.apiKey ? 'Connected' : 'Not Set')}
                                    </div>
                                </button>
                            ))}

                            <div className="p-4 bg-amber-500/5 border border-amber-500/10 rounded-2xl mt-8">
                                <div className="flex items-center gap-2 text-amber-500 mb-2">
                                    <Shield size={16} />
                                    <span className="text-xs font-bold uppercase">{appConfig.language === 'vi' ? 'Bảo mật' : 'Security'}</span>
                                </div>
                                <p className="text-[10px] text-text-secondary leading-relaxed uppercase">
                                    {appConfig.language === 'vi'
                                        ? 'API Key được lưu trữ mã hóa cục bộ trên thiết bị của bạn. Không bao giờ gửi chìa khóa cho bất kỳ ai.'
                                        : 'API Keys are stored encrypted locally on your device. Never send keys to anyone.'}
                                </p>
                            </div>
                        </div>

                        {/* Main Content - Form */}
                        <div className="lg:col-span-3 space-y-6">
                            <div className="glass-card p-8 rounded-3xl border border-[var(--glass-border)] relative overflow-hidden">
                                {/* Decorative background logo */}
                                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-9xl font-black text-white/[0.02] uppercase italic pointer-events-none select-none">
                                    {activeProvider}
                                </div>

                                <div className="relative z-10 space-y-6">
                                    <div className="flex justify-between items-center mb-4">
                                        <h3 className="text-xl font-bold flex items-center gap-2 uppercase tracking-wide">
                                            <Key className="text-blue-400" size={20} />
                                            {activeProvider} Access Protocol
                                        </h3>
                                        <button
                                            onClick={() => setShowKeys(!showKeys)}
                                            className="p-2 rounded-lg bg-[var(--bg-card)] text-text-secondary hover:text-text-primary transition-colors border border-[var(--glass-border)]"
                                        >
                                            {showKeys ? <EyeOff size={18} /> : <Eye size={18} />}
                                        </button>
                                    </div>

                                    {/* API Key */}
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-text-secondary uppercase tracking-widest pl-1">API Key</label>
                                        <input
                                            type={showKeys ? 'text' : 'password'}
                                            value={configs[activeProvider].apiKey}
                                            onChange={(e) => updateField(activeProvider, 'apiKey', e.target.value)}
                                            placeholder="Enter your API Key"
                                            className="w-full bg-[var(--bg-dark)] border border-[var(--glass-border)] rounded-xl py-4 px-5 font-mono text-blue-400 focus:outline-none focus:border-blue-500/50 transition-all placeholder:text-slate-700"
                                        />
                                    </div>

                                    {/* Secret Key */}
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-text-secondary uppercase tracking-widest pl-1">Secret Key</label>
                                        <input
                                            type={showKeys ? 'text' : 'password'}
                                            value={configs[activeProvider].secretKey}
                                            onChange={(e) => updateField(activeProvider, 'secretKey', e.target.value)}
                                            placeholder="Enter your Secret Key"
                                            className="w-full bg-[var(--bg-dark)] border border-[var(--glass-border)] rounded-xl py-4 px-5 font-mono text-purple-400 focus:outline-none focus:border-blue-500/50 transition-all placeholder:text-slate-700"
                                        />
                                    </div>

                                    {/* Passphrase (OKX & Bitget) */}
                                    {(activeProvider === 'okx' || activeProvider === 'bitget') && (
                                        <div className="space-y-2 animate-fadeIn">
                                            <label className="text-xs font-bold text-text-secondary uppercase tracking-widest pl-1">Passphrase</label>
                                            <input
                                                type={showKeys ? 'text' : 'password'}
                                                value={configs[activeProvider].passphrase}
                                                onChange={(e) => updateField(activeProvider, 'passphrase', e.target.value)}
                                                placeholder="Enter your API Passphrase"
                                                className="w-full bg-[var(--bg-dark)] border border-[var(--glass-border)] rounded-xl py-4 px-5 font-mono text-emerald-400 focus:outline-none focus:border-blue-500/50 transition-all placeholder:text-slate-700"
                                            />
                                        </div>
                                    )}

                                    <div className="pt-6 border-t border-[var(--glass-border)] flex items-center justify-between">
                                        <div className="flex items-center gap-2 text-xs text-text-secondary italic">
                                            <AlertCircle size={14} className="text-blue-500" />
                                            <span>{appConfig.language === 'vi' ? 'Chế độ Read-Only được khuyến nghị' : 'Read-Only permissions recommended'}</span>
                                        </div>
                                        <button
                                            onClick={() => handleSave()}
                                            className="flex items-center gap-3 px-8 py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl shadow-lg shadow-blue-500/20 active:scale-95 transition-all"
                                        >
                                            <Save size={18} />
                                            {appConfig.language === 'vi' ? 'LƯU CẤU HÌNH' : 'SAVE CONFIGURATION'}
                                        </button>
                                    </div>
                                </div>
                            </div>

                            <div className="glass-card p-6 rounded-2xl border border-[var(--glass-border)] bg-blue-500/5 flex items-center justify-between group">
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 bg-blue-500/20 rounded-full flex items-center justify-center text-blue-400 group-hover:scale-110 transition-transform">
                                        <RefreshCw size={24} />
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-text-primary uppercase tracking-tight">
                                            {appConfig.language === 'vi' ? 'Đồng bộ lịch sử ngay' : 'Sync History Now'}
                                        </h4>
                                        <p className="text-xs text-text-secondary">
                                            {appConfig.language === 'vi' ? 'Thực hiện đồng bộ sâu thủ công cho sàn đang chọn' : 'Perform a manual deep sync for the active provider'}
                                        </p>
                                    </div>
                                </div>
                                <button
                                    disabled={isManualSyncing || !['okx', 'binance', 'bitget'].includes(activeProvider)}
                                    className={`px-6 py-2 rounded-lg font-bold text-sm transition-all shadow-lg ${isManualSyncing || !['okx', 'binance', 'bitget'].includes(activeProvider)
                                        ? 'bg-[var(--bg-dark)] text-[var(--text-muted)] border border-[var(--glass-border)] cursor-not-allowed'
                                        : 'bg-[var(--bg-card)] border border-blue-500/30 text-blue-400 hover:bg-blue-600 hover:text-white'
                                        }`}
                                    onClick={async () => {
                                        if (isManualSyncing) return;
                                        setIsManualSyncing(true);
                                        try {
                                            await syncTrades(false);
                                            toast.success(appConfig.language === 'vi' ? 'Đã hoàn tất đồng bộ! Ứng dụng sẽ khởi động lại...' : 'Sync completed! Reloading app...');
                                            setTimeout(() => window.location.reload(), 1500);
                                        } catch (error) {
                                            toast.error(appConfig.language === 'vi' ? 'Đồng bộ thất bại!' : 'Sync failed!');
                                        } finally {
                                            setIsManualSyncing(false);
                                        }
                                    }}
                                >
                                    {isManualSyncing
                                        ? (appConfig.language === 'vi' ? 'ĐANG XỬ LÝ...' : 'PROCESSING...')
                                        : (!['okx', 'binance', 'bitget'].includes(activeProvider)
                                            ? (appConfig.language === 'vi' ? 'CHƯA HỖ TRỢ' : 'NOT SUPPORTED YET')
                                            : (appConfig.language === 'vi' ? 'BẮT ĐẦU ĐỒNG BỘ' : 'START SYNC'))}
                                </button>
                            </div>
                        </div>
                    </>
                )}

                {activeTab === 'gemini' && (
                    <div className="lg:col-span-4 max-w-3xl mx-auto w-full space-y-6">
                        <div className="glass-card p-8 rounded-3xl border border-pink-500/30 bg-pink-500/5 space-y-6">
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-pink-500/20 rounded-2xl text-pink-400">
                                    <Bot size={32} />
                                </div>
                                <div>
                                    <h3 className="font-bold text-2xl text-pink-400">Gemini AI API Keys</h3>
                                    <p className="text-sm text-text-secondary italic">Rotating Multiple API Keys Protection</p>
                                </div>
                            </div>

                            <div className="space-y-4">
                                <label className="text-xs font-bold text-text-secondary uppercase tracking-widest pl-1">
                                    {appConfig.language === 'vi' ? 'Danh sách API Keys' : 'API Keys List'}
                                </label>

                                <div className="space-y-3">
                                    {(Array.isArray(appConfig.geminiApiKeys) ? appConfig.geminiApiKeys : [appConfig.geminiApiKey || '']).map((key, index) => (
                                        <div key={index} className="flex gap-3">
                                            <div className="flex items-center justify-center w-10 h-10 rounded-full bg-[var(--bg-surface)] text-pink-500 font-bold text-xs ring-1 ring-pink-500/20 shrink-0">
                                                #{index + 1}
                                            </div>
                                            <input
                                                type={showKeys ? 'text' : 'password'}
                                                value={key}
                                                placeholder={`AIzaSy... (Key ${index + 1})`}
                                                onChange={(e) => {
                                                    const newKeys = Array.isArray(appConfig.geminiApiKeys) ? [...appConfig.geminiApiKeys] : [appConfig.geminiApiKey || ''];
                                                    newKeys[index] = e.target.value.trim();
                                                    const updated = updateAppField('geminiApiKeys', newKeys);
                                                    if (index === 0) updateAppField('geminiApiKey', newKeys[0]);
                                                }}
                                                className="flex-1 bg-[var(--bg-dark)] border border-[var(--glass-border)] rounded-xl py-3 px-4 font-mono text-pink-400 focus:outline-none focus:border-pink-500/50"
                                            />
                                            <button
                                                onClick={() => {
                                                    const currentKeys = Array.isArray(appConfig.geminiApiKeys) ? appConfig.geminiApiKeys : [appConfig.geminiApiKey || ''];
                                                    if (currentKeys.length <= 1) {
                                                        updateAppField('geminiApiKeys', []);
                                                        updateAppField('geminiApiKey', '');
                                                    } else {
                                                        const newKeys = currentKeys.filter((_, i) => i !== index);
                                                        updateAppField('geminiApiKeys', newKeys);
                                                        updateAppField('geminiApiKey', newKeys[0] || '');
                                                    }
                                                }}
                                                className="p-3 text-text-secondary hover:text-red-400 hover:bg-red-400/10 rounded-xl transition-colors"
                                            >
                                                <Trash2 size={20} />
                                            </button>
                                        </div>
                                    ))}
                                </div>

                                <button
                                    onClick={() => {
                                        const currentKeys = Array.isArray(appConfig.geminiApiKeys) ? [...appConfig.geminiApiKeys] : (appConfig.geminiApiKey ? [appConfig.geminiApiKey] : []);
                                        updateAppField('geminiApiKeys', [...currentKeys, '']);
                                    }}
                                    className="w-full py-4 border border-dashed border-pink-500/30 rounded-2xl text-sm font-bold text-pink-400 hover:bg-pink-500/5 transition-all flex items-center justify-center gap-2"
                                >
                                    <Settings size={18} />
                                    {appConfig.language === 'vi' ? '+ THÊM KHÓA API MỚI' : '+ ADD NEW API KEY'}
                                </button>
                            </div>

                            <div className="pt-6 border-t border-[var(--glass-border)] flex items-center justify-between">
                                <p className="text-xs text-text-secondary">
                                    💡 {appConfig.language === 'vi' ? 'Lấy API key miễn phí tại' : 'Get free API key at'}{' '}
                                    <a href="https://aistudio.google.com" target="_blank" className="text-pink-400 hover:underline">aistudio.google.com</a>
                                </p>
                                <button
                                    onClick={() => handleSave()}
                                    className="px-10 py-3 bg-pink-600 hover:bg-pink-500 text-white font-bold rounded-xl shadow-lg shadow-pink-500/20 active:scale-95 transition-all"
                                >
                                    {appConfig.language === 'vi' ? 'LƯU GEMINI CONFIG' : 'SAVE GEMINI CONFIG'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'telegram' && (
                    <div className="lg:col-span-4 max-w-3xl mx-auto w-full space-y-6">
                        <div className="glass-card p-8 rounded-3xl border border-purple-500/30 bg-purple-500/5 space-y-8">
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-purple-500/20 rounded-2xl text-purple-400">
                                    <Send size={32} />
                                </div>
                                <div>
                                    <h3 className="font-bold text-2xl text-purple-400">Telegram Bot Notifications</h3>
                                    <p className="text-sm text-text-secondary italic">Real-time alerts & daily reports</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-text-secondary uppercase tracking-widest pl-1">Bot Token</label>
                                    <input
                                        type={showKeys ? 'text' : 'password'}
                                        value={appConfig.telegramBotToken || ''}
                                        onChange={(e) => updateAppField('telegramBotToken', e.target.value)}
                                        placeholder="123456:ABC-DEF..."
                                        className="w-full bg-[var(--bg-dark)] border border-[var(--glass-border)] rounded-xl py-4 px-5 font-mono text-purple-400 focus:outline-none focus:border-purple-500/50 transition-all placeholder:text-[var(--text-muted)]"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-text-secondary uppercase tracking-widest pl-1">Chat ID</label>
                                    <input
                                        type="text"
                                        value={appConfig.telegramChatId || ''}
                                        onChange={(e) => updateAppField('telegramChatId', e.target.value)}
                                        placeholder="123456789"
                                        className="w-full bg-[var(--bg-dark)] border border-[var(--glass-border)] rounded-xl py-4 px-5 font-mono text-blue-400 focus:outline-none focus:border-purple-500/50 transition-all placeholder:text-slate-800"
                                    />
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-6 p-6 bg-[var(--bg-surface)] rounded-2xl border border-[var(--glass-border)]">
                                <div className="flex gap-4">
                                    <button
                                        onClick={() => {
                                            const val = !appConfig.telegramDailyReport;
                                            updateAppField('telegramDailyReport', val);
                                        }}
                                        className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-xs uppercase transition-all ${appConfig.telegramDailyReport ? 'bg-green-600 text-white shadow-lg' : 'bg-[var(--bg-card)] text-[var(--text-muted)] border border-[var(--glass-border)]'}`}
                                    >
                                        <CheckCircle size={16} />
                                        Daily Report
                                    </button>
                                    <button
                                        onClick={() => {
                                            const val = !appConfig.telegramDrawdownAlert;
                                            updateAppField('telegramDrawdownAlert', val);
                                        }}
                                        className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-xs uppercase transition-all ${appConfig.telegramDrawdownAlert ? 'bg-red-600 text-white shadow-lg' : 'bg-[var(--bg-card)] text-[var(--text-muted)] border border-[var(--glass-border)]'}`}
                                    >
                                        <AlertTriangle size={16} />
                                        Drawdown Alert
                                    </button>
                                </div>

                                <button
                                    onClick={handleTelegramTest}
                                    disabled={isTelegramTesting || !appConfig.telegramBotToken || !appConfig.telegramChatId}
                                    className="flex items-center gap-2 px-8 py-3 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-xl shadow-lg shadow-purple-500/20 active:scale-95 transition-all disabled:opacity-50"
                                >
                                    <Bell size={18} />
                                    {isTelegramTesting ? '...' : (appConfig.language === 'vi' ? 'TEST KẾT NỐI' : 'TEST CONNECTION')}
                                </button>
                            </div>

                            <div className="pt-6 border-t border-[var(--glass-border)] flex items-center justify-between">
                                <p className="text-xs text-text-secondary leading-relaxed">
                                    💡 {appConfig.language === 'vi' ? 'Tạo bot từ @BotFather trên Telegram để lấy Token. Dùng ID của bạn để nhận tin nhắn riêng tư.' : 'Create bot via @BotFather. Use your Chat ID for direct messages.'}
                                </p>
                                <button
                                    onClick={() => handleSave()}
                                    className="px-10 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl shadow-lg shadow-indigo-500/20 active:scale-95 transition-all"
                                >
                                    {appConfig.language === 'vi' ? 'LƯU TELEGRAM CONFIG' : 'SAVE TELEGRAM CONFIG'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>

        </div >
    );
}
