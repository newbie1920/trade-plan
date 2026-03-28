import candleCache from './candleCache';
import { store } from './store';
import { MARKET_DATA, TIME_INTERVALS } from './constants';

const OKX_API_BASE = MARKET_DATA.OKX_CANDLES_API;

export const okxService = {
    // Helper to ensure symbols are in OKX format (e.g., BTC-USDT, XAU-USDT-SWAP)
    formatSymbol: (id) => {
        if (!id) return id;
        if (id === 'XAU' || id === 'XAUUSDT') return 'XAU-USDT-SWAP';
        if (id === 'BTC' || id === 'BTCUSDT') return 'BTC-USDT';
        if (id === 'ETH' || id === 'ETHUSDT') return 'ETH-USDT';
        if (id === 'SOL' || id === 'SOLUSDT') return 'SOL-USDT';

        // Generic converter for XXXUSDT -> XXX-USDT
        if (!id.includes('-') && id.endsWith('USDT')) {
            return id.replace('USDT', '-USDT');
        }
        return id;
    },

    /**
     * Fetch candles for a specific instrument (Historical or Future)
     * @param {string} instId 
     * @param {string} bar 
     * @param {number} limit 
     * @param {number} ts - timestamp
     * @param {string} type - 'before' (older) or 'after' (newer)
     */
    fetchCandlesExt: async (instId, bar = MARKET_DATA.DEFAULT_BAR, limit = 100, ts = null, type = 'before', retries = 3) => {
        try {
            // Check active provider
            const config = await store.get('appConfig');
            const provider = config?.activeProvider || 'okx';

            if (provider === 'bitget') {
                if (!window.electronAPI?.fetchBitgetCandles) {
                    console.error('[Bitget] fetchBitgetCandles not available in preload');
                    return null;
                }
                // Clean symbol for Bitget: remove OKX-style formatting
                let bitgetSymbol = instId;
                if (instId.includes('-')) bitgetSymbol = instId.replace(/-/g, ''); // BTC-USDT -> BTCUSDT
                bitgetSymbol = bitgetSymbol.replace('SWAP', ''); // Remove SWAP suffix

                try {
                    const candles = await window.electronAPI.fetchBitgetCandles({
                        symbol: bitgetSymbol,
                        timeframe: bar.toLowerCase(),
                        limit: String(limit)
                    });

                    if (candles && candles.length > 0) {
                        return candles;
                    }
                    console.warn(`[Bitget] No candles for ${bitgetSymbol} (tf=${bar})`);
                    return null; // Do NOT fall through to OKX
                } catch (bitgetErr) {
                    console.error(`[Bitget] Error fetching ${bitgetSymbol}:`, bitgetErr.message);
                    return null; // Do NOT fall through to OKX
                }
            }

            // OKX Logic (Existing)
            const symbol = okxService.formatSymbol(instId);
            const param = type === 'before' ? 'after' : 'before';

            let url = `${OKX_API_BASE}?instId=${symbol}&bar=${bar}&limit=${limit}`;
            if (ts) url += `&${param}=${ts}`;

            const response = await fetch(url);

            if (response.status === 429 && retries > 0) {
                console.warn(`OKX Rate Limited (429). Retrying in ${TIME_INTERVALS.RATE_LIMIT_WAIT / retries}ms...`);
                await okxService.wait(TIME_INTERVALS.RATE_LIMIT_WAIT);
                return await okxService.fetchCandlesExt(instId, bar, limit, ts, type, retries - 1);
            }

            if (!response.ok) throw new Error(`OKX API Error: ${response.status}`);
            const data = await response.json();
            if (data.code !== '0') throw new Error(data.msg || 'Unknown OKX Error');

            const candles = data.data.map(c => ({
                timestamp: parseInt(c[0]),
                open: parseFloat(c[1]),
                high: parseFloat(c[2]),
                low: parseFloat(c[3]),
                close: parseFloat(c[4]),
                volume: parseFloat(c[5])
            }));

            return candles.reverse();
        } catch (error) {
            if (retries > 0) {
                console.warn(`Fetch failure, retrying... (${retries} left)`);
                await okxService.wait(1000);
                return await okxService.fetchCandlesExt(instId, bar, limit, ts, type, retries - 1);
            }
            console.error('Failed to fetch candles after retries:', error);
            return null;
        }
    },

    /**
     * Fetch current ticker price
     * @param {string} instId
     */
    fetchTicker: async (instId) => {
        try {
            const config = await store.get('appConfig');
            const provider = config?.activeProvider || 'okx';

            // Bitget Logic (if Electron bridge exists)
            if (provider === 'bitget' && window.electronAPI?.fetchBitgetTicker) {
                // Formatting: BTCUSDT (remove - and SWAP)
                let bitgetSymbol = instId.replace(/-/g, '').replace('SWAP', '');
                try {
                    const ticker = await window.electronAPI.fetchBitgetTicker(bitgetSymbol);
                    return parseFloat(ticker?.last || 0);
                } catch (e) {
                    console.warn(`[Bitget] Ticker err ${bitgetSymbol}`, e);
                }
            }

            // Binance Logic
            if (provider === 'binance' && window.electronAPI?.fetchBinanceTicker) {
                let binanceSymbol = instId.replace(/-/g, '').replace('SWAP', '');
                try {
                    const ticker = await window.electronAPI.fetchBinanceTicker(binanceSymbol);
                    return parseFloat(ticker?.lastPrice || ticker?.price || 0);
                } catch (e) {
                    console.warn(`[Binance] Ticker err ${binanceSymbol}`, e);
                }
            }

            // OKX Logic
            const symbol = okxService.formatSymbol(instId);
            const tickerUrl = `https://www.okx.com/api/v5/market/ticker?instId=${symbol}`;

            const response = await fetch(tickerUrl);
            if (!response.ok) return null;

            const data = await response.json();
            if (data.code !== '0' || !data.data || !data.data[0]) return null;

            return parseFloat(data.data[0].last);
        } catch (error) {
            console.error('Fetch ticker error:', error);
            return null;
        }
    },

    /**
     * Fetch Multi-Timeframe Data
     * @param {string} asset
     * @param {number} before - Optional timestamp to fetch historical data
     */
    fetchMTFData: async (asset, ts = null, type = 'before') => {
        const timeframes = MARKET_DATA.TIME_FRAMES;
        const results = {};

        // Sequential fetch with small cooling to avoid 429 burst
        for (const tf of timeframes) {
            // v24.3 Fix: Increased limit to 300 to ensure valid H4/H1 Swing Detection
            const candles = await okxService.fetchCandlesExt(asset, tf, 300, ts, type);
            results[tf] = candles;
            if (timeframes.indexOf(tf) < timeframes.length - 1) {
                await okxService.wait(200); // 200ms between timeframes
            }
        }

        return results;
    },

    /**
     * Fetch Market Data (Alias for MTF Data)
     * Used by AITradingPlanGenerator
     */
    fetchMarketData: async (asset) => {
        return await okxService.fetchMTFData(asset);
    },

    /**
     * NEW: Fetch large range of candles with pagination
     */
    fetchLargeCandleRange: async (instId, bar = MARKET_DATA.DEFAULT_BAR, options = {}, onProgress = null) => {
        // v23.0: Support options object for absolute ranges
        const { durationDays = 30, startTs = null, endTs = null } =
            typeof options === 'object' ? options : { durationDays: options };

        let totalLimit = 720;
        let paddedStartTs = startTs;
        if (startTs && endTs) {
            const barMinutes = bar.includes('H') ? parseInt(bar) * 60 : parseInt(bar);
            // v19.7: Buffer Padding (500 candles) to ensure MTF context starts BEFORE the user's date
            const bufferMs = 500 * barMinutes * 60 * 1000;
            paddedStartTs = startTs - bufferMs;

            const diffMs = endTs - paddedStartTs;
            totalLimit = Math.ceil(diffMs / (barMinutes * 60 * 1000)) + 1;
        } else {
            // ... (rest same)
            totalLimit = {
                '7d': bar === '1H' ? 168 : 672,
                '1m': bar === '1H' ? 720 : 2880,
                '3m': bar === '1H' ? 2160 : 8640
            }[durationDays] || 720;
        }

        // v18.0: Check Cache first
        let cached = candleCache.get(instId, bar);
        const now = Date.now();
        const newest = cached.length > 0 ? cached[cached.length - 1].timestamp : 0;

        // v19.4 Smart Cache: Initial check for requested absolute range
        if (startTs && endTs) {
            const barMinutes = bar.includes('H') ? parseInt(bar) * 60 : parseInt(bar);
            const bufferMs = 500 * barMinutes * 60 * 1000;
            const requiredStart = startTs - bufferMs;

            const rangeDataFull = cached.filter(c => c.timestamp >= requiredStart && c.timestamp <= endTs);
            const hasBuffer = cached.some(c => c.timestamp <= requiredStart);

            const totalLimitWithBuffer = Math.ceil((endTs - requiredStart) / (barMinutes * 60 * 1000)) + 1;
            const coverageRate = rangeDataFull.length / totalLimitWithBuffer;

            // If we have >95% coverage AND the required historical buffer, skip API
            if (coverageRate > 0.95 && hasBuffer) {
                if (onProgress) onProgress(100);
                return rangeDataFull;
            }
        }

        let allCandles = [];
        let currentTs = endTs || null; // Start from endTs or NOW
        const limitPerReq = 100;
        const iterations = Math.min(500, Math.ceil(totalLimit / limitPerReq));

        for (let i = 0; i < iterations; i++) {
            if (onProgress) onProgress(Math.floor((i / iterations) * 100));

            // v19.6: Removed premature fragment break to ensure deep history coverage.
            // Merging logic in candleCache.save will handle de-duplication.

            // v23.0: Total Continuity Fetch using History API
            const symbol = okxService.formatSymbol(instId);
            const historyUrl = `${MARKET_DATA.OKX_HISTORY_API}?instId=${symbol}&bar=${bar}&limit=${limitPerReq}&after=${currentTs}`;

            const response = await fetch(historyUrl);
            if (!response.ok) break;
            const data = await response.json();
            if (data.code !== '0') break;

            const candles = data.data.map(c => ({
                timestamp: parseInt(c[0]),
                open: parseFloat(c[1]),
                high: parseFloat(c[2]),
                low: parseFloat(c[3]),
                close: parseFloat(c[4]),
                volume: parseFloat(c[5])
            })).reverse(); // oldest first

            if (!candles || candles.length === 0) break;

            allCandles = [...candles, ...allCandles];
            currentTs = candles[0].timestamp; // Update currentTs to the earliest in the batch for next step

            // v19.7 Fix: Use paddedStartTs to ensure we have context BEFORE the user's start date
            if (paddedStartTs && currentTs <= paddedStartTs) break;

            // v19.4 Adaptive Cooling: More data = More wait
            const cooling = iterations > 50 ? 1200 : TIME_INTERVALS.CANDLE_COOLING;
            if (i < iterations - 1) await okxService.wait(cooling);
        }

        // Save new batch to persistent cache (merging logic is inside candleCache.save)
        candleCache.save(instId, bar, allCandles);

        const finalData = candleCache.get(instId, bar);

        // v21.2: Total Continuity Return (Includes 500-candle context buffer)
        if (startTs && endTs) {
            const barMinutes = bar.includes('H') ? parseInt(bar) * 60 : parseInt(bar);
            const bufferMs = 500 * barMinutes * 60 * 1000;
            const requiredStart = startTs - bufferMs;

            // Return everything from the required buffer point to the end
            const rangeData = finalData.filter(c => c.timestamp >= requiredStart && c.timestamp <= endTs);

            if (rangeData.length === 0) {
                throw new Error(`No data found for the range: ${new Date(requiredStart).toLocaleDateString()} - ${new Date(endTs).toLocaleDateString()}`);
            }
            return rangeData;
        }

        const MIN_REQUIRED = 450;
        if (finalData.length < MIN_REQUIRED) {
            throw new Error(`Data too thin: Only ${finalData.length} candles. Need at least ${MIN_REQUIRED} for MTF analysis.`);
        }

        return finalData.slice(-totalLimit);
    },

    /**
     * Wait for a duration (Neural Cooling)
     */
    wait: (ms) => new Promise(resolve => setTimeout(resolve, ms))
};

export default okxService;
