import { useState, useEffect, useCallback } from 'react';
import { store } from '../lib/store';
import { detectOvertradingPatterns, generatePersonalizedAdvice, getOptimalTradingSchedule } from '../lib/geminiService';
import { useTradeData } from '../contexts/TradeContext';
import { STORAGE_KEYS } from '../lib/constants';

/**
 * Custom hook for real-time overtrading monitoring
 */
export function useOvertradingMonitor(config = {}) {
    const { trades } = useTradeData();
    const [apiKey, setApiKey] = useState('');
    const [warningState, setWarningState] = useState({
        level: 'none',
        warnings: [],
        todayStats: null,
        shouldShowWarning: false,
        lastCheckTime: null
    });
    const [aiAdvice, setAiAdvice] = useState(null);
    const [isLoadingAdvice, setIsLoadingAdvice] = useState(false);
    const [schedule, setSchedule] = useState(null);

    const {
        maxTradesPerDay = 10,
        maxLossStreak = 3,
        maxDailyLossPercent = 5,
        minIntervalMinutes = 5,
        accountBalance = 1000
    } = config;

    // Load API Key from store
    useEffect(() => {
        const loadApiKey = async () => {
            const key = await store.get('geminiApiKey', '');
            setApiKey(key);
        };
        loadApiKey();
    }, []);

    const checkOvertrading = useCallback(() => {
        if (!trades || trades.length === 0) return;

        const result = detectOvertradingPatterns(trades, {
            maxTradesPerDay,
            maxLossStreak,
            maxDailyLossPercent,
            minIntervalMinutes,
            accountBalance
        });

        const shouldShow = result.level === 'high' ||
            (result.level === 'medium' && result.warnings.length >= 2);

        setWarningState({
            ...result,
            shouldShowWarning: shouldShow,
            lastCheckTime: new Date().toISOString()
        });

        const scheduleData = getOptimalTradingSchedule(trades);
        setSchedule(scheduleData);

        // Trigger persistent notification alert if risk is high
        if (shouldShow && result.level !== 'none') {
            import('../lib/notificationService').then(({ notificationService }) => {
                notificationService.sendOvertradingAlert(result.level, result.warnings, result.todayStats);
            });
        }
    }, [trades, maxTradesPerDay, maxLossStreak, maxDailyLossPercent, minIntervalMinutes, accountBalance]);

    const fetchAIAdvice = useCallback(async () => {
        if (!apiKey || warningState.level === 'none' || isLoadingAdvice) return;

        setIsLoadingAdvice(true);
        const result = await generatePersonalizedAdvice(apiKey, trades, warningState.warnings);
        setIsLoadingAdvice(false);

        if (result.success) {
            setAiAdvice(result.advice);
        }
    }, [apiKey, trades, warningState.level, warningState.warnings, isLoadingAdvice]);

    const dismissWarning = useCallback(() => {
        setWarningState(prev => ({
            ...prev,
            shouldShowWarning: false
        }));
    }, []);

    // Hook: Check overtrading when trades change
    useEffect(() => {
        checkOvertrading();
    }, [trades, checkOvertrading]);

    return {
        warningLevel: warningState.level,
        warnings: warningState.warnings,
        todayStats: warningState.todayStats,
        shouldShowWarning: warningState.shouldShowWarning,
        aiAdvice,
        isLoadingAdvice,
        fetchAIAdvice,
        schedule,
        dismissWarning,
        hasApiKey: !!apiKey
    };
}

export default useOvertradingMonitor;
