/**
 * utils.mjs - IPC handlers for miscellaneous utilities (Candles, Identity)
 */
import ccxt from 'ccxt';
import crypto from 'crypto';

// Cached exchange instances (load markets only once)
let _bitgetExchange = null;
let _bitgetMarketsLoaded = false;

async function getBitgetExchange() {
    if (!_bitgetExchange) {
        _bitgetExchange = new ccxt.bitget({
            timeout: 30000,
            options: { defaultType: 'swap' }
        });
    }
    if (!_bitgetMarketsLoaded) {
        console.log('[Bitget] Loading markets (one-time)...');
        await _bitgetExchange.loadMarkets();
        _bitgetMarketsLoaded = true;
        console.log(`[Bitget] Markets loaded: ${Object.keys(_bitgetExchange.markets).length} symbols`);
    }
    return _bitgetExchange;
}

// Known TradFi mappings for Bitget swap (verified available)
const BITGET_TRADFI_MAP = {
    'XAUUSD': 'XAU/USDT:USDT',
    'XAUUSDT': 'XAU/USDT:USDT',
    'XAU': 'XAU/USDT:USDT',
    'XAGUSD': 'XAG/USDT:USDT',
    'XAGUSDT': 'XAG/USDT:USDT',
    'XAG': 'XAG/USDT:USDT',
    'SILVERUSD': 'XAG/USDT:USDT',
    'SILVER': 'XAG/USDT:USDT',
    'GOLDUSD': 'XAU/USDT:USDT',
    'GOLD': 'XAU/USDT:USDT',
    'BTCUSD': 'BTC/USDT:USDT',
    // Indices
    'NAS100': 'QQQ/USDT:USDT',
    'NAS': 'QQQ/USDT:USDT',
    'US100': 'QQQ/USDT:USDT',
    'US30': 'DIA/USDT:USDT',
    'DJI': 'DIA/USDT:USDT',
    'US500': 'SPX/USDT:USDT',
    'SPX': 'SPX/USDT:USDT',
    'SPY': 'SPY/USDT:USDT',
    // Stocks
    'NVDA': 'NVDA/USDT:USDT',
    'TSLA': 'TSLA/USDT:USDT',
    'AAPL': 'AAPL/USDT:USDT',
    'GOOGL': 'GOOGL/USDT:USDT',
    'AMZN': 'AMZN/USDT:USDT',
    'META': 'META/USDT:USDT',
    'MSFT': 'MSFT/USDT:USDT',
    'COIN': 'COIN/USDT:USDT',
    'MSTR': 'MSTR/USDT:USDT'
};

function resolveBitgetSymbol(symbol, markets) {
    const symbolUpper = (symbol || '').toUpperCase().replace(/-/g, '').replace('SWAP', '');

    // Check TradFi map first
    if (BITGET_TRADFI_MAP[symbolUpper]) return BITGET_TRADFI_MAP[symbolUpper];

    // Direct market match
    if (markets[symbol]) return symbol;

    // Standard crypto: BTCUSDT -> BTC/USDT:USDT
    const base = symbolUpper.replace('USDT', '');
    const swapCandidate = `${base}/USDT:USDT`;
    if (markets[swapCandidate]) return swapCandidate;

    const spotCandidate = `${base}/USDT`;
    if (markets[spotCandidate]) return spotCandidate;

    return null;
}

export function setupUtilHandlers(ipcMain, store) {
    console.log('--- REGISTERING UTIL HANDLERS ---');

    ipcMain.handle('okx-get-candles', async (event, { symbol, timeframe, limit = 100 }) => {
        try {
            // Security: Sanitize inputs
            if (!symbol || typeof symbol !== 'string' || symbol.length > 20) throw new Error('Invalid symbol');
            const sanitizedSymbol = symbol.replace(/[^a-zA-Z0-9/-]/g, '');

            const tfMap = { '1m': '1m', '5m': '5m', '15m': '15m', '1h': '1H', '4h': '4H', '1d': '1D' };
            const tf = tfMap[timeframe] || '1H';

            const exchange = new ccxt.okx();
            let targetSymbol = sanitizedSymbol;
            if (sanitizedSymbol.includes('/') && !sanitizedSymbol.includes(':')) {
                targetSymbol = sanitizedSymbol + ':USDT';
            }

            const candles = await exchange.fetchOHLCV(targetSymbol, tf, undefined, Math.min(parseInt(limit) || 100, 500));
            return candles.map(d => ({
                time: d[0] / 1000,
                open: d[1],
                high: d[2],
                low: d[3],
                close: d[4],
                volume: d[5]
            }));
        } catch (error) {
            console.error('OKX Candle fetch error:', error.message);
            return [];
        }
    });

    ipcMain.handle('bitget-get-candles', async (event, { symbol, timeframe, limit = 100 }) => {
        try {
            if (!symbol || typeof symbol !== 'string' || symbol.length > 20) throw new Error('Invalid symbol');
            const sanitizedSymbol = symbol.replace(/[^a-zA-Z0-9/-]/g, '');

            const exchange = await getBitgetExchange();
            const targetSymbol = resolveBitgetSymbol(sanitizedSymbol, exchange.markets);

            if (!targetSymbol) {
                console.error(`[Bitget] Symbol not found: ${sanitizedSymbol}`);
                return [];
            }

            const numLimit = Math.min(parseInt(limit) || 100, 500);
            const candles = await exchange.fetchOHLCV(targetSymbol, timeframe, undefined, numLimit);
            console.log(`[Bitget] Got ${candles?.length || 0} candles for ${symbol}`);

            return candles.map(d => ({
                timestamp: d[0],
                open: d[1],
                high: d[2],
                low: d[3],
                close: d[4],
                volume: d[5]
            }));
        } catch (error) {
            console.error(`[Bitget] Error for ${symbol}:`, error.message);
            return [];
        }
    });
    console.log('--- REGISTERED BITGET HANDLER ---');

    ipcMain.handle('get-machine-id', async () => {
        try {
            const mid = await import('node-machine-id');
            const machineIdFunc = mid.machineId || (mid.default && mid.default.machineId) || mid.default;
            if (typeof machineIdFunc === 'function') return await machineIdFunc();
            throw new Error('machineId functionality missing');
        } catch (error) {
            const storedId = store.get('persistent_device_id');
            if (storedId) return storedId;
            const newId = crypto.randomUUID();
            store.set('persistent_device_id', newId);
            return newId;
        }
    });
}
