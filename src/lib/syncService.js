
import { store } from './store';

let isSyncing = false;

export const syncTrades = async (silent = true) => {
    if (isSyncing) return;
    isSyncing = true;
    try {
        if (!window.electronAPI) {
            if (!silent) console.error('Electron API not available');
            return;
        }

        const appConfig = await store.get('appConfig', { activeProvider: 'okx' });
        const provider = appConfig.activeProvider || 'okx';
        const multiConfig = await store.get('apiConfigs');
        const apiConfig = multiConfig ? multiConfig[provider] : await store.get('apiConfig');

        if (!apiConfig || !apiConfig.apiKey) {
            if (!silent) console.error(`API config for ${provider} not found`);
            return;
        }

        const key = `trades_${provider}`;
        let trades = await store.get(key, []);

        // Migration support
        if (!trades && provider === 'okx') {
            trades = await store.get('trades', []);
        }

        const existingIds = trades.map(t => t.id);
        const syncLimit = 100; // Default limit for auto-sync

        let newFuturesTrades = [];
        let newSpotTrades = [];

        // Sync Futures
        try {
            if (provider === 'okx') {
                newFuturesTrades = await window.electronAPI.fetchOKXHistory({
                    ...apiConfig,
                    existingIds,
                    syncLimit
                });
            } else if (provider === 'binance') {
                newFuturesTrades = await window.electronAPI.fetchBinanceHistory({
                    ...apiConfig,
                    existingIds,
                    syncLimit
                });
            }
        } catch (e) {
            console.error(`Error syncing ${provider} futures:`, e);
        }

        // Sync Spot
        try {
            if (provider === 'okx') {
                newSpotTrades = await window.electronAPI.fetchOKXSpotHistory({
                    ...apiConfig,
                    existingIds,
                    syncLimit
                });
            } else if (provider === 'binance') {
                newSpotTrades = await window.electronAPI.fetchBinanceSpotHistory({
                    ...apiConfig,
                    existingIds,
                    syncLimit
                });
            }
        } catch (e) {
            console.error(`Error syncing ${provider} spot:`, e);
        }

        // Sync Bitget (Futures only for now)
        try {
            if (provider === 'bitget') {
                newFuturesTrades = await window.electronAPI.fetchBitgetHistory({
                    ...apiConfig,
                    existingIds,
                    syncLimit
                });
            }
        } catch (e) {
            console.error(`Error syncing ${provider} futures:`, e);
        }

        // Sync Bitfinex (Spot)
        try {
            if (provider === 'bitfinex') {
                newSpotTrades = await window.electronAPI.fetchBitfinexHistory({
                    ...apiConfig,
                    existingIds,
                    syncLimit
                });
            }
        } catch (e) {
            console.error(`Error syncing ${provider} spot:`, e);
        }

        const allNewTrades = [...newFuturesTrades, ...newSpotTrades].filter(t => !existingIds.includes(t.id));

        if (allNewTrades.length > 0) {
            const updatedTrades = [...allNewTrades, ...trades].sort((a, b) => new Date(b.date) - new Date(a.date));
            await store.set(key, updatedTrades);

            // Notify other components
            window.dispatchEvent(new CustomEvent('tradesUpdated', { detail: { provider, count: allNewTrades.length } }));

            if (!silent) {
                console.log(`Synced ${allNewTrades.length} new trades for ${provider}`);
            }
        }

        // Always update last sync time if we reached this point successfully
        await store.set('lastSyncTime', new Date().toISOString());
        window.dispatchEvent(new CustomEvent('syncCompleted', { detail: { time: new Date().toISOString() } }));

    } catch (error) {
        console.error('Core sync error:', error);
    } finally {
        isSyncing = false;
    }
};
