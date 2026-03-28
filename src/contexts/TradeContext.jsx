import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { store } from '../lib/store';
import { syncTrades } from '../lib/syncService';
import { PROVIDERS, STORAGE_KEYS, TIME_INTERVALS } from '../lib/constants';
import { useApp } from './AppContext';

const TradeContext = createContext();

export function TradeProvider({ children }) {
    const [trades, setTrades] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSyncing, setIsSyncing] = useState(false);
    const { activeProvider } = useApp();
    const lastLoadedProvider = useRef(null);
    const syncLockRef = useRef(false);

    const loadTrades = useCallback(async (providerKey = activeProvider) => {
        try {
            setIsLoading(true);
            const key = `${STORAGE_KEYS.TRADES_PREFIX}${providerKey}`;
            let savedTrades = await store.get(key);

            if (!savedTrades && providerKey === PROVIDERS.OKX) {
                savedTrades = await store.get('trades', []);
                if (savedTrades && savedTrades.length > 0) {
                    await store.set(key, savedTrades);
                }
            }

            const tradesArray = Array.isArray(savedTrades) ? savedTrades : [];
            setTrades(tradesArray);
            lastLoadedProvider.current = providerKey;
            return tradesArray;
        } catch (error) {
            console.error('Failed to load trades:', error);
            return [];
        } finally {
            setIsLoading(false);
        }
    }, [activeProvider]);

    const saveTrades = useCallback(async (newTrades, providerKey = activeProvider) => {
        const key = `${STORAGE_KEYS.TRADES_PREFIX}${providerKey}`;
        await store.set(key, newTrades);
        setTrades(newTrades);
        return newTrades;
    }, [activeProvider]);

    const handleSync = useCallback(async (silent = false) => {
        if (syncLockRef.current) return;
        syncLockRef.current = true;
        setIsSyncing(true);
        try {
            await syncTrades(silent);
            await loadTrades();

            // v23.5: If manual sync (not silent), reload app to ensure everything is fresh
            if (!silent) {
                setTimeout(() => window.location.reload(), 1000);
            }
        } finally {
            syncLockRef.current = false;
            setIsSyncing(false);
        }
    }, [loadTrades]);

    // Effect: Load trades when activeProvider changes
    useEffect(() => {
        loadTrades();
    }, [activeProvider, loadTrades]);

    // Effect: Listen for external updates (Sync completed, Config changed)
    useEffect(() => {
        const handleExternalUpdate = (e) => {
            // Only reload if the update is for our current provider or if the provider itself changed
            if (!e.detail || e.detail.activeProvider === activeProvider || e.detail.provider === activeProvider) {
                loadTrades();
            }
        };

        window.addEventListener('tradesUpdated', handleExternalUpdate);
        window.addEventListener('appConfigChanged', handleExternalUpdate);
        window.addEventListener('syncCompleted', handleExternalUpdate);

        return () => {
            window.removeEventListener('tradesUpdated', handleExternalUpdate);
            window.removeEventListener('appConfigChanged', handleExternalUpdate);
            window.removeEventListener('syncCompleted', handleExternalUpdate);
        };
    }, [activeProvider, loadTrades]);

    useEffect(() => {
        // Initial sync
        handleSync(true);

        // Auto-sync every 5 minutes
        const interval = setInterval(() => {
            handleSync(true);
        }, TIME_INTERVALS.AUTO_SYNC);

        return () => clearInterval(interval);
    }, [handleSync]);

    // Listen for window focus to refresh data
    useEffect(() => {
        const handleFocus = () => loadTrades();
        window.addEventListener('focus', handleFocus);
        return () => window.removeEventListener('focus', handleFocus);
    }, [loadTrades]);

    const value = {
        trades,
        isLoading,
        isSyncing,
        provider: activeProvider, // Point to global state
        loadTrades,
        saveTrades,
        handleSync,
        futuresTrades: trades.filter(t => t.type === 'FUTURES' || t.type === 'SWAP'),
        spotTrades: trades.filter(t => t.type === 'SPOT')
    };

    return (
        <TradeContext.Provider value={value}>
            {children}
        </TradeContext.Provider>
    );
}

export const useTradeData = () => {
    const context = useContext(TradeContext);
    if (!context) throw new Error('useTradeData must be used within a TradeProvider');
    return context;
};
