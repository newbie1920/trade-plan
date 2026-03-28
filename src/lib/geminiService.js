/**
 * Gemini AI Service for Trading Coach
 * Enhanced with image analysis, overtrading detection, and personalized advice
 * Supports Multiple API Keys with Smart Time-Distributed Rotation & Rate Limit Management
 * Includes a Global Request Queue for Sequential Priority-Based Processing & Caching
 */

const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';
console.log('🤖 Gemini Service v3.1 (Ultra Stable Queue) loaded');

// Priority Levels
export const AI_PRIORITY = {
    HIGH: 10,    // Chat, Real-time user requests
    NORMAL: 5,  // Manual analysis clicks
    LOW: 1      // Background tasks
};

// Key management state
let keyRegistry = [];
const MIN_INTERVAL_PER_KEY = 12000; // 5 RPM - Very safe for free tier
const GLOBAL_MIN_INTERVAL = 2000; // 2s gap between any two requests
let lastGlobalRequestTime = 0;

// Queue System State
const requestQueue = [];
let isProcessingQueue = false;

// Cache Helper
function getTradesHash(trades) {
    if (!trades || trades.length === 0) return 'empty';
    const totalPnl = trades.reduce((sum, t) => sum + parseFloat(t.pnl || 0), 0);
    return `${trades.length}_${totalPnl.toFixed(2)}`;
}

function getCachedResult(key, trades) {
    const hash = getTradesHash(trades);
    const cached = localStorage.getItem(`gemini_cache_${key}_${hash}`);
    if (cached) {
        try {
            const parsed = JSON.parse(cached);
            if (Date.now() - parsed.timestamp < 86400000) { // 24h
                return parsed.text;
            }
        } catch (e) {
            return null;
        }
    }
    return null;
}

function setCachedResult(key, trades, text) {
    const hash = getTradesHash(trades);
    localStorage.setItem(`gemini_cache_${key}_${hash}`, JSON.stringify({
        text,
        timestamp: Date.now()
    }));
}

/**
 * Initialize or update the key registry based on provided keys
 */
function syncKeyRegistry(keys) {
    const keyArray = Array.isArray(keys) ? keys : [keys];
    const newKeys = keyArray.filter(k => k && typeof k === 'string' && k.trim() !== '');

    const currentKeysInRegistry = keyRegistry.map(r => r.key);
    const keysChanged = newKeys.length !== currentKeysInRegistry.length ||
        newKeys.some(k => !currentKeysInRegistry.includes(k));

    if (keysChanged) {
        keyRegistry = newKeys.map(key => {
            const existing = keyRegistry.find(r => r.key === key);
            return existing || {
                key,
                lastUsed: 0,
                blockedUntil: 0,
                errorCount: 0,
                backoffFactor: 1
            };
        });
    }
}

/**
 * Smart key selection logic
 */
function getBestKey() {
    const now = Date.now();
    const availableKeys = keyRegistry.filter(r => r.blockedUntil < now);

    if (availableKeys.length === 0) {
        const soonest = [...keyRegistry].sort((a, b) => a.blockedUntil - b.blockedUntil)[0];
        return soonest ? { keyEntry: soonest, waitMs: Math.max(0, soonest.blockedUntil - now) } : { keyEntry: null, waitMs: 0 };
    }

    const readyKeys = availableKeys.filter(r => (now - r.lastUsed) >= MIN_INTERVAL_PER_KEY);
    if (readyKeys.length > 0) {
        const best = readyKeys.sort((a, b) => a.lastUsed - b.lastUsed)[0];
        return { keyEntry: best, waitMs: 0 };
    }

    const oldest = availableKeys.sort((a, b) => a.lastUsed - b.lastUsed)[0];
    const waitMs = Math.max(0, MIN_INTERVAL_PER_KEY - (now - oldest.lastUsed));
    return { keyEntry: oldest, waitMs };
}

/**
 * Processing Worker
 */
async function processQueue() {
    if (isProcessingQueue || requestQueue.length === 0) return;
    isProcessingQueue = true;

    while (requestQueue.length > 0) {
        // Higher priority first, then older timestamp
        requestQueue.sort((a, b) => b.priority - a.priority || a.timestamp - b.timestamp);

        const item = requestQueue.shift();
        const { apiKeyOrKeys, payload, resolve, retryCount, cacheKey, trades } = item;

        try {
            syncKeyRegistry(apiKeyOrKeys);
            const { keyEntry, waitMs } = getBestKey();

            if (!keyEntry) {
                resolve({ success: false, message: 'No API Keys available' });
                continue;
            }

            const activeKey = keyEntry.key;
            const now = Date.now();
            const globalWait = Math.max(0, GLOBAL_MIN_INTERVAL - (now - lastGlobalRequestTime));
            const finalWait = Math.max(waitMs, globalWait);

            if (finalWait > 0) {
                console.log(`⏱️ Hàng đợi đang dãn cách... Chờ ${Math.ceil(finalWait / 1000)}s.`);
                await new Promise(r => setTimeout(r, finalWait));
            }

            keyEntry.lastUsed = Date.now();
            lastGlobalRequestTime = Date.now();

            const response = await fetch(`${GEMINI_API_URL}?key=${activeKey}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (response.status === 429) {
                console.warn(`⚠️ Rate limited (429) on key ${activeKey.slice(0, 8)}...`);
                // Block for 2 minutes initially, then double up
                const waitTime = 120000 * (keyEntry.backoffFactor || 1);
                keyEntry.blockedUntil = Date.now() + waitTime;
                keyEntry.backoffFactor = Math.min((keyEntry.backoffFactor || 1) * 2, 8); // Max 16 mins block

                if (retryCount < keyRegistry.length + 1) {
                    item.retryCount++;
                    item.timestamp = Date.now();
                    requestQueue.push(item);
                } else {
                    resolve({ success: false, message: '⏳ Hệ thống Gemini quá tải. Vui lòng thêm key hoặc thử lại sau.' });
                }
                continue;
            }

            // Success! Reset backoff
            if (response.ok) {
                keyEntry.backoffFactor = 1;
            }

            const data = await response.json();

            if (data.error) {
                if (data.error.code === 400 && data.error.message.includes('API key')) {
                    keyEntry.blockedUntil = Date.now() + 86400000;
                    if (keyRegistry.length > 1 && retryCount < keyRegistry.length) {
                        item.retryCount++;
                        requestQueue.unshift(item);
                    } else {
                        resolve({ success: false, message: data.error.message });
                    }
                    continue;
                }
                resolve({ success: false, message: data.error.message });
                continue;
            }

            const reply = data.candidates?.[0]?.content?.parts?.[0]?.text;
            if (reply) {
                if (cacheKey && trades) setCachedResult(cacheKey, trades, reply);
                resolve({ success: true, text: reply });
            } else {
                resolve({ success: false, message: 'No response text' });
            }

        } catch (error) {
            console.error('Queue Processing Error:', error);
            resolve({ success: false, message: error.message });
        }
    }
    isProcessingQueue = false;
}

/**
 * Main Entry Point for AI Requests
 */
export async function callGeminiAPI(apiKeyOrKeys, payload, priority = AI_PRIORITY.NORMAL, cacheKey = null, trades = null) {
    if (!apiKeyOrKeys || (Array.isArray(apiKeyOrKeys) && apiKeyOrKeys.length === 0)) {
        return { success: false, message: 'Missing Gemini API Key' };
    }

    if (cacheKey && trades) {
        const cached = getCachedResult(cacheKey, trades);
        if (cached) {
            console.log(`🚀 AI Cache Hit: ${cacheKey}`);
            return { success: true, text: cached };
        }
    }

    return new Promise((resolve) => {
        requestQueue.push({
            apiKeyOrKeys,
            payload,
            priority,
            cacheKey,
            trades,
            timestamp: Date.now(),
            resolve,
            retryCount: 0
        });
        processQueue();
    });
}

/**
 * Optimized Prompts and Features
 */
export function generateTradingContext(trades) {
    const f = trades.filter(t => t.type === 'FUTURES' || t.type === 'SWAP');
    if (f.length === 0) return 'Chưa có data Futures.';
    const totalPnl = f.reduce((s, t) => s + parseFloat(t.pnl || 0), 0);
    return `Trader đã giao dịch ${f.length} lệnh. WR: ${(f.filter(t => parseFloat(t.pnl) > 0).length / f.length * 100).toFixed(1)}%. PnL: $${totalPnl.toFixed(2)}.`;
}

export function analyzeTradingHabits(trades) {
    const f = trades.filter(t => t.type === 'FUTURES' || t.type === 'SWAP');
    if (f.length < 5) return null;

    const totalDays = new Set(f.map(t => new Date(t.timestamp || t.openTime).toDateString())).size || 1;
    const avgTradesPerDay = f.length / totalDays;

    // Calc intervals
    let totalInterval = 0;
    let intervalCount = 0;
    const sorted = [...f].sort((a, b) => (a.timestamp || a.openTime) - (b.timestamp || b.openTime));
    for (let i = 1; i < sorted.length; i++) {
        const diff = (sorted[i].timestamp || sorted[i].openTime) - (sorted[i - 1].timestamp || sorted[i - 1].openTime);
        if (diff < 86400000) { // Same day approx
            totalInterval += diff / 60000;
            intervalCount++;
        }
    }

    // Calc loss streak
    let maxLossStreak = 0;
    let currentStreak = 0;
    sorted.forEach(t => {
        if (parseFloat(t.pnl) < 0) {
            currentStreak++;
            maxLossStreak = Math.max(maxLossStreak, currentStreak);
        } else {
            currentStreak = 0;
        }
    });

    // Hourly analysis
    const hourStats = {};
    f.forEach(t => {
        const hour = new Date(t.timestamp || t.openTime).getHours();
        if (!hourStats[hour]) hourStats[hour] = { wins: 0, total: 0 };
        hourStats[hour].total++;
        if (parseFloat(t.pnl) > 0) hourStats[hour].wins++;
    });

    const hourlyWinRates = Object.entries(hourStats).map(([hour, stat]) => ({
        hour: parseInt(hour),
        winRate: (stat.wins / stat.total) * 100
    }));

    return {
        avgTradesPerDay,
        avgInterval: intervalCount > 0 ? totalInterval / intervalCount : 0,
        maxLossStreak,
        totalDays,
        bestHours: hourlyWinRates.filter(h => h.winRate >= 60).sort((a, b) => b.winRate - a.winRate).slice(0, 3),
        worstHours: hourlyWinRates.filter(h => h.winRate <= 40).sort((a, b) => a.winRate - b.winRate).slice(0, 3)
    };
}

export function detectOvertradingPatterns(trades, config = {}) {
    const {
        maxTradesPerDay = 10,
        maxDailyLossPercent = 5,
        accountBalance = 1000
    } = config;

    const today = new Date().toDateString();
    const todayTrades = trades.filter(t => new Date(t.timestamp || t.openTime).toDateString() === today);

    const todayPnl = todayTrades.reduce((sum, t) => sum + parseFloat(t.pnl || 0), 0);
    const dailyLossPercent = Math.abs(Math.min(0, todayPnl) / accountBalance * 100);

    let currentLossStreak = 0;
    const sorted = [...todayTrades].sort((a, b) => (b.timestamp || b.openTime) - (a.timestamp || a.openTime));
    for (const t of sorted) {
        if (parseFloat(t.pnl) < 0) currentLossStreak++;
        else break;
    }

    const warnings = [];
    if (todayTrades.length >= maxTradesPerDay) warnings.push('Quá số lệnh quy định');
    if (dailyLossPercent >= maxDailyLossPercent) warnings.push('Vượt mức lỗ tối đa');

    let level = 'none';
    if (warnings.length > 0) level = dailyLossPercent >= maxDailyLossPercent ? 'high' : 'medium';

    return {
        level,
        warnings,
        todayStats: {
            trades: todayTrades.length,
            lossStreak: currentLossStreak,
            pnl: todayPnl,
            lossPercent: dailyLossPercent
        }
    };
}

export function getOptimalTradingSchedule(trades) {
    const f = trades.filter(t => t.type === 'FUTURES' || t.type === 'SWAP');
    if (f.length < 10) return null;

    // Hourly Win Rates
    const hourStats = {};
    f.forEach(t => {
        const hour = new Date(t.timestamp || t.openTime).getHours();
        if (!hourStats[hour]) hourStats[hour] = { wins: 0, total: 0, pnl: 0 };
        hourStats[hour].total++;
        const pnl = parseFloat(t.pnl || 0);
        if (pnl > 0) hourStats[hour].wins++;
        hourStats[hour].pnl += pnl;
    });

    const hourlyData = Object.entries(hourStats).map(([hour, stat]) => ({
        hour: parseInt(hour),
        winRate: (stat.wins / stat.total) * 100,
        trades: stat.total,
        pnl: stat.pnl
    }));

    // Day of Week Win Rates
    const dayStats = [];
    const DAYS_VI = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
    for (let i = 0; i < 7; i++) {
        const dTrades = f.filter(t => new Date(t.timestamp || t.openTime).getDay() === i);
        const wins = dTrades.filter(t => parseFloat(t.pnl) > 0).length;
        dayStats.push({
            day: i,
            dayName: DAYS_VI[i],
            trades: dTrades.length,
            winRate: dTrades.length > 0 ? (wins / dTrades.length) * 100 : 0
        });
    }

    return {
        optimalHours: hourlyData.filter(h => h.winRate >= 60).sort((a, b) => b.winRate - a.winRate).slice(0, 4),
        avoidHours: hourlyData.filter(h => h.winRate <= 40).sort((a, b) => a.winRate - b.winRate).slice(0, 4),
        bestDays: dayStats.filter(d => d.winRate >= 55).sort((a, b) => b.winRate - a.winRate),
        worstDays: dayStats.filter(d => d.trades > 0 && d.winRate < 45).sort((a, b) => a.winRate - b.winRate),
        dayStats,
        totalAnalyzed: f.length
    };
}

export async function generatePersonalizedAdvice(apiKey, trades, warnings = []) {
    return { success: false, message: 'AI Advice Disabled (Local Mode)' };
}

export async function analyzeTradeImage(apiKey, imageBase64, context = '') {
    return { success: false, message: 'Image Analysis Disabled (Local Mode)' };
}

export async function generateBacktestAnalysis(apiKey, trades, rules = {}) {
    // Return a basic local analysis instead of API call
    const context = generateTradingContext(trades);
    return {
        success: true,
        text: `**LOCAL ANALYSIS**\n\n${context}\n\n*Note: Advanced AI Backtest analysis is disabled in Local Mode.*`,
        extractedLesson: "Focus on risk management and consistency."
    };
}

export async function generateComprehensiveStrategy(apiKey, trades, focus = '') {
    return { success: false, message: 'Strategy Generation Disabled (Local Mode)' };
}

/**
 * Text-Based Strategy Co-Pilot
 * Parses user's custom strategy and evaluates it against current market data.
 */
import { localStrategyEngine } from './localStrategyEngine';

/**
 * Text-Based Strategy Co-Pilot
 * Parses user's custom strategy and evaluates it against current market data.
 * v24.0: Now uses Local Engine (No API Key required)
 */
export async function evaluateStrategy(apiKey, strategyText, marketData) {
    // We treat strategyText as a joined string of steps, or raw text.
    // If it comes from the new UI, it's already "Step 1 (color): text".
    // We need to parse this back into objects for the local engine.

    // Simple parser to extract potential steps if raw text
    const lines = strategyText.split('\n').filter(l => l.trim().length > 0);
    const steps = lines.map((l, i) => ({
        id: i + 1,
        text: l.replace(/^Step \d+ \(\w+\): /, '') // Remove prefix if exists
    }));

    // Call Local Engine
    return localStrategyEngine.evaluate(steps, marketData);
}

/**
 * Enhanced Messaging for Gemini 2.0
 */
export async function chatWithGemini(apiKeyOrKeys, messages, context = '') {
    if (!apiKeyOrKeys || (Array.isArray(apiKeyOrKeys) && apiKeyOrKeys.length === 0)) {
        return { success: false, message: 'Missing Gemini API Key' };
    }

    // Format messages for Gemini API (contents array)
    const contents = messages.map(msg => ({
        role: msg.role === 'user' ? 'user' : 'model',
        parts: [{ text: msg.text }]
    }));

    // Inject context if provided and it's a new chat
    if (context && contents.length === 1 && contents[0].role === 'user') {
        contents[0].parts[0].text = `Context: ${context}\n\nUser Question: ${contents[0].parts[0].text}`;
    }

    const payload = {
        contents,
        generationConfig: {
            temperature: 0.7,
            topK: 40,
            topP: 0.95,
            maxOutputTokens: 2048,
        }
    };

    return callGeminiAPI(apiKeyOrKeys, payload, AI_PRIORITY.HIGH);
}


export default {
    AI_PRIORITY,
    chatWithGemini,
    generateTradingContext,
    analyzeTradingHabits,
    detectOvertradingPatterns,
    generatePersonalizedAdvice,
    generateComprehensiveStrategy,
    analyzeTradeImage,
    generateBacktestAnalysis,
    getOptimalTradingSchedule,
    evaluateStrategy
};
