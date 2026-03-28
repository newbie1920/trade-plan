/**
 * simulation.js - High-Performance Simulation for Genetic Optimization
 * THE WISE PROPHET ENGINE v25.0
 * 
 * Uses real SMC structure detection instead of SMA.
 * Calculates Sharpe Ratio, max drawdown, and win streaks for fitness.
 */
import SMC from './smc';
import PA from './priceAction';
import { REASONER } from './reasoner';

/**
 * Run a fast forward simulation on candle data using given parameters.
 * This is the fitness evaluator for the genetic algorithm.
 *
 * @param {Array} candleData - Array of OHLCV candles (needs 200+ for reliable results)
 * @param {Object} params - { slBuffer, tpRatio, weights }
 * @returns {{ pnl, winRate, trades, fitness, maxDrawdown, sharpe, consecutiveLosses }}
 */
export const runFastSimulation = (candleData, params, config = {}) => {
    const { commissionPercent = 0.04, slippagePercent = 0.02 } = config; // Defaults
    const totalCostPercent = commissionPercent + slippagePercent;
    if (!candleData || candleData.length < 200) {
        return { pnl: -9999, winRate: 0, trades: 0, fitness: -9999, maxDrawdown: 0, sharpe: 0, consecutiveLosses: 0 };
    }

    let balance = 10000;
    let peakBalance = balance;
    let maxDrawdown = 0;
    let winCount = 0;
    let lossCount = 0;
    let consecutiveLosses = 0;
    let maxConsecutiveLosses = 0;
    const returns = []; // For Sharpe Ratio calculation

    const startIndex = Math.max(60, candleData.length - 600);
    const riskPerTrade = balance * 0.01; // 1% risk per trade

    for (let i = startIndex; i < candleData.length - 30; i += 1) {
        const lookback = candleData.slice(Math.max(0, i - 50), i);
        if (lookback.length < 30) continue;

        // ─── SMC Structure Detection (instead of SMA) ───
        const structure = SMC.detectStructure(lookback, false);
        const trend = structure.trend;
        if (trend === 'SIDEWAYS' || trend === 'Neutral') continue; // Skip ranging markets

        // ─── PA Confirmation on last few candles ───
        const paResult = PA.confirmEntry(lookback.slice(-5), trend);
        if (!paResult.confirmed) continue; // No PA signal = no trade

        // ─── POI / Entry calculation ───
        const pois = SMC.findPOIs(lookback, trend);
        if (pois.length === 0) continue;

        const entryCandle = candleData[i];
        const entryPrice = entryCandle.close;

        // ─── SL/TP from swing points ───
        const swings = SMC.findSwingPoints(lookback);
        let sl, tp;

        if (trend === 'BULLISH') {
            const swingLow = swings.lows[0]?.price || entryPrice * 0.995;
            sl = swingLow * (1 - 0.001 * params.slBuffer);
            tp = entryPrice + (entryPrice - sl) * params.tpRatio;
        } else {
            const swingHigh = swings.highs[0]?.price || entryPrice * 1.005;
            sl = swingHigh * (1 + 0.001 * params.slBuffer);
            tp = entryPrice - (sl - entryPrice) * params.tpRatio;
        }

        // Validate SL distance (skip unreasonable trades)
        const slDist = Math.abs(entryPrice - sl);
        if (slDist < entryPrice * 0.0005 || slDist > entryPrice * 0.05) continue;

        const positionSize = riskPerTrade / slDist;

        // ─── Fast-forward trade outcome ───
        const future = candleData.slice(i + 1, i + 30);
        let tradeResult = 0;
        let traded = false;

        for (const f of future) {
            let grossResult = 0;
            if (trend === 'BULLISH') {
                if (f.low <= sl) {
                    grossResult = (sl - entryPrice) * positionSize;
                    traded = true;
                } else if (f.high >= tp) {
                    grossResult = (tp - entryPrice) * positionSize;
                    traded = true;
                }
            } else {
                if (f.high >= sl) {
                    grossResult = (entryPrice - sl) * positionSize * -1;
                    traded = true;
                } else if (f.low <= tp) {
                    grossResult = (entryPrice - tp) * positionSize;
                    traded = true;
                }
            }

            if (traded) {
                // Apply costs: commission + slippage on the full volume (entry + exit?)
                // Usually comm is on Opening and Closing. Slippage on both.
                // approximate volume = entryPrice * positionSize.
                // Total cost = volume * 2 * (comm + slip)? Or just once?
                // Let's assume the percent is "per trade" (round trip or single side?)
                // Usually user thinks 0.04% is per order. So roundtrip is 0.08%.
                // Logic: cost = (entryPrice * positionSize) * (totalCostPercent / 100) * 2; // entry + exit
                // Wait, user req says: realPnl = pnl - (tradeValue * commissionPercent / 100) - ...
                // "tradeValue is qty * price". Usually means Notional Value.
                // Let's assume the params passed are per-turn or total?
                // Standard crypto comm is 0.02% - 0.05% per side.
                // Let's treat totalCostPercent as the ROUND TRIP cost to be safe, or just follow the formula exactly.
                // Formula given: realPnl = pnl - (tradeValue * commissionPercent / 100) ...
                // I will apply it to the notional value.
                const tradeValue = entryPrice * positionSize;
                const cost = tradeValue * (totalCostPercent / 100);

                tradeResult = grossResult - cost;
                break;
            }
        }

        if (!traded) continue; // Trade expired without hitting SL or TP

        // ─── Update stats ───
        balance += tradeResult;
        returns.push(tradeResult / balance);

        if (tradeResult > 0) {
            winCount++;
            consecutiveLosses = 0;
        } else {
            lossCount++;
            consecutiveLosses++;
            maxConsecutiveLosses = Math.max(maxConsecutiveLosses, consecutiveLosses);
        }

        // Drawdown tracking
        peakBalance = Math.max(peakBalance, balance);
        const currentDrawdown = (peakBalance - balance) / peakBalance;
        maxDrawdown = Math.max(maxDrawdown, currentDrawdown);

        // Skip ahead after trade to avoid overlapping
        i += 5;
    }

    // ─── Calculate final metrics ───
    const totalTrades = winCount + lossCount;
    const winRate = totalTrades > 0 ? (winCount / totalTrades) * 100 : 0;
    const pnl = balance - 10000;

    // Sharpe Ratio (annualized, simplified)
    let sharpe = 0;
    if (returns.length > 1) {
        const avgReturn = returns.reduce((a, b) => a + b, 0) / returns.length;
        const stdDev = Math.sqrt(returns.reduce((s, r) => s + (r - avgReturn) ** 2, 0) / (returns.length - 1));
        sharpe = stdDev > 0 ? (avgReturn / stdDev) * Math.sqrt(252) : 0;
    }

    // ─── Composite Fitness Score ───
    // Rewards: high Sharpe, good win rate, low drawdown, sufficient trades
    const tradePenalty = totalTrades < 5 ? 0.3 : totalTrades < 10 ? 0.6 : 1.0;
    const drawdownPenalty = 1 - maxDrawdown * 2; // Heavy penalty for >50% drawdown
    const streakPenalty = maxConsecutiveLosses >= 5 ? 0.5 : maxConsecutiveLosses >= 3 ? 0.8 : 1.0;

    const fitness = (
        (sharpe * 30) +        // Sharpe is king
        (winRate * 0.5) +      // Win rate bonus
        (pnl * 0.01)           // Raw PnL bonus (scaled down)
    ) * tradePenalty * Math.max(0.1, drawdownPenalty) * streakPenalty;

    return {
        pnl: parseFloat(pnl.toFixed(2)),
        winRate: parseFloat(winRate.toFixed(1)),
        trades: totalTrades,
        fitness: parseFloat(fitness.toFixed(2)),
        maxDrawdown: parseFloat((maxDrawdown * 100).toFixed(1)),
        sharpe: parseFloat(sharpe.toFixed(3)),
        consecutiveLosses: maxConsecutiveLosses
    };
};

export default runFastSimulation;
