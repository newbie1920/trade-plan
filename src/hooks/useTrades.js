import { useTradeData } from '../contexts/TradeContext';
import { useCallback } from 'react';

/**
 * useTrades - Shared hook for trades data management
 * 
 * Now a wrapper around TradeContext for backward compatibility.
 * 
 * @param {string} provider - The exchange provider (e.g., 'okx', 'binance')
 * @returns {object} { trades, isLoading, refreshTrades, ... }
 */
export function useTrades(provider = 'okx') {
    const {
        trades,
        isLoading,
        isSyncing,
        loadTrades,
        saveTrades,
        handleSync,
        futuresTrades,
        spotTrades
    } = useTradeData();

    // Mapping old API to Context methods
    const addTrade = useCallback(async (trade) => {
        const newTrades = [...trades, trade];
        return saveTrades(newTrades);
    }, [trades, saveTrades]);

    const updateTrade = useCallback(async (updatedTrade) => {
        const newTrades = trades.map(t =>
            t.id === updatedTrade.id ? updatedTrade : t
        );
        return saveTrades(newTrades);
    }, [trades, saveTrades]);

    const deleteTrade = useCallback(async (tradeId) => {
        const newTrades = trades.filter(t => t.id !== tradeId);
        return saveTrades(newTrades);
    }, [trades, saveTrades]);

    const deleteTrades = useCallback(async (tradeIds) => {
        const idsSet = new Set(tradeIds);
        const newTrades = trades.filter(t => !idsSet.has(t.id));
        return saveTrades(newTrades);
    }, [trades, saveTrades]);

    const deleteAllTrades = useCallback(async () => {
        return saveTrades([]);
    }, [saveTrades]);

    return {
        trades,
        isLoading,
        isSyncing,
        addTrade,
        updateTrade,
        deleteTrade,
        deleteTrades,
        deleteAllTrades,
        saveTrades,
        refreshTrades: loadTrades,
        handleSync,
        getFuturesTrades: () => futuresTrades,
        getSpotTrades: () => spotTrades,
        totalTrades: trades.length
    };
}

export default useTrades;
