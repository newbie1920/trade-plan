/**
 * correlationEngine.js - Multi-Asset Correlation Intelligence
 * Part of THE WISE PROPHET ENGINE v25.0
 * 
 * Analyzes the relationship between BTC/USD (Risk Asset) and XAU/USD (Safe Haven).
 * Detects:
 * 1. Correlation Regime (Risk-On / Risk-Off)
 * 2. Divergences (Leading indicator for reversals)
 * 3. Confidence adjustments based on market alignment
 */

const CORRELATION = {
    /**
     * Calculate Pearson Correlation Coefficient (r)
     * r ranges from -1 (perfect negative) to +1 (perfect positive)
     * 
     * @param {Array} a - Array of numbers (Asset A prices)
     * @param {Array} b - Array of numbers (Asset B prices)
     * @returns {number} Pearson coefficient (-1 to 1)
     */
    pearson: (a, b) => {
        if (a.length !== b.length || a.length < 2) return 0;

        const n = a.length;
        const sumA = a.reduce((sum, x) => sum + x, 0);
        const sumB = b.reduce((sum, x) => sum + x, 0);

        const sumA2 = a.reduce((sum, x) => sum + (x * x), 0);
        const sumB2 = b.reduce((sum, x) => sum + (x * x), 0);

        const sumAB = a.reduce((sum, x, i) => sum + (x * b[i]), 0);

        const numerator = (n * sumAB) - (sumA * sumB);
        const denominator = Math.sqrt(((n * sumA2) - (sumA * sumA)) * ((n * sumB2) - (sumB * sumB)));

        if (denominator === 0) return 0;
        return numerator / denominator;
    },

    /**
     * Analyze correlation between BTC and XAU candles
     * @param {Array} btcCandles - Array of {close, time}
     * @param {Array} xauCandles - Array of {close, time}
     * @param {number} lookback - Number of periods to analyze (e.g., 50)
     */
    analyze: (btcCandles, xauCandles, lookback = 50) => {
        if (!btcCandles || !xauCandles || btcCandles.length < lookback || xauCandles.length < lookback) {
            return { r: 0, regime: 'UNKNOWN', divergence: false };
        }

        // Synchronize data (simple implementation: take last N from both)
        // Ideally should match timestamps, but for similar timeframes, index match is rough approx
        const btc = btcCandles.slice(-lookback).map(c => c.close);
        const xau = xauCandles.slice(-lookback).map(c => c.close);

        const r = CORRELATION.pearson(btc, xau);

        // Determine Regime
        let regime = 'NEUTRAL';
        if (r > 0.7) regime = 'RISK_ON';         // Both rising/falling together (Liquidity Wave)
        else if (r < -0.6) regime = 'RISK_OFF';  // Inverse (Flight to safety vs Risk)
        else regime = 'DECOUPLED';               // Independent movement

        // Detect Divergence (Leading Indicator)
        // e.g. Correlation is dropping while prices are still rising
        const prevR = CORRELATION.pearson(
            btcCandles.slice(-lookback * 2, -lookback).map(c => c.close),
            xauCandles.slice(-lookback * 2, -lookback).map(c => c.close)
        );

        const divergence = Math.abs(r - prevR) > 0.5; // Massive shift in correlation

        return {
            r: parseFloat(r.toFixed(3)),
            regime,
            divergence,
            prevR: parseFloat(prevR.toFixed(3)),
            shift: divergence ? (r > prevR ? 'ZIPPING' : 'SPLITTING') : 'STABLE'
        };
    },

    /**
     * Adjust AI confidence based on correlation confirmation
     * 
     * @param {string} asset - 'BTC' or 'XAU'
     * @param {string} trend - 'BULLISH' or 'BEARISH'
     * @param {Object} analysis - Result from CORRELATION.analyze()
     */
    getConfidenceAdjustment: (asset, trend, analysis) => {
        const { r, regime, divergence } = analysis;
        let bonus = 0;
        let warning = null;

        // 1. RISK-ON REGIME (r > 0.7)
        if (regime === 'RISK_ON') {
            // Strong USD weakness usually lifts both
            if (trend === 'BULLISH') {
                bonus += 10;
            } else if (trend === 'BEARISH') {
                bonus += 10; // Strong USD strength pushes both down
            }
        }

        // 2. RISK-OFF REGIME (r < -0.6)
        if (regime === 'RISK_OFF') {
            // Capital rotation: BTC -> XAU or XAU -> BTC
            if (asset === 'BTC' && trend === 'BULLISH') {
                // If BTC pump while XAU dump -> Risk Appetite returning
                // Neutral adjustment, handled by price action
            }
        }

        // 3. REGIME SHIFT (DANGER)
        if (divergence) {
            bonus -= 15;
            warning = 'CORRELATION SHOCK: Market regime is shifting rapidly. Reduce risk.';
        }

        return { bonus, warning };
    }
};

export default CORRELATION;
