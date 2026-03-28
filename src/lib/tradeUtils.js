
export const getTradeSttMap = (allTrades) => {
    if (!allTrades || !Array.isArray(allTrades)) return {};

    // Clone and sort by date ascending (oldest first) to assign sequential IDs
    const sorted = [...allTrades].sort((a, b) => {
        const dateA = new Date(a.date).getTime();
        const dateB = new Date(b.date).getTime();
        return dateA - dateB;
    });

    const map = {};
    sorted.forEach((trade, index) => {
        map[trade.id] = index + 1;
    });
    return map;
};

/**
 * Calculates Net PnL after subtracting trading fees.
 * Fee is applied twice (Entry & Exit) on the notional volume.
 * @param {number} pnl - Original PnL (Gross or Exchange-reported)
 * @param {number} volume - Notional volume (USD value)
 * @param {number} feePercent - Fee percentage (e.g., 0.1)
 * @returns {number} Net PnL rounded to 2 decimals
 */
export const calculateTradeNetPnl = (pnl, volume, feePercent) => {
    const feeDecimal = (parseFloat(feePercent) || 0) / 100;
    // Total fee = Volume * Fee% (Open) + Volume * Fee% (Close)
    const totalFee = (parseFloat(volume) || 0) * feeDecimal * 2;
    return parseFloat((pnl - totalFee).toFixed(2));
};
