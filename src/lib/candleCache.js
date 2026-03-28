/**
 * candleCache.js - Persistent Candle Storage
 * Optimized for rapid backtesting and rate-limit mitigation.
 * UPDATED v23.0: Uses IndexedDB (EvolutionDatabase) for massive storage.
 */

import { neuralDB } from './EvolutionDatabase';

const CACHE_PREFIX = 'prophet_candles_';

export const candleCache = {
    /**
     * Get unique key for asset and timeframe
     */
    getKey: (asset, tf) => `${CACHE_PREFIX}${asset}_${tf}`,

    /**
     * Save candles to Persistent Database (Async) and Local Cache (Sync)
     */
    save: async (asset, tf, newCandles) => {
        if (!newCandles || newCandles.length === 0) return;

        // 1. Save to Memory/Local Storage for immediate UI access (Fast, limited)
        const key = candleCache.getKey(asset, tf);
        const existing = candleCache.get(asset, tf); // Sync get from localStorage

        // Merge and deduplicate
        const merged = [...existing, ...newCandles];
        const unique = Array.from(new Map(merged.map(c => [c.timestamp, c])).values());
        unique.sort((a, b) => a.timestamp - b.timestamp);

        // Keep strictly last 1000 candles in Sync Cache (for UI speed)
        const trimmed = unique.slice(-1000);

        try {
            localStorage.setItem(key, JSON.stringify(trimmed));
        } catch (e) {
            console.warn('LocalStorage Full, clearing old...', e);
            // Defensive clear
            localStorage.clear();
        }

        // 2. Save FULL history to Neural DB (IndexedDB)
        try {
            await neuralDB.saveCandles(asset, tf, unique);
            console.log(`[NeuralDB] Saved ${unique.length} candles for ${asset}-${tf}`);
        } catch (dbError) {
            console.error('[NeuralDB] Save Failed:', dbError);
        }
    },

    /**
     * Retrieve candles (Sync - fast, recent only)
     * Used for UI charts and quick indicators.
     */
    get: (asset, tf) => {
        const key = candleCache.getKey(asset, tf);
        const stored = localStorage.getItem(key);
        if (!stored) return [];
        try {
            return JSON.parse(stored);
        } catch (e) {
            return [];
        }
    },

    /**
     * Retrieve FULL history (Async - slow, deep learning)
     * Used for Evolution/Training.
     */
    getAll: async (asset, tf) => {
        try {
            const dbCandles = await neuralDB.getCandles(asset, tf, 50000); // Get up to 50k candles
            if (dbCandles && dbCandles.length > 0) {
                return dbCandles;
            }
            // Fallback to sync cache if DB empty
            return candleCache.get(asset, tf);
        } catch (e) {
            console.error('[NeuralDB] Read Failed:', e);
            return candleCache.get(asset, tf);
        }
    },

    /**
     * Clear cache for a specific asset
     */
    clear: (asset) => {
        const keys = Object.keys(localStorage);
        keys.forEach(k => {
            if (k.startsWith(`${CACHE_PREFIX}${asset}`)) {
                localStorage.removeItem(k);
            }
        });
        // Note: We deliberately DO NOT clear the Persistent DB here to preserve training data.
    }
};

export default candleCache;
