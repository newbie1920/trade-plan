import { useEffect } from 'react';
import { store } from '../../lib/store';
import okxService from '../../lib/marketService';
import evolutionService from '../../lib/evolutionService';
import CORRELATION from '../../lib/ai/correlationEngine';
import SESSION_MANAGER from '../../lib/ai/sessionManager';
import { notificationStore } from '../../lib/notificationStore';
import { tradeBrain } from '../../lib/tradeBrain';

export default function BackgroundAI() {
    const refreshAnalysis = async () => {
        try {
            // Reload Config & Trades
            const config = await store.get('appConfig', { language: 'vi', theme: 'dark', activeProvider: 'okx' });

            const provider = config.activeProvider || 'okx';
            const savedTrades = await store.get(`trades_${provider}`, []);

            const trades = Array.isArray(savedTrades) ? savedTrades : [];

            // v25.0: Session Heartbeat
            await SESSION_MANAGER.start(); // Ensure a session is running if AI is active

            // 1. Fetch Market Data for BOTH Assets (Cache Warmup)
            const [btc, xau] = await Promise.all([
                okxService.fetchMarketData('BTCUSDT'),
                okxService.fetchMarketData('XAU-USDT-SWAP')
            ]);

            // v25.0: Multi-Asset Correlation Check
            // We need candles to check correlation, not just current price
            try {
                const [btcCandles, xauCandles] = await Promise.all([
                    okxService.fetchCandlesExt('BTC', '4H', 100),
                    okxService.fetchCandlesExt('XAU', '4H', 100)
                ]);

                if (btcCandles && xauCandles) {
                    const analysis = CORRELATION.analyze(btcCandles, xauCandles);
                    console.log(`BackgroundAI: Correlation Regime = ${analysis.regime} (r=${analysis.r})`);

                    if (analysis.divergence) {
                        notificationStore.addAlert({
                            title: 'Correlation Shock Detected',
                            message: `BTC & XAU are ${analysis.shift}. Previous r=${analysis.prevR}, Current r=${analysis.r}. Caution advised.`,
                            severity: 'warning'
                        });
                    }
                }
            } catch (e) {
                console.warn("BackgroundAI: Correlation check failed", e);
            }

            // 2. Analyze Psychology (Updates Internal State)
            evolutionService.analyzePsychology(trades);

            // 3. Optional: Trigger specific AI notifications or events here if needed
            // For now, we just log that the heartbeat is active
            console.log("Background AI: Dual-Core Cycle Complete", new Date().toLocaleTimeString());

        } catch (err) {
            console.error("Background AI Error:", err);
        }
    };

    useEffect(() => {
        refreshAnalysis(); // Initial Load

        // Auto-Refresh Every 60 Seconds
        const interval = setInterval(refreshAnalysis, 60000);
        return () => clearInterval(interval);
    }, []);

    return null; // Renderless Component
}
