/**
 * priceAction.js - Price Action Pattern Detection
 * Part of THE WISE PROPHET ENGINE v25.0
 * 
 * Detects classic candlestick patterns and Price Action signals.
 * Designed to work alongside SMC for confirmation:
 *   SMC = WHERE to trade (structure, POI, OB)
 *   PA  = WHEN to trade (confirmation candle patterns)
 */

const PA = {
    /**
     * Classify a single candle's anatomy
     * @param {Object} c - Candle { open, high, low, close }
     * @returns {{ body, totalRange, upperWick, lowerWick, bodyRatio, isBullish, isDoji }}
     */
    anatomy: (c) => {
        const body = Math.abs(c.close - c.open);
        const totalRange = (c.high - c.low) || 0.0001;
        const upperWick = c.high - Math.max(c.open, c.close);
        const lowerWick = Math.min(c.open, c.close) - c.low;
        const isBullish = c.close > c.open;
        const bodyRatio = body / totalRange;
        const isDoji = bodyRatio < 0.1;

        return { body, totalRange, upperWick, lowerWick, bodyRatio, isBullish, isDoji };
    },

    // ══════════════════════════════════════════
    //  SINGLE CANDLE PATTERNS
    // ══════════════════════════════════════════

    /**
     * Pin Bar (Hammer / Shooting Star)
     * Long wick rejection candle — strongest PA reversal signal
     */
    isPinBar: (c, direction = null) => {
        const a = PA.anatomy(c);
        if (a.totalRange === 0) return false;

        // Bullish pin bar: long lower wick, small upper wick
        const isBullishPin = a.lowerWick > a.body * 2 && a.upperWick < a.body * 0.5 && a.bodyRatio < 0.35;
        // Bearish pin bar: long upper wick, small lower wick
        const isBearishPin = a.upperWick > a.body * 2 && a.lowerWick < a.body * 0.5 && a.bodyRatio < 0.35;

        if (direction === 'BULLISH') return isBullishPin;
        if (direction === 'BEARISH') return isBearishPin;
        return isBullishPin || isBearishPin;
    },

    /**
     * Marubozu — Strong momentum candle (full body, tiny wicks)
     */
    isMarubozu: (c) => {
        const a = PA.anatomy(c);
        return a.bodyRatio > 0.85 && a.upperWick < a.body * 0.1 && a.lowerWick < a.body * 0.1;
    },

    /**
     * Doji — Indecision candle
     */
    isDoji: (c) => {
        const a = PA.anatomy(c);
        return a.isDoji;
    },

    /**
     * Dragonfly Doji — Bullish reversal at support
     */
    isDragonfly: (c) => {
        const a = PA.anatomy(c);
        return a.isDoji && a.lowerWick > a.totalRange * 0.6 && a.upperWick < a.totalRange * 0.1;
    },

    /**
     * Gravestone Doji — Bearish reversal at resistance
     */
    isGravestone: (c) => {
        const a = PA.anatomy(c);
        return a.isDoji && a.upperWick > a.totalRange * 0.6 && a.lowerWick < a.totalRange * 0.1;
    },

    // ══════════════════════════════════════════
    //  MULTI-CANDLE PATTERNS
    // ══════════════════════════════════════════

    /**
     * Engulfing Pattern — Strong reversal
     * Current candle completely engulfs previous candle's body
     */
    isEngulfing: (prev, curr) => {
        const pA = PA.anatomy(prev);
        const cA = PA.anatomy(curr);

        if (cA.bodyRatio < 0.4) return false; // Current must have meaningful body

        // Bullish engulfing: previous bearish, current bullish, current body covers previous
        if (!pA.isBullish && cA.isBullish && curr.close > prev.open && curr.open <= prev.close) {
            return 'BULLISH_ENGULFING';
        }
        // Bearish engulfing
        if (pA.isBullish && !cA.isBullish && curr.close < prev.open && curr.open >= prev.close) {
            return 'BEARISH_ENGULFING';
        }
        return false;
    },

    /**
     * Inside Bar — Consolidation / Compression (single candle)
     */
    isInsideBar: (prev, curr) => {
        return curr.high <= prev.high && curr.low >= prev.low;
    },

    /**
     * Outside Bar (Engulf both sides) — Strong momentum
     */
    isOutsideBar: (prev, curr) => {
        return curr.high > prev.high && curr.low < prev.low;
    },

    /**
     * Tweezer Top/Bottom — Equal rejection at same level
     */
    isTweezers: (prev, curr) => {
        const tolerance = (curr.high - curr.low) * 0.05 || 0.01;

        // Tweezers Bottom: both candles have nearly identical lows
        if (Math.abs(prev.low - curr.low) < tolerance && PA.anatomy(prev).isBullish !== PA.anatomy(curr).isBullish) {
            return PA.anatomy(curr).isBullish ? 'TWEEZERS_BOTTOM' : false;
        }
        // Tweezers Top: both candles have nearly identical highs
        if (Math.abs(prev.high - curr.high) < tolerance && PA.anatomy(prev).isBullish !== PA.anatomy(curr).isBullish) {
            return !PA.anatomy(curr).isBullish ? 'TWEEZERS_TOP' : false;
        }
        return false;
    },

    /**
     * Morning Star / Evening Star — 3-candle reversal
     */
    isStar: (c1, c2, c3) => {
        const a1 = PA.anatomy(c1);
        const a2 = PA.anatomy(c2);
        const a3 = PA.anatomy(c3);

        // Morning Star: bearish → small body (gap down) → bullish (closes > 50% of c1 body)
        if (!a1.isBullish && a1.bodyRatio > 0.5 && a2.bodyRatio < 0.3 && a3.isBullish && a3.bodyRatio > 0.4) {
            if (c3.close > (c1.open + c1.close) / 2) return 'MORNING_STAR';
        }
        // Evening Star: bullish → small body (gap up) → bearish (closes < 50% of c1 body)
        if (a1.isBullish && a1.bodyRatio > 0.5 && a2.bodyRatio < 0.3 && !a3.isBullish && a3.bodyRatio > 0.4) {
            if (c3.close < (c1.open + c1.close) / 2) return 'EVENING_STAR';
        }
        return false;
    },

    /**
     * Three White Soldiers / Three Black Crows — Strong continuation
     */
    isThreeInARow: (c1, c2, c3) => {
        const a1 = PA.anatomy(c1);
        const a2 = PA.anatomy(c2);
        const a3 = PA.anatomy(c3);

        // Three White Soldiers: 3 consecutive bullish with higher closes
        if (a1.isBullish && a2.isBullish && a3.isBullish &&
            c2.close > c1.close && c3.close > c2.close &&
            a1.bodyRatio > 0.5 && a2.bodyRatio > 0.5 && a3.bodyRatio > 0.5) {
            return 'THREE_WHITE_SOLDIERS';
        }
        // Three Black Crows
        if (!a1.isBullish && !a2.isBullish && !a3.isBullish &&
            c2.close < c1.close && c3.close < c2.close &&
            a1.bodyRatio > 0.5 && a2.bodyRatio > 0.5 && a3.bodyRatio > 0.5) {
            return 'THREE_BLACK_CROWS';
        }
        return false;
    },

    // ══════════════════════════════════════════
    //  MAIN SCANNER: Scan candles for all patterns
    // ══════════════════════════════════════════

    /**
     * Scan the last N candles for Price Action patterns
     * @param {Array} candles - OHLCV candle array
     * @param {number} lookback - How many recent candles to scan (default 10)
     * @returns {{ patterns: Array, summary: Object }}
     */
    scan: (candles, lookback = 10) => {
        if (!candles || candles.length < 5) return { patterns: [], summary: { bullish: 0, bearish: 0, neutral: 0, strongestSignal: null } };

        const recent = candles.slice(-lookback);
        const patterns = [];

        for (let i = 0; i < recent.length; i++) {
            const c = recent[i];
            const globalIdx = candles.length - lookback + i;

            // Single candle patterns (only on last 3 candles for relevance)
            if (i >= recent.length - 3) {
                if (PA.isPinBar(c, 'BULLISH')) {
                    patterns.push({ type: 'PIN_BAR', bias: 'BULLISH', candle: globalIdx, time: c.time, strength: 85, description: 'Bullish Pin Bar — strong lower wick rejection' });
                }
                if (PA.isPinBar(c, 'BEARISH')) {
                    patterns.push({ type: 'PIN_BAR', bias: 'BEARISH', candle: globalIdx, time: c.time, strength: 85, description: 'Bearish Pin Bar — strong upper wick rejection' });
                }
                if (PA.isMarubozu(c)) {
                    const bias = PA.anatomy(c).isBullish ? 'BULLISH' : 'BEARISH';
                    patterns.push({ type: 'MARUBOZU', bias, candle: globalIdx, time: c.time, strength: 70, description: `${bias} Marubozu — pure momentum candle` });
                }
                if (PA.isDragonfly(c)) {
                    patterns.push({ type: 'DRAGONFLY_DOJI', bias: 'BULLISH', candle: globalIdx, time: c.time, strength: 65, description: 'Dragonfly Doji — bullish reversal signal' });
                }
                if (PA.isGravestone(c)) {
                    patterns.push({ type: 'GRAVESTONE_DOJI', bias: 'BEARISH', candle: globalIdx, time: c.time, strength: 65, description: 'Gravestone Doji — bearish reversal signal' });
                }
                if (PA.isDoji(c) && !PA.isDragonfly(c) && !PA.isGravestone(c)) {
                    patterns.push({ type: 'DOJI', bias: 'NEUTRAL', candle: globalIdx, time: c.time, strength: 30, description: 'Doji — market indecision' });
                }
            }

            // Multi-candle patterns
            if (i > 0) {
                const prev = recent[i - 1];

                const engulfing = PA.isEngulfing(prev, c);
                if (engulfing) {
                    const bias = engulfing.includes('BULLISH') ? 'BULLISH' : 'BEARISH';
                    patterns.push({ type: engulfing, bias, candle: globalIdx, time: c.time, strength: 90, description: `${engulfing.replace('_', ' ')} — powerful reversal pattern` });
                }

                const tweezers = PA.isTweezers(prev, c);
                if (tweezers) {
                    const bias = tweezers.includes('BOTTOM') ? 'BULLISH' : 'BEARISH';
                    patterns.push({ type: tweezers, bias, candle: globalIdx, time: c.time, strength: 75, description: `${tweezers.replace('_', ' ')} — double rejection reversal` });
                }

                if (PA.isInsideBar(prev, c) && i >= recent.length - 2) {
                    patterns.push({ type: 'INSIDE_BAR', bias: 'NEUTRAL', candle: globalIdx, time: c.time, strength: 40, description: 'Inside Bar — consolidation before expansion' });
                }

                if (PA.isOutsideBar(prev, c) && i >= recent.length - 2) {
                    const bias = PA.anatomy(c).isBullish ? 'BULLISH' : 'BEARISH';
                    patterns.push({ type: 'OUTSIDE_BAR', bias, candle: globalIdx, time: c.time, strength: 80, description: `${bias} Outside Bar — volatile engulfment` });
                }
            }

            // 3-candle patterns
            if (i > 1) {
                const c1 = recent[i - 2];
                const c2 = recent[i - 1];
                const c3 = c;

                const star = PA.isStar(c1, c2, c3);
                if (star) {
                    const bias = star === 'MORNING_STAR' ? 'BULLISH' : 'BEARISH';
                    patterns.push({ type: star, bias, candle: globalIdx, time: c.time, strength: 92, description: `${star.replace('_', ' ')} — classic 3-candle reversal` });
                }

                const threeRow = PA.isThreeInARow(c1, c2, c3);
                if (threeRow) {
                    const bias = threeRow.includes('WHITE') ? 'BULLISH' : 'BEARISH';
                    patterns.push({ type: threeRow, bias, candle: globalIdx, time: c.time, strength: 88, description: `${threeRow.replace(/_/g, ' ')} — strong continuation` });
                }
            }
        }

        // Sort by most recent first, then by strength
        patterns.sort((a, b) => b.candle - a.candle || b.strength - a.strength);

        // Summary
        const bullish = patterns.filter(p => p.bias === 'BULLISH').length;
        const bearish = patterns.filter(p => p.bias === 'BEARISH').length;
        const neutral = patterns.filter(p => p.bias === 'NEUTRAL').length;
        const strongestSignal = patterns[0] || null;

        return {
            patterns,
            summary: { bullish, bearish, neutral, strongestSignal }
        };
    },

    /**
     * Contextual PA check: "Is there PA confirmation at this POI?"
     * Used by the AI to validate entries — SMC says WHERE, PA says WHEN.
     * 
     * @param {Array} candles - Recent candle data
     * @param {string} expectedBias - 'BULLISH' or 'BEARISH'
     * @returns {{ confirmed: boolean, signal: Object|null, confidence: number }}
     */
    confirmEntry: (candles, expectedBias) => {
        if (!candles || candles.length < 5) return { confirmed: false, signal: null, confidence: 0 };

        const { patterns } = PA.scan(candles, 5);

        // Find the strongest pattern that matches expected bias
        const matching = patterns.filter(p => p.bias === expectedBias);

        if (matching.length === 0) {
            // Check for a doji at least (indecision = potential reversal)
            const doji = patterns.find(p => p.type === 'DOJI' || p.type === 'INSIDE_BAR');
            if (doji) {
                return { confirmed: false, signal: doji, confidence: 25, reason: 'Indecision detected — wait for confirmation close' };
            }
            return { confirmed: false, signal: null, confidence: 0, reason: 'No PA confirmation — stay out' };
        }

        const best = matching[0];
        const confidence = Math.min(100, best.strength + matching.length * 5);

        return {
            confirmed: confidence >= 60,
            signal: best,
            confidence,
            reason: confidence >= 60
                ? `PA Confirmed: ${best.description}`
                : `Weak PA signal: ${best.description} — use caution`
        };
    }
};

export default PA;
