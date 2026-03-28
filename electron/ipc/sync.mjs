/**
 * sync.mjs - IPC handlers for Exchange Trade Synchronization
 * THE WISE PROPHET v23.0 [MODULAR]
 */
import ccxt from 'ccxt';

export function setupSyncHandlers(ipcMain) {
    const retryWithBackoff = async (fn, retries = 3) => {
        for (let i = 0; i < retries; i++) {
            try { return await fn(); }
            catch (error) {
                if (i === retries - 1) throw error;
                await new Promise(r => setTimeout(r, Math.pow(2, i) * 1000));
            }
        }
    };

    const validateParams = (params, required = []) => {
        for (const field of required) {
            if (!params[field] || typeof params[field] !== 'string' || params[field].length > 1000) {
                throw new Error(`Invalid or missing ${field}`);
            }
        }
        if (params.syncLimit && (typeof params.syncLimit !== 'number' || params.syncLimit > 1000)) {
            params.syncLimit = 100; // Force safe limit
        }
        return true;
    };

    // OKX History Sync (Futures/Swap)
    ipcMain.handle('okx-get-history', async (event, params) => {
        try {
            validateParams(params, ['apiKey', 'secretKey', 'passphrase']);
            const { apiKey, secretKey, passphrase, existingIds = [], syncLimit = 100 } = params;

            const exchange = new ccxt.okx({ apiKey, secret: secretKey, password: passphrase, enableRateLimit: true, options: { defaultType: 'swap' } });
            const instTypes = ['SWAP', 'FUTURES'];
            let allResults = [];
            const limitPerRequest = 100;
            const totalRequests = Math.ceil(syncLimit / limitPerRequest);
            const existingSet = new Set(existingIds);

            event.sender.send('sync-progress', { current: 0, message: 'Đồng bộ OKX Futures...' });

            for (const instType of instTypes) {
                const queryParams = { instType, limit: limitPerRequest.toString() };
                for (let i = 0; i < totalRequests && i < 10; i++) {
                    const response = await retryWithBackoff(() => exchange.privateGetAccountPositionsHistory(queryParams));
                    if (response.code !== '0') throw new Error(`OKX API error: ${response.code}`);
                    const positions = response.data || [];
                    if (positions.length === 0) break;

                    for (const pos of positions) {
                        const pnl = parseFloat(pos.realizedPnl || pos.pnl || 0);
                        const closeTime = pos.uTime || pos.cTime;
                        if (!closeTime || pnl === 0) continue;

                        const tradeId = `${pos.posId}-${closeTime}`;
                        if (existingSet.has(tradeId)) continue;

                        let tradeSide = pos.posSide === 'short' ? 'sell' : 'buy';
                        if (pos.posSide === 'net') tradeSide = parseFloat(pos.pos || 0) < 0 ? 'sell' : 'buy';

                        const openPx = parseFloat(pos.openAvgPx || pos.avgPx || pos.openPx || 0);
                        const closePx = parseFloat(pos.closeAvgPx || pos.closePx || pos.avgPx || 0);
                        const volume = Math.abs(parseFloat(pos.closeTotalPos || pos.pos || 0));

                        allResults.push({
                            id: tradeId,
                            date: new Date(parseInt(closeTime)).toISOString().split('T')[0],
                            symbol: pos.instId,
                            type: instType,
                            side: tradeSide,
                            volume: parseFloat(volume.toFixed(2)),
                            leverage: parseFloat(pos.lever || '1'),
                            pnl: parseFloat(pnl.toFixed(2)),
                            entryPrice: openPx || null,
                            exitPrice: closePx || null,
                            openTime: parseInt(pos.cTime || pos.ctime),
                            closeTime: parseInt(closeTime),
                            status: 'Đã đóng',
                            note: `OKX ${instType} Sync`
                        });
                    }
                    if (positions.length > 0) queryParams.after = positions[positions.length - 1].posId;
                    if (positions.length < limitPerRequest) break;
                    await new Promise(r => setTimeout(r, 1000));
                }
            }
            return allResults;
        } catch (error) { throw error; }
    });

    // OKX Spot Sync
    ipcMain.handle('okx-get-spot-history', async (event, params) => {
        try {
            validateParams(params, ['apiKey', 'secretKey', 'passphrase']);
            const { apiKey, secretKey, passphrase, existingIds = [], syncLimit = 100 } = params;
            const exchange = new ccxt.okx({ apiKey, secret: secretKey, password: passphrase, enableRateLimit: true, options: { defaultType: 'spot' } });
            let allResults = [];
            const existingSet = new Set(existingIds);
            const queryParams = { instType: 'SPOT', limit: '100' };

            const response = await retryWithBackoff(() => exchange.privateGetTradeFillsHistory(queryParams));
            const fills = response.data || [];

            const orderMap = new Map();
            fills.forEach(f => { if (!orderMap.has(f.ordId)) orderMap.set(f.ordId, []); orderMap.get(f.ordId).push(f); });

            for (const [orderId, orderFills] of orderMap) {
                const f = orderFills[0];
                const tradeId = `spot-${orderId}-${f.ts}`;
                if (existingSet.has(tradeId)) continue;

                let totalVolume = 0;
                let totalFee = 0;
                orderFills.forEach(fill => {
                    totalVolume += parseFloat(fill.fillSz) * parseFloat(fill.fillPx);
                    if (fill.feeCcy === 'USDT') totalFee += Math.abs(parseFloat(fill.fee));
                });

                allResults.push({
                    id: tradeId,
                    date: new Date(parseInt(f.ts)).toISOString().split('T')[0],
                    symbol: f.instId,
                    type: 'SPOT',
                    side: f.side,
                    volume: totalVolume,
                    leverage: 1,
                    pnl: -totalFee,
                    note: `OKX Spot Sync (Fees)`
                });
            }
            return allResults;
        } catch (error) { throw error; }
    });

    // Binance Sync (Simplified)
    ipcMain.handle('binance-get-history', async (event, params) => {
        try {
            validateParams(params, ['apiKey', 'secretKey']);
            const { apiKey, secretKey } = params;
            const exchange = new ccxt.binance({ apiKey, secret: secretKey, enableRateLimit: true, options: { defaultType: 'future' } });
            // Placeholder logic -> Real logic needs to be implemented similar to OKX if needed
            // For now, returning empty to prevent crash
            return [];
        } catch (error) { return []; }
    });

    // Bitget Sync (Futures)
    ipcMain.handle('bitget-get-history', async (event, params) => {
        try {
            validateParams(params, ['apiKey', 'secretKey', 'passphrase']);
            const { apiKey, secretKey, passphrase, existingIds = [], syncLimit = 100 } = params;

            const exchange = new ccxt.bitget({
                apiKey,
                secret: secretKey,
                password: passphrase,
                enableRateLimit: true,
                options: { defaultType: 'swap' }
            });

            const existingSet = new Set(existingIds);
            let allResults = [];

            event.sender.send('sync-progress', { current: 0, message: 'Đang kết nối Bitget Futures...' });

            // Fetch fills for USDT-M Futures using v2 endpoint
            let fills = [];
            try {
                const response = await exchange.privateMixGetOrderFillHistory({
                    productType: 'USDT-FUTURES',
                    limit: Math.min(syncLimit, 100).toString()
                });

                if (response.code === '00000' && response.data && response.data.fillList) {
                    fills = response.data.fillList;
                }
            } catch (e) {
                console.error('Bitget fetch history failed:', e);
                // Fallback attempt with generic fetchMyTrades if available/supported
            }

            for (const f of fills) {
                const id = `bitget-${f.orderId}-${f.tradeId}`;
                if (existingSet.has(id)) continue;

                allResults.push({
                    id: id,
                    date: new Date(parseInt(f.cTime)).toISOString().split('T')[0],
                    symbol: f.symbol,
                    type: 'FUTURES',
                    side: (f.side && f.side.toLowerCase().includes('short')) || (f.side && f.side.toLowerCase().includes('sell')) ? 'sell' : 'buy',
                    volume: parseFloat(f.baseVolume || f.size || 0),
                    leverage: 1,
                    pnl: 0,
                    entryPrice: parseFloat(f.price || 0),
                    exitPrice: parseFloat(f.price || 0),
                    status: 'Đã khớp',
                    note: 'Bitget Sync'
                });
            }

            return allResults;
        } catch (error) {
            console.error('Bitget Sync Error:', error.message);
            throw error;
        }
    });

    // Bitfinex Sync (Spot)
    ipcMain.handle('bitfinex-get-history', async (event, params) => {
        try {
            validateParams(params, ['apiKey', 'secretKey']);
            const { apiKey, secretKey, existingIds = [], syncLimit = 100 } = params;

            const exchange = new ccxt.bitfinex({
                apiKey,
                secret: secretKey,
                enableRateLimit: true
            });

            const existingSet = new Set(existingIds);
            let allResults = [];

            event.sender.send('sync-progress', { current: 0, message: 'Đang kết nối Bitfinex...' });

            // Fetch my trades
            const trades = await retryWithBackoff(() => exchange.fetchMyTrades(undefined, undefined, Math.min(syncLimit, 100)));

            for (const t of trades) {
                const id = `bitfinex-${t.id}`;
                if (existingSet.has(id)) continue;

                allResults.push({
                    id: id,
                    date: new Date(t.timestamp).toISOString().split('T')[0],
                    symbol: t.symbol,
                    type: 'SPOT',
                    side: t.side,
                    volume: t.amount * t.price,
                    leverage: 1,
                    pnl: t.fee ? -t.fee.cost : 0, // Simplified PnL for spot (fees)
                    entryPrice: t.price,
                    exitPrice: t.price,
                    status: 'Đã khớp',
                    note: 'Bitfinex Sync'
                });
            }

            return allResults;
        } catch (error) {
            console.error('Bitfinex Sync Error:', error.message);
            throw error;
        }
    });
}
