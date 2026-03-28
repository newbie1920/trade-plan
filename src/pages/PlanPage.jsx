import { useState, useEffect, lazy, Suspense } from 'react';
import { motion } from 'framer-motion';
import { TrendingUp, Coins, Calendar, History, BarChart3, Zap } from 'lucide-react';
import { store } from '../lib/store';
import { getOptimalTradingSchedule } from '../lib/geminiService';

const AITradingPlanGenerator = lazy(() => import('../components/ai/AITradingPlanGenerator.jsx'));
const TradingScheduleAdvisor = lazy(() => import('../components/trading/TradingScheduleAdvisor.jsx'));
const PlanArchiver = lazy(() => import('../components/trading/PlanArchiver.jsx'));
const TradingViewChart = lazy(() => import('../components/trading/TradingViewChart.jsx'));
const AISessionDashboard = lazy(() => import('../components/ai/AISessionDashboard.jsx'));

export default function PlanPage() {
    const [activeTab, setActiveTab] = useState('analysis');
    const [appConfig, setAppConfig] = useState({ language: 'vi' });
    const [trades, setTrades] = useState([]);
    const [schedule, setSchedule] = useState(null);

    useEffect(() => {
        loadData();
        const handleConfigChange = (event) => {
            setAppConfig(event.detail);
        };
        window.addEventListener('appConfigChanged', handleConfigChange);
        return () => {
            window.removeEventListener('appConfigChanged', handleConfigChange);
        };
    }, []);

    const loadData = async () => {
        const config = await store.get('appConfig', { language: 'vi', activeProvider: 'okx' });
        setAppConfig(config);

        const provider = config.activeProvider || 'okx';
        const savedTrades = await store.get(`trades_${provider}`, []);
        const validTrades = Array.isArray(savedTrades) ? savedTrades : [];
        setTrades(validTrades);

        // Calculate schedule
        const scheduleData = getOptimalTradingSchedule(validTrades);
        setSchedule(scheduleData);
    };

    const isVi = appConfig.language === 'vi';

    const tabs = [
        { id: 'analysis', label: isVi ? 'Phân Tích AI' : 'AI Analysis', icon: TrendingUp, color: 'indigo' },
        { id: 'chart', label: isVi ? 'Biểu đồ' : 'Chart', icon: BarChart3, color: 'blue' },
        { id: 'archive', label: isVi ? 'Lưu Trữ' : 'Archive', icon: History, iconImport: true, color: 'emerald' },
        { id: 'session', label: isVi ? 'Phiên Trade' : 'Session', icon: Zap, color: 'amber' },
        { id: 'schedule', label: isVi ? 'Lịch Trade' : 'Schedule', icon: Calendar, color: 'purple' }
    ];

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-7xl mx-auto p-4"
        >
            {/* Tab Selection */}
            <div className="flex flex-wrap gap-3 mb-8 justify-center">
                {tabs.map(tab => {
                    const Icon = tab.icon;
                    const isActive = activeTab === tab.id;
                    return (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`flex items-center gap-3 px-6 py-3 rounded-2xl font-black transition-all duration-300 transform ${isActive
                                ? `bg-gradient-to-r from-${tab.color}-600 to-${tab.color === 'indigo' ? 'purple' : tab.color === 'emerald' ? 'teal' : 'sky'}-600 text-white shadow-xl shadow-${tab.color}-500/20`
                                : 'bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-primary)] border border-[var(--glass-border)]'
                                }`}
                        >
                            <Icon size={18} className={isActive ? 'animate-pulse' : ''} />
                            <span className="text-xs uppercase tracking-widest">{tab.label}</span>
                        </button>
                    );
                })}
            </div>

            {/* Render selected content */}
            <div className="animate-fadeIn">
                <Suspense fallback={
                    <div className="h-64 flex items-center justify-center">
                        <div className="flex flex-col items-center gap-4">
                            <div className="w-10 h-10 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                            <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Loading Module...</span>
                        </div>
                    </div>
                }>
                    {/* Pre-render all tabs but hide inactive ones to avoid reload */}
                    <div style={{ display: activeTab === 'analysis' ? 'block' : 'none' }}>
                        <Suspense fallback={null}>
                            <AITradingPlanGenerator trades={trades} language={appConfig.language} />
                        </Suspense>
                    </div>

                    <div style={{ display: activeTab === 'chart' ? 'block' : 'none' }}>
                        <div className="h-[70vh] glass rounded-3xl overflow-hidden border border-[var(--glass-border)] shadow-2xl">
                            {/* Watchlist logic: Extract unique symbols and format for TradingView */}
                            <TradingViewChart
                                symbol="BINANCE:BTCUSDT"
                                isVisible={activeTab === 'chart'}
                                watchlist={[
                                    // Global Indices & Dominance (From Reference Image)
                                    "OKX:XAUTUSDT",
                                    "BINANCE:BTCUSDT",
                                    "BINANCE:ETHUSDT",
                                    "SP:SPX",
                                    "NASDAQ:NDX",
                                    "DJ:DJI",
                                    "CRYPTOCAP:BTC.D",
                                    // Dynamic Assets From History
                                    ...new Set(trades.map(t => {
                                        if (!t.symbol) return null;
                                        const s = t.symbol.replace(/-/g, '').replace('SWAP', '');
                                        if (s.includes('XAU')) return `OKX:XAUUSDT`;
                                        if (s === 'USDT' || s === 'USD') return null;
                                        return `BINANCE:${s}`;
                                    }).filter(Boolean))
                                ].slice(0, 15)}
                            />
                        </div>
                    </div>

                    <div style={{ display: activeTab === 'archive' ? 'block' : 'none' }}>
                        <div className="max-w-5xl mx-auto">
                            <PlanArchiver language={appConfig.language} />
                        </div>
                    </div>

                    <div style={{ display: activeTab === 'schedule' ? 'block' : 'none' }}>
                        <TradingScheduleAdvisor
                            schedule={schedule}
                            language={appConfig.language}
                        />
                    </div>

                    <div style={{ display: activeTab === 'session' ? 'block' : 'none' }}>
                        <div className="max-w-6xl mx-auto">
                            <AISessionDashboard language={appConfig.language} />
                        </div>
                    </div>
                </Suspense>
            </div>
        </motion.div>
    );
}
