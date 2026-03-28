/**
 * exchangeService.js
 * Unified service to fetch market data from multiple exchanges (including Forex via Alpha Vantage).
 */

const EXCHANGES = {
    BINANCE: {
        id: 'BINANCE',
        name: 'Binance',
        baseUrl: 'https://api.binance.com', // Spot
        futureUrl: 'https://fapi.binance.com' // Futures
    },
    BYBIT: {
        id: 'BYBIT',
        name: 'Bybit',
        baseUrl: 'https://api.bybit.com'
    },
    MEXC: {
        id: 'MEXC',
        name: 'MEXC',
        baseUrl: 'https://contract.mexc.com' // Futures
    },
    OKX: {
        id: 'OKX',
        name: 'OKX',
        baseUrl: 'https://www.okx.com'
    },
    FOREX: {
        id: 'FOREX',
        name: 'Forex (Alpha Vantage)',
        baseUrl: 'https://www.alphavantage.co'
    }
};

/**
 * Standardize symbol format based on exchange requirements
 */
const formatSymbol = (symbol, exchangeId) => {
    const s = symbol.toUpperCase().replace('/', '').replace('-', '').replace('_', '');

    switch (exchangeId) {
        case 'OKX':
            // OKX Futures format: BTC-USDT-SWAP
            return `${s.replace('USDT', '')}-USDT-SWAP`;
        case 'BYBIT':
            // Bybit format: BTCUSDT
            return s;
        case 'MEXC':
            // MEXC Futures format: BTC_USDT
            return `${s.replace('USDT', '')}_USDT`;
        case 'FOREX':
            // Alpha Vantage: EURUSD (from EUR/USD)
            return s;
        default:
            return s; // Binance: BTCUSDT
    }
};

/**
 * Standardize interval format
 */
const formatInterval = (interval, exchangeId) => {
    // Input: 1m, 5m, 15m, 1H, 4H, 1D
    const timeValue = parseInt(interval);
    const timeUnit = interval.replace(/[0-9]/g, '').toLowerCase(); // m, h, d

    switch (exchangeId) {
        case 'BYBIT':
            // 1, 3, 5, 15, 30, 60, 120, 240, 360, 720, D, M, W
            if (timeUnit === 'm') return timeValue.toString();
            if (timeUnit === 'h') return (timeValue * 60).toString();
            if (timeUnit === 'd') return 'D';
            return '60';
        case 'MEXC':
            // Min1, Min5, Min15, Min30, Min60, Hour4, Day1, Week1, Month1
            if (timeUnit === 'm') return `Min${timeValue}`;
            if (timeUnit === 'h') return timeValue === 1 ? 'Min60' : `Hour${timeValue}`; // 4H -> Hour4
            if (timeUnit === 'd') return 'Day1';
            return 'Min60';
        case 'OKX':
            // 1m, 3m, 5m, 15m, 30m, 1H, 2H, 4H, 1D, 1W, 1M
            // OKX supports 1H, 4H directly. 
            // Standardize our input "1H" -> "1H"
            return interval.toUpperCase();
        case 'FOREX':
            // Alpha Vantage: 1min, 5min, 15min, 30min, 60min
            // Only supports intraday 1, 5, 15, 30, 60. Daily is daily function.
            if (timeUnit === 'd') return 'DAILY';
            return `${timeValue}min`;
        default:
            return interval; // Binance: 1m, 15m, 4h, 1d
    }
};

/**
 * Parse kline response into standard format
 * [timestamp, open, high, low, close, volume]
 */
const parseResponse = (data, exchangeId) => {
    if (!data) return [];

    try {
        switch (exchangeId) {
            case 'BINANCE':
                return data.map(k => ({
                    time: k[0],
                    open: parseFloat(k[1]),
                    high: parseFloat(k[2]),
                    low: parseFloat(k[3]),
                    close: parseFloat(k[4]),
                    volume: parseFloat(k[5])
                }));
            case 'BYBIT':
                // response.result.list: [ [startTime, open, high, low, close, volume, turnover], ... ]
                // Timestamp is string in Bybit V5
                return (data.result?.list || []).map(k => ({
                    time: parseInt(k[0]),
                    open: parseFloat(k[1]),
                    high: parseFloat(k[2]),
                    low: parseFloat(k[3]),
                    close: parseFloat(k[4]),
                    volume: parseFloat(k[5])
                })).reverse(); // Bybit returns newest first
            case 'MEXC':
                // MEXC Futures: { success: true, data: { time: [], open: [], ... } } OR array of objects?
                // Checking standard Docs, usually:
                // [time, open, high, low, close, vol, amount]
                // OR: { "time": [t1, t2], "open": [o1, o2] ... }
                // Let's assume standard array format from array-based endpoints or handle the specific object format.
                // Re-checking docs: /api/v1/contract/kline returns: 
                // { "success": true, "data": { "time": [...], "open": [...], ... } }
                if (data.data && Array.isArray(data.data.time)) {
                    const d = data.data;
                    return d.time.map((t, i) => ({
                        time: t * 1000, // MEXC usually seconds
                        open: parseFloat(d.open[i]),
                        high: parseFloat(d.high[i]),
                        low: parseFloat(d.low[i]),
                        close: parseFloat(d.close[i]),
                        volume: parseFloat(d.vol[i])
                    }));
                }
                return [];
            case 'OKX':
                // data: [ [ts, o, h, l, c, vol, volCcy, volCcyQuote, confirm], ... ]
                // returns newest first
                return (data.data || []).map(k => ({
                    time: parseInt(k[0]),
                    open: parseFloat(k[1]),
                    high: parseFloat(k[2]),
                    low: parseFloat(k[3]),
                    close: parseFloat(k[4]),
                    volume: parseFloat(k[5])
                })).reverse();

            case 'FOREX':
                // Alpha Vantage (AV)
                // "Time Series (5min)": { "2023-10-10 10:00:00": { "1. open": ... } }
                if (data["Time Series (Daily)"] || data["Time Series (FX Daily)"]) {
                    const series = data["Time Series (Daily)"] || data["Time Series (FX Daily)"];
                    return Object.keys(series).map(timeStr => ({
                        time: new Date(timeStr).getTime(),
                        open: parseFloat(series[timeStr]["1. open"]),
                        high: parseFloat(series[timeStr]["2. high"]),
                        low: parseFloat(series[timeStr]["3. low"]),
                        close: parseFloat(series[timeStr]["4. close"]),
                        volume: 0
                    })).sort((a, b) => a.time - b.time);
                }
                // Handle Intraday
                const key = Object.keys(data).find(k => k.includes('Time Series'));
                if (key && data[key]) {
                    return Object.keys(data[key]).map(timeStr => ({
                        time: new Date(timeStr).getTime(),
                        open: parseFloat(data[key][timeStr]["1. open"]),
                        high: parseFloat(data[key][timeStr]["2. high"]),
                        low: parseFloat(data[key][timeStr]["3. low"]),
                        close: parseFloat(data[key][timeStr]["4. close"]),
                        volume: 0
                    })).sort((a, b) => a.time - b.time);
                }
                return [];

            default:
                return [];
        }
    } catch (e) {
        console.error("Error parsing response:", e);
        return [];
    }
};

/**
 * Main function to fetch candles
 */
export const fetchCandles = async (symbol, interval, exchangeId = 'BINANCE', limit = 200) => {
    const exchange = EXCHANGES[exchangeId];
    if (!exchange) throw new Error(`Exchange ${exchangeId} not supported`);

    const formattedSymbol = formatSymbol(symbol, exchangeId);
    const formattedInterval = formatInterval(interval, exchangeId);

    let url = '';

    switch (exchangeId) {
        case 'BINANCE':
            // Using existing logic proxy or direct
            url = `${exchange.futureUrl}/fapi/v1/klines?symbol=${formattedSymbol}&interval=${formattedInterval}&limit=${limit}`;
            break;
        case 'BYBIT':
            url = `${exchange.baseUrl}/v5/market/kline?category=linear&symbol=${formattedSymbol}&interval=${formattedInterval}&limit=${limit}`;
            // Bybit requires timestamp for start/end if you want history, but default is latest.
            break;
        case 'MEXC':
            // Using Contract endpoint for futures
            url = `${exchange.baseUrl}/api/v1/contract/kline/${formattedSymbol}?interval=${formattedInterval}&limit=${limit}`;
            break;
        case 'OKX':
            url = `${exchange.baseUrl}/api/v5/market/candles?instId=${formattedSymbol}&bar=${formattedInterval}&limit=${limit}`;
            break;
        case 'FOREX':
            // Requires API KEY. For now using demo/public or need user key.
            // Using a demo key 'demo' works for IBM/AAPL but limited. Users normally need their own.
            // Falling back to a placeholder or a reliable free source is hard without key.
            // Let's assume user provides key or we use a proxy.
            const apiKey = localStorage.getItem('av_api_key') || 'demo';
            const fn = formattedInterval === 'DAILY' ? 'FX_DAILY' : 'FX_INTRADAY';
            url = `${exchange.baseUrl}/query?function=${fn}&from_symbol=${symbol.slice(0, 3)}&to_symbol=${symbol.slice(3, 6)}&interval=${formattedInterval}&apikey=${apiKey}`;
            break;
    }

    try {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`HTPP Error: ${response.status}`);
        const data = await response.json();
        return parseResponse(data, exchangeId);
    } catch (error) {
        console.error(`Failed to fetch from ${exchangeId}:`, error);
        return [];
    }
};

export default {
    fetchCandles,
    EXCHANGES
};
