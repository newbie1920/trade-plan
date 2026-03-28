/**
 * candleIQ.js - Adaptive Candle Intelligence Module
 * THE WISE PROPHET ENGINE v27.0
 * 
 * Unlike rigid pattern detection (priceAction.js), this module reads
 * the STORY of candles — structure flow, character, momentum decay,
 * and trend sustainability. It adapts to any market behavior.
 * 
 * Philosophy: "Nến ko có công thức cứng nhắc. Phải đọc ngữ cảnh."
 */

const CandleIQ = {

    // ══════════════════════════════════════════════════════
    //  1. STRUCTURE FLOW — HH/HL/LH/LL with Variants
    // ══════════════════════════════════════════════════════

    /**
     * Analyze the swing structure flow on any timeframe.
     * Detects HH/HL/LH/LL with VARIANTS (not textbook):
     * - Failed HH: Made new high but closed below → weakness
     * - Equal HL: Same low level twice → accumulation
     * - Deep Pullback: >61.8% retrace → weak continuation
     * - Shallow Pullback: <38.2% retrace → strong momentum
     * 
     * @param {Array} candles - OHLCV candle array
     * @param {number} lookback - Swing detection sensitivity (default 3)
     * @returns {Object} { flow, swings, quality, description }
     */
    analyzeStructureFlow: (candles, lookback = 3) => {
        if (!candles || candles.length < 15) {
            return { flow: 'UNKNOWN', swings: [], quality: 'UNKNOWN', variants: [], description: 'Insufficient data' };
        }

        // Find swing highs and lows
        const swings = [];
        for (let i = lookback; i < candles.length - lookback; i++) {
            const c = candles[i];
            const leftCandles = candles.slice(i - lookback, i);
            const rightCandles = candles.slice(i + 1, i + lookback + 1);

            const isSwingHigh = leftCandles.every(lc => lc.high <= c.high) && rightCandles.every(rc => rc.high < c.high);
            const isSwingLow = leftCandles.every(lc => lc.low >= c.low) && rightCandles.every(rc => rc.low > c.low);

            if (isSwingHigh) swings.push({ type: 'HIGH', price: c.high, close: c.close, open: c.open, index: i, time: c.time });
            if (isSwingLow) swings.push({ type: 'LOW', price: c.low, close: c.close, open: c.open, index: i, time: c.time });
        }

        if (swings.length < 4) {
            return { flow: 'UNKNOWN', swings, quality: 'UNKNOWN', variants: [], description: 'Not enough swings' };
        }

        // Classify each swing relative to previous same-type swing
        const classified = [];
        const variants = [];
        let lastHigh = null;
        let lastLow = null;

        for (const swing of swings) {
            if (swing.type === 'HIGH') {
                if (lastHigh) {
                    const diff = swing.price - lastHigh.price;
                    const pctDiff = diff / lastHigh.price;

                    if (diff > 0) {
                        // Higher High — but check if it's a failed HH
                        const closedBelowPrevHigh = swing.close < lastHigh.price;
                        if (closedBelowPrevHigh) {
                            classified.push({ ...swing, label: 'FAILED_HH', pctDiff });
                            variants.push('FAILED_HH');
                        } else {
                            classified.push({ ...swing, label: 'HH', pctDiff });
                        }
                    } else if (Math.abs(pctDiff) < 0.002) {
                        // Equal High (within 0.2%)
                        classified.push({ ...swing, label: 'EQH', pctDiff });
                        variants.push('EQUAL_HIGH');
                    } else {
                        // Lower High
                        classified.push({ ...swing, label: 'LH', pctDiff });
                    }
                } else {
                    classified.push({ ...swing, label: 'H0' }); // First high
                }
                lastHigh = swing;
            }

            if (swing.type === 'LOW') {
                if (lastLow) {
                    const diff = swing.price - lastLow.price;
                    const pctDiff = diff / lastLow.price;

                    if (diff < 0) {
                        // Lower Low
                        classified.push({ ...swing, label: 'LL', pctDiff });
                    } else if (Math.abs(pctDiff) < 0.002) {
                        // Equal Low
                        classified.push({ ...swing, label: 'EQL', pctDiff });
                        variants.push('EQUAL_LOW');
                    } else {
                        // Higher Low — check depth
                        if (lastHigh) {
                            const totalMove = lastHigh.price - lastLow.price;
                            const pullbackDepth = totalMove > 0 ? (lastHigh.price - swing.price) / totalMove : 0;

                            if (pullbackDepth > 0.618) {
                                classified.push({ ...swing, label: 'DEEP_HL', pctDiff, pullbackDepth });
                                variants.push('DEEP_PULLBACK');
                            } else if (pullbackDepth < 0.382) {
                                classified.push({ ...swing, label: 'SHALLOW_HL', pctDiff, pullbackDepth });
                                variants.push('SHALLOW_PULLBACK');
                            } else {
                                classified.push({ ...swing, label: 'HL', pctDiff, pullbackDepth });
                            }
                        } else {
                            classified.push({ ...swing, label: 'HL', pctDiff });
                        }
                    }
                } else {
                    classified.push({ ...swing, label: 'L0' }); // First low
                }
                lastLow = swing;
            }
        }

        // Determine overall flow from last 4-6 classified points
        const recent = classified.slice(-6);
        const labels = recent.map(s => s.label);

        let flow = 'SIDEWAYS';
        let quality = 'CHOPPY';

        const hasHH = labels.includes('HH');
        const hasHL = labels.includes('HL') || labels.includes('SHALLOW_HL');
        const hasLH = labels.includes('LH');
        const hasLL = labels.includes('LL');
        const hasFailedHH = labels.includes('FAILED_HH');
        const hasDeepHL = labels.includes('DEEP_HL');
        const hasEQH = labels.includes('EQH');
        const hasEQL = labels.includes('EQL');

        if (hasHH && hasHL && !hasLH && !hasLL) {
            flow = 'UPTREND';
            quality = labels.includes('SHALLOW_HL') ? 'STRONG' : 'CLEAN';
        } else if (hasLH && hasLL && !hasHH && !hasHL) {
            flow = 'DOWNTREND';
            quality = 'CLEAN';
        } else if (hasFailedHH || (hasHH && hasDeepHL)) {
            flow = 'WEAKENING_UP';
            quality = 'MESSY';
        } else if (hasLH && hasEQL) {
            flow = 'WEAKENING_DOWN';
            quality = 'MESSY';
        } else if ((hasEQH || hasEQL) && !hasHH && !hasLL) {
            flow = 'SIDEWAYS';
            quality = 'RANGE';
        } else if (hasHH && hasLL) {
            flow = 'TRANSITION';
            quality = 'VOLATILE';
        } else if (hasHL && hasLH) {
            flow = 'TRANSITION';
            quality = 'CHOPPY';
        } else {
            // Fallback: count net direction
            const upCount = labels.filter(l => ['HH', 'HL', 'SHALLOW_HL'].includes(l)).length;
            const downCount = labels.filter(l => ['LH', 'LL'].includes(l)).length;
            if (upCount > downCount + 1) flow = 'UPTREND';
            else if (downCount > upCount + 1) flow = 'DOWNTREND';
        }

        // Build human description
        const lastClose = candles[candles.length - 1].close;
        const flowLabels = classified.slice(-4).map(s => s.label).join(' → ');
        const description = `${flow} (${quality}): ${flowLabels} | Price: ${lastClose}`;

        return { flow, swings: classified, quality, variants, description };
    },

    // ══════════════════════════════════════════════════════
    //  2. CANDLE CHARACTER — Context-Aware Classification
    // ══════════════════════════════════════════════════════

    /**
     * Classify a candle's CHARACTER (not pattern name).
     * Context-dependent: same candle means different things at different locations.
     * 
     * @param {Object} candle - Single OHLCV candle
     * @param {Object} context - { avgRange, trend, atKeyLevel }
     * @returns {Object} { character, strength, detail }
     */
    classifyCandle: (candle, context = {}) => {
        const body = Math.abs(candle.close - candle.open);
        const range = (candle.high - candle.low) || 0.0001;
        const upperWick = candle.high - Math.max(candle.open, candle.close);
        const lowerWick = Math.min(candle.open, candle.close) - candle.low;
        const bodyRatio = body / range;
        const isBullish = candle.close > candle.open;
        const avgRange = context.avgRange || range;
        const rangeVsAvg = range / avgRange;

        // MOMENTUM: Big body, small wicks, above average range
        if (bodyRatio > 0.7 && rangeVsAvg > 0.8) {
            return {
                character: 'MOMENTUM',
                direction: isBullish ? 'BULL' : 'BEAR',
                strength: Math.min(100, Math.round(bodyRatio * rangeVsAvg * 70)),
                detail: `${isBullish ? 'Bullish' : 'Bearish'} momentum — ${Math.round(bodyRatio * 100)}% body, ${rangeVsAvg.toFixed(1)}x avg range`
            };
        }

        // EXHAUSTION: Large range but big wick on the trend side (after a move)
        const trendWick = isBullish ? upperWick : lowerWick;
        const counterWick = isBullish ? lowerWick : upperWick;
        if (trendWick > body * 1.5 && rangeVsAvg > 1.0 && bodyRatio < 0.4) {
            return {
                character: 'EXHAUSTION',
                direction: isBullish ? 'BEAR_WARN' : 'BULL_WARN',
                strength: Math.min(100, Math.round((trendWick / range) * 80)),
                detail: `${isBullish ? 'Bullish' : 'Bearish'} exhaustion — long ${isBullish ? 'upper' : 'lower'} wick after push`
            };
        }

        // REJECTION: Long wick opposite to trend, especially at key level
        if (counterWick > body * 2 && bodyRatio < 0.35) {
            const atLevel = context.atKeyLevel || false;
            return {
                character: 'REJECTION',
                direction: isBullish ? 'BULL' : 'BEAR',
                strength: atLevel ? 90 : 65,
                detail: `${isBullish ? 'Bullish' : 'Bearish'} rejection${atLevel ? ' at KEY LEVEL' : ''} — strong wick denial`
            };
        }

        // INDECISION: Small body, balanced wicks, below average range
        if (bodyRatio < 0.25 && rangeVsAvg < 1.2) {
            return {
                character: 'INDECISION',
                direction: 'NEUTRAL',
                strength: 20,
                detail: `Indecision — tiny body (${Math.round(bodyRatio * 100)}%), no clear direction`
            };
        }

        // ABSORPTION: Opposite direction close with high volume context
        if (bodyRatio > 0.5 && rangeVsAvg > 1.3) {
            return {
                character: 'ABSORPTION',
                direction: isBullish ? 'BULL' : 'BEAR',
                strength: Math.min(85, Math.round(rangeVsAvg * 50)),
                detail: `${isBullish ? 'Bullish' : 'Bearish'} absorption — high range, decisive close`
            };
        }

        // DEFAULT: Normal candle
        return {
            character: 'NORMAL',
            direction: isBullish ? 'BULL' : 'BEAR',
            strength: 40,
            detail: `Standard ${isBullish ? 'bullish' : 'bearish'} candle`
        };
    },

    // ══════════════════════════════════════════════════════
    //  3. TREND SUSTAINABILITY — Is the trend dying?
    // ══════════════════════════════════════════════════════

    /**
     * Score trend sustainability from 0-100.
     * Analyzes: body size progression, wick growth, range contraction,
     * structure cleanliness, and momentum consistency.
     * 
     * @param {Array} candles - Recent candles (10-30 recommended)
     * @param {string} tf - Timeframe label for context
     * @returns {Object} { score, verdict, factors }
     */
    scoreTrendSustainability: (candles, tf = 'H4') => {
        if (!candles || candles.length < 10) {
            return { score: 50, verdict: 'UNKNOWN', factors: [], tf };
        }

        const recent = candles.slice(-15);
        let score = 50; // Start neutral
        const factors = [];

        // Factor 1: Body Size Progression (are bodies growing or shrinking?)
        const firstHalf = recent.slice(0, Math.floor(recent.length / 2));
        const secondHalf = recent.slice(Math.floor(recent.length / 2));

        const avgBodyFirst = firstHalf.reduce((s, c) => s + Math.abs(c.close - c.open), 0) / firstHalf.length;
        const avgBodySecond = secondHalf.reduce((s, c) => s + Math.abs(c.close - c.open), 0) / secondHalf.length;

        if (avgBodySecond > avgBodyFirst * 1.2) {
            score += 15;
            factors.push({ name: 'Body Growth', impact: '+15', detail: 'Bodies expanding → strong momentum' });
        } else if (avgBodySecond < avgBodyFirst * 0.6) {
            score -= 20;
            factors.push({ name: 'Body Shrink', impact: '-20', detail: 'Bodies shrinking → momentum dying' });
        } else {
            factors.push({ name: 'Body Size', impact: '0', detail: 'Stable body sizes' });
        }

        // Factor 2: Wick Ratio Progression (increasing wicks = losing control)
        const wickRatios = recent.map(c => {
            const body = Math.abs(c.close - c.open) || 0.0001;
            const totalWick = (c.high - Math.max(c.open, c.close)) + (Math.min(c.open, c.close) - c.low);
            return totalWick / body;
        });

        const avgWickFirst = wickRatios.slice(0, Math.floor(wickRatios.length / 2))
            .reduce((s, w) => s + w, 0) / Math.floor(wickRatios.length / 2);
        const avgWickSecond = wickRatios.slice(Math.floor(wickRatios.length / 2))
            .reduce((s, w) => s + w, 0) / (wickRatios.length - Math.floor(wickRatios.length / 2));

        if (avgWickSecond > avgWickFirst * 1.5) {
            score -= 15;
            factors.push({ name: 'Wick Growth', impact: '-15', detail: 'Wicks growing → increasing rejection' });
        } else if (avgWickSecond < avgWickFirst * 0.5) {
            score += 10;
            factors.push({ name: 'Clean Candles', impact: '+10', detail: 'Wicks shrinking → clean movement' });
        }

        // Factor 3: Directional Consistency (how many candles match the trend?)
        const bullCount = recent.filter(c => c.close > c.open).length;
        const bearCount = recent.length - bullCount;
        const dominance = Math.max(bullCount, bearCount) / recent.length;

        if (dominance > 0.7) {
            score += 15;
            factors.push({ name: 'Consistency', impact: '+15', detail: `${Math.round(dominance * 100)}% candles in same direction` });
        } else if (dominance < 0.55) {
            score -= 10;
            factors.push({ name: 'Mixed Signals', impact: '-10', detail: 'Nearly equal bull/bear candles → choppy' });
        }

        // Factor 4: Range Trend (expanding = volatile, contracting = exhaustion)
        const ranges = recent.map(c => c.high - c.low);
        const avgRangeFirst = ranges.slice(0, 7).reduce((s, r) => s + r, 0) / 7;
        const avgRangeSecond = ranges.slice(-7).reduce((s, r) => s + r, 0) / 7;

        if (avgRangeSecond < avgRangeFirst * 0.5) {
            score -= 10;
            factors.push({ name: 'Range Contraction', impact: '-10', detail: 'Range narrowing → energy building or dying' });
        } else if (avgRangeSecond > avgRangeFirst * 2) {
            factors.push({ name: 'Range Expansion', impact: '0', detail: 'Significant range expansion → volatility spike' });
        }

        // Factor 5: Structure Flow integration
        const flow = CandleIQ.analyzeStructureFlow(candles);
        if (flow.quality === 'STRONG' || flow.quality === 'CLEAN') {
            score += 10;
            factors.push({ name: 'Clean Structure', impact: '+10', detail: `${flow.flow} with ${flow.quality} structure` });
        } else if (flow.quality === 'CHOPPY' || flow.quality === 'MESSY') {
            score -= 15;
            factors.push({ name: 'Messy Structure', impact: '-15', detail: `${flow.flow} — choppy, unreliable` });
        }

        // Clamp 0-100
        score = Math.max(0, Math.min(100, Math.round(score)));

        let verdict = 'NEUTRAL';
        if (score >= 75) verdict = 'STRONG';
        else if (score >= 55) verdict = 'HEALTHY';
        else if (score >= 35) verdict = 'WEAKENING';
        else verdict = 'DYING';

        return { score, verdict, factors, tf, flow: flow.flow };
    },

    // ══════════════════════════════════════════════════════
    //  4. CANDLE TIMING — When do HTF candles open?
    // ══════════════════════════════════════════════════════

    /**
     * Calculate when the next H1, H4, D1 candles will open.
     * Also estimates current candle completion % and predicts close direction.
     * 
     * @param {Object} options - { currentTime (optional, defaults to now) }
     * @returns {Object} { h1, h4, d1 } with nextOpen, progress, prediction
     */
    getCandleTiming: (options = {}) => {
        const now = options.currentTime ? new Date(options.currentTime) : new Date();
        const utcH = now.getUTCHours();
        const utcM = now.getUTCMinutes();
        const totalMinutes = utcH * 60 + utcM;

        // H1: Opens every hour
        const h1MinutesLeft = 60 - utcM;
        const h1Progress = Math.round((utcM / 60) * 100);

        // H4: Opens at 0:00, 4:00, 8:00, 12:00, 16:00, 20:00 UTC
        const h4Slot = Math.floor(utcH / 4);
        const h4SlotStart = h4Slot * 4 * 60;
        const h4MinutesElapsed = totalMinutes - h4SlotStart;
        const h4MinutesLeft = (4 * 60) - h4MinutesElapsed;
        const h4Progress = Math.round((h4MinutesElapsed / (4 * 60)) * 100);

        // D1: Opens at 00:00 UTC
        const d1MinutesElapsed = totalMinutes;
        const d1MinutesLeft = (24 * 60) - d1MinutesElapsed;
        const d1Progress = Math.round((d1MinutesElapsed / (24 * 60)) * 100);

        const formatTime = (minutes) => {
            const h = Math.floor(minutes / 60);
            const m = minutes % 60;
            if (h > 0) return `${h}h${m > 0 ? ` ${m}m` : ''}`;
            return `${m}m`;
        };

        return {
            h1: {
                nextOpen: formatTime(h1MinutesLeft),
                progress: h1Progress,
                minutesLeft: h1MinutesLeft
            },
            h4: {
                nextOpen: formatTime(h4MinutesLeft),
                progress: h4Progress,
                minutesLeft: h4MinutesLeft,
                currentSlot: `${h4Slot * 4}:00-${(h4Slot + 1) * 4}:00 UTC`
            },
            d1: {
                nextOpen: formatTime(d1MinutesLeft),
                progress: d1Progress,
                minutesLeft: d1MinutesLeft
            }
        };
    },

    // ══════════════════════════════════════════════════════
    //  5. MOMENTUM DECAY — Early Reversal Warning
    // ══════════════════════════════════════════════════════

    /**
     * Detect if a trend is dying before it reverses.
     * Tracks: body sizes, wick growth, push distance, and candle spacing.
     * 
     * @param {Array} candles - Recent candles (10-20)
     * @returns {Object} { decaying, severity, signals }
     */
    detectMomentumDecay: (candles) => {
        if (!candles || candles.length < 8) {
            return { decaying: false, severity: 0, signals: [] };
        }

        const recent = candles.slice(-10);
        const signals = [];
        let severitySum = 0;

        // Determine dominant direction
        const closes = recent.map(c => c.close);
        const netDirection = closes[closes.length - 1] > closes[0] ? 'UP' : 'DOWN';

        // Signal 1: Shrinking Bodies (each push weaker)
        const bodies = recent.map(c => Math.abs(c.close - c.open));
        const trendBodies = recent.filter(c =>
            (netDirection === 'UP' && c.close > c.open) ||
            (netDirection === 'DOWN' && c.close < c.open)
        ).map(c => Math.abs(c.close - c.open));

        if (trendBodies.length >= 3) {
            const firstBody = trendBodies.slice(0, Math.ceil(trendBodies.length / 2));
            const lastBody = trendBodies.slice(Math.ceil(trendBodies.length / 2));
            const avgFirst = firstBody.reduce((a, b) => a + b, 0) / firstBody.length;
            const avgLast = lastBody.reduce((a, b) => a + b, 0) / lastBody.length;

            if (avgLast < avgFirst * 0.5) {
                signals.push({ type: 'SHRINKING_BODIES', severity: 80, detail: 'Trend candle bodies shrinking by >50%' });
                severitySum += 80;
            } else if (avgLast < avgFirst * 0.7) {
                signals.push({ type: 'WEAKENING_BODIES', severity: 50, detail: 'Trend candle bodies weakening' });
                severitySum += 50;
            }
        }

        // Signal 2: Growing Rejection Wicks
        const trendWicks = recent.map(c => {
            if (netDirection === 'UP') return c.high - Math.max(c.open, c.close);
            return Math.min(c.open, c.close) - c.low;
        });

        const firstWicks = trendWicks.slice(0, 5);
        const lastWicks = trendWicks.slice(-5);
        const avgWickFirst = firstWicks.reduce((a, b) => a + b, 0) / firstWicks.length;
        const avgWickLast = lastWicks.reduce((a, b) => a + b, 0) / lastWicks.length;

        if (avgWickLast > avgWickFirst * 2 && avgWickFirst > 0) {
            signals.push({ type: 'GROWING_REJECTION', severity: 70, detail: 'Rejection wicks doubling → sellers/buyers fighting back' });
            severitySum += 70;
        }

        // Signal 3: Diminishing Push Distance
        // Each new swing extreme makes less distance than the last
        const extremes = netDirection === 'UP'
            ? recent.map(c => c.high)
            : recent.map(c => c.low);

        const pushDistances = [];
        let lastExtreme = extremes[0];
        for (let i = 1; i < extremes.length; i++) {
            const push = netDirection === 'UP'
                ? extremes[i] - lastExtreme
                : lastExtreme - extremes[i];
            if (push > 0) {
                pushDistances.push(push);
                lastExtreme = extremes[i];
            }
        }

        if (pushDistances.length >= 3) {
            const isDecreasing = pushDistances.slice(-3).every((d, i, arr) =>
                i === 0 || d <= arr[i - 1] * 1.1
            ) && pushDistances[pushDistances.length - 1] < pushDistances[0] * 0.5;

            if (isDecreasing) {
                signals.push({ type: 'DIMINISHING_PUSH', severity: 75, detail: 'Each push covering less distance → exhaustion' });
                severitySum += 75;
            }
        }

        // Signal 4: Counter-Trend Candles Increasing
        const counterCandles = recent.filter(c =>
            (netDirection === 'UP' && c.close < c.open) ||
            (netDirection === 'DOWN' && c.close > c.open)
        );
        const counterRatio = counterCandles.length / recent.length;

        if (counterRatio > 0.5) {
            signals.push({ type: 'COUNTER_DOMINANCE', severity: 60, detail: `${Math.round(counterRatio * 100)}% counter-trend candles` });
            severitySum += 60;
        }

        const avgSeverity = signals.length > 0 ? Math.round(severitySum / signals.length) : 0;
        const decaying = avgSeverity >= 50;

        return {
            decaying,
            severity: avgSeverity,
            signals,
            direction: netDirection,
            verdict: avgSeverity >= 70 ? 'CRITICAL' : (avgSeverity >= 50 ? 'WARNING' : 'HEALTHY')
        };
    },

    // ══════════════════════════════════════════════════════
    //  6. CANDLE FORCE VALIDATION — M15/H1/H4 Anatomy Check
    // ══════════════════════════════════════════════════════

    /**
     * Validate candle "lực" (force/power) across M15/H1/H4.
     * Dissects each candle into: đầu nến (head), thân nến (body),
     * đáy nến (bottom), râu nến (wicks), màu nến (color).
     * Checks if they confirm the trade plan bias.
     * 
     * @param {Object} mtfData - { '15m': [...], '1H': [...], '4H': [...] }
     * @param {string} planBias - 'BULLISH' or 'BEARISH' (from trade plan)
     * @returns {Object} { m15, h1, h4, overall }
     */
    validateCandleForce: (mtfData, planBias = 'BULLISH') => {
        const isBullPlan = planBias.toUpperCase().includes('BULL');

        // Analyze a single candle's force for a given TF
        const analyzeForce = (candles, tf) => {
            if (!candles || candles.length < 5) {
                return { tf, status: 'NO_DATA', score: 0, anatomy: null, checks: [] };
            }

            const recent = candles.slice(-5);
            const last = recent[recent.length - 1];
            const prev = recent[recent.length - 2];

            // === ANATOMY BREAKDOWN ===
            const body = Math.abs(last.close - last.open);
            const range = (last.high - last.low) || 0.0001;
            const isBullish = last.close > last.open;
            const open = last.open;
            const close = last.close;
            const head = Math.max(open, close);   // đầu nến (top of body)
            const bottom = Math.min(open, close); // đáy nến (bottom of body)
            const upperWick = last.high - head;   // râu trên
            const lowerWick = bottom - last.low;  // râu dưới
            const bodyRatio = body / range;
            const upperWickRatio = upperWick / range;
            const lowerWickRatio = lowerWick / range;
            const color = isBullish ? '🟢 XANH' : '🔴 ĐỎ';

            // Average body of last 10 candles for comparison
            const avgBody = candles.slice(-10).reduce((s, c) => s + Math.abs(c.close - c.open), 0) / Math.min(10, candles.length);
            const bodyVsAvg = body / (avgBody || 0.0001);

            const anatomy = {
                head: head.toFixed?.(2) || head,
                bottom: bottom.toFixed?.(2) || bottom,
                body: body.toFixed?.(2) || body,
                bodyPct: Math.round(bodyRatio * 100),
                upperWick: upperWick.toFixed?.(2) || upperWick,
                upperWickPct: Math.round(upperWickRatio * 100),
                lowerWick: lowerWick.toFixed?.(2) || lowerWick,
                lowerWickPct: Math.round(lowerWickRatio * 100),
                color,
                isBullish,
                bodyVsAvg: bodyVsAvg.toFixed(1)
            };

            // === FORCE CHECKS ===
            const checks = [];
            let score = 50; // Neutral start

            // Check 1: Màu nến (Color) — Does it match plan?
            if (isBullish === isBullPlan) {
                score += 15;
                checks.push({ check: 'Màu nến', result: 'PASS', detail: `${color} — đúng hướng kế hoạch ${planBias}` });
            } else {
                score -= 15;
                checks.push({ check: 'Màu nến', result: 'FAIL', detail: `${color} — NGƯỢC hướng kế hoạch ${planBias}` });
            }

            // Check 2: Thân nến (Body) — Is it strong enough?
            if (bodyRatio > 0.6 && bodyVsAvg > 0.8) {
                score += 15;
                checks.push({ check: 'Thân nến', result: 'PASS', detail: `Thân mạnh ${anatomy.bodyPct}% — lực đẩy tốt (${anatomy.bodyVsAvg}x avg)` });
            } else if (bodyRatio > 0.35) {
                score += 5;
                checks.push({ check: 'Thân nến', result: 'WARN', detail: `Thân trung bình ${anatomy.bodyPct}% — lực vừa phải` });
            } else {
                score -= 10;
                checks.push({ check: 'Thân nến', result: 'FAIL', detail: `Thân yếu ${anatomy.bodyPct}% — thiếu lực, do dự` });
            }

            // Check 3: Râu nến phía trend (Wick rejection on the plan side)
            // For bull plan: lower wick = support rejection (good), upper wick = resistance (bad)
            // For bear plan: upper wick = resistance rejection (good), lower wick = support (bad)
            const goodWickRatio = isBullPlan ? lowerWickRatio : upperWickRatio;
            const badWickRatio = isBullPlan ? upperWickRatio : lowerWickRatio;

            if (goodWickRatio > 0.3 && badWickRatio < 0.15) {
                score += 10;
                checks.push({ check: 'Râu nến', result: 'PASS', detail: `Râu ${isBullPlan ? 'dưới' : 'trên'} dài (${Math.round(goodWickRatio * 100)}%) — từ chối giá mạnh theo hướng plan` });
            } else if (badWickRatio > 0.35) {
                score -= 15;
                checks.push({ check: 'Râu nến', result: 'FAIL', detail: `Râu ${isBullPlan ? 'trên' : 'dưới'} dài (${Math.round(badWickRatio * 100)}%) — bị từ chối NGƯỢC hướng plan` });
            } else {
                checks.push({ check: 'Râu nến', result: 'NEUTRAL', detail: `Râu cân bằng — ko có tín hiệu rõ` });
            }

            // Check 4: Đầu nến (Head / Close position) — Is it closing near highs or lows?
            if (isBullPlan) {
                // Bull: close should be near high (closing strong)
                const closeToHigh = (last.high - close) / range;
                if (closeToHigh < 0.15) {
                    score += 10;
                    checks.push({ check: 'Đầu nến', result: 'PASS', detail: `Đóng sát đỉnh (${Math.round((1 - closeToHigh) * 100)}%) — buyer kiểm soát hoàn toàn` });
                } else if (closeToHigh > 0.5) {
                    score -= 10;
                    checks.push({ check: 'Đầu nến', result: 'FAIL', detail: `Đóng xa đỉnh — buyer mất kiểm soát cuối phiên` });
                } else {
                    checks.push({ check: 'Đầu nến', result: 'NEUTRAL', detail: `Đóng giữa cây nến` });
                }
            } else {
                // Bear: close should be near low (closing weak)
                const closeToLow = (close - last.low) / range;
                if (closeToLow < 0.15) {
                    score += 10;
                    checks.push({ check: 'Đầu nến', result: 'PASS', detail: `Đóng sát đáy (${Math.round((1 - closeToLow) * 100)}%) — seller kiểm soát hoàn toàn` });
                } else if (closeToLow > 0.5) {
                    score -= 10;
                    checks.push({ check: 'Đầu nến', result: 'FAIL', detail: `Đóng xa đáy — seller mất kiểm soát cuối phiên` });
                } else {
                    checks.push({ check: 'Đầu nến', result: 'NEUTRAL', detail: `Đóng giữa cây nến` });
                }
            }

            // Check 5: So sánh với nến trước (vs previous candle)
            const prevBody = Math.abs(prev.close - prev.open);
            const prevBullish = prev.close > prev.open;

            if (isBullish === isBullPlan && body > prevBody * 1.2) {
                score += 10;
                checks.push({ check: 'So nến trước', result: 'PASS', detail: `Nến hiện tại MẠNH HƠN nến trước (body +${Math.round(((body / prevBody) - 1) * 100)}%) — lực tăng dần` });
            } else if (prevBullish !== isBullPlan && isBullish === isBullPlan) {
                score += 5;
                checks.push({ check: 'So nến trước', result: 'PASS', detail: `Đảo chiều từ nến ngược → nến đúng hướng plan` });
            } else if (isBullish !== isBullPlan && body > prevBody) {
                score -= 10;
                checks.push({ check: 'So nến trước', result: 'FAIL', detail: `Nến ngược hướng MẠNH HƠN nến trước — lực phản kháng` });
            }

            // Check 6: Chuỗi nến gần nhất (Recent streak)
            const last3 = recent.slice(-3);
            const streakMatch = last3.filter(c => (c.close > c.open) === isBullPlan).length;
            if (streakMatch === 3) {
                score += 10;
                checks.push({ check: 'Chuỗi 3 nến', result: 'PASS', detail: `3/3 nến gần nhất đúng hướng — momentum mạnh` });
            } else if (streakMatch <= 1) {
                score -= 5;
                checks.push({ check: 'Chuỗi 3 nến', result: 'WARN', detail: `Chỉ ${streakMatch}/3 nến gần nhất đúng hướng — thiếu nhất quán` });
            }

            // Clamp score
            score = Math.max(0, Math.min(100, Math.round(score)));

            let status = 'NEUTRAL';
            if (score >= 75) status = 'STRONG_CONFIRM';
            else if (score >= 55) status = 'CONFIRM';
            else if (score >= 40) status = 'WEAK';
            else status = 'REJECT';

            return { tf, status, score, anatomy, checks };
        };

        // === Run on all timeframes ===
        const m15 = analyzeForce(mtfData['15m'], 'M15');
        const h1 = analyzeForce(mtfData['1H'], 'H1');
        const h4 = analyzeForce(mtfData['4H'], 'H4');

        // Overall verdict
        const validTFs = [m15, h1, h4].filter(t => t.anatomy);
        const avgScore = validTFs.length > 0
            ? Math.round(validTFs.reduce((s, t) => s + t.score, 0) / validTFs.length)
            : 0;

        const allConfirm = validTFs.every(t => t.score >= 55);
        const anyReject = validTFs.some(t => t.status === 'REJECT');

        let overallStatus = 'MIXED';
        if (allConfirm && avgScore >= 70) overallStatus = 'ALL_CONFIRM';
        else if (allConfirm) overallStatus = 'ALIGNED';
        else if (anyReject) overallStatus = 'CONFLICT';

        // Build detail strings per TF
        const tfSummaries = validTFs.map(t => {
            const passChecks = t.checks.filter(c => c.result === 'PASS').length;
            const failChecks = t.checks.filter(c => c.result === 'FAIL').length;
            return `${t.tf}: ${t.anatomy.color} body ${t.anatomy.bodyPct}% | Râu ↑${t.anatomy.upperWickPct}% ↓${t.anatomy.lowerWickPct}% | ${t.score}/100 (${passChecks}✓ ${failChecks}✗)`;
        });

        return {
            planBias,
            m15,
            h1,
            h4,
            overall: {
                status: overallStatus,
                score: avgScore,
                aligned: allConfirm,
                summary: tfSummaries.join(' | ')
            }
        };
    },

    // ══════════════════════════════════════════════════════
    //  MASTER: Full Multi-TF Candle Analysis
    // ══════════════════════════════════════════════════════

    /**
     * Run complete CandleIQ analysis on multiple timeframes.
     * 
     * @param {Object} mtfData - { '4H': [...], '1H': [...], '15m': [...] }
     * @param {string} planBias - 'BULLISH' or 'BEARISH' for force validation
     * @returns {Object} Complete CandleIQ report
     */
    analyze: (mtfData, planBias) => {
        const result = {
            h4: null,
            h1: null,
            timing: CandleIQ.getCandleTiming(),
            candleForce: null,
            summary: ''
        };

        // H4 Analysis
        if (mtfData['4H'] && mtfData['4H'].length >= 15) {
            const h4Candles = mtfData['4H'];
            const avgRange = h4Candles.slice(-20).reduce((s, c) => s + (c.high - c.low), 0) / Math.min(20, h4Candles.length);
            const lastCandle = h4Candles[h4Candles.length - 1];

            result.h4 = {
                structureFlow: CandleIQ.analyzeStructureFlow(h4Candles, 5),
                lastCandle: CandleIQ.classifyCandle(lastCandle, { avgRange }),
                sustainability: CandleIQ.scoreTrendSustainability(h4Candles, 'H4'),
                momentumDecay: CandleIQ.detectMomentumDecay(h4Candles)
            };
        }

        // H1 Analysis
        if (mtfData['1H'] && mtfData['1H'].length >= 15) {
            const h1Candles = mtfData['1H'];
            const avgRange = h1Candles.slice(-20).reduce((s, c) => s + (c.high - c.low), 0) / Math.min(20, h1Candles.length);
            const lastCandle = h1Candles[h1Candles.length - 1];

            result.h1 = {
                structureFlow: CandleIQ.analyzeStructureFlow(h1Candles, 3),
                lastCandle: CandleIQ.classifyCandle(lastCandle, { avgRange }),
                sustainability: CandleIQ.scoreTrendSustainability(h1Candles, 'H1'),
                momentumDecay: CandleIQ.detectMomentumDecay(h1Candles)
            };
        }

        // Candle Force Validation (requires planBias)
        if (planBias) {
            result.candleForce = CandleIQ.validateCandleForce(mtfData, planBias);
        }

        // Build summary
        const parts = [];
        if (result.h4) {
            parts.push(`H4: ${result.h4.structureFlow.flow} (${result.h4.sustainability.verdict} ${result.h4.sustainability.score}/100)`);
            if (result.h4.momentumDecay.decaying) parts.push(`⚠️ H4 Momentum ${result.h4.momentumDecay.verdict}`);
        }
        if (result.h1) {
            parts.push(`H1: ${result.h1.structureFlow.flow} (${result.h1.sustainability.verdict})`);
        }
        if (result.candleForce) {
            parts.push(`🕯️ Lực nến: ${result.candleForce.overall.status} (${result.candleForce.overall.score}/100)`);
        }
        parts.push(`⏰ H4: ${result.timing.h4.progress}% | H1: ${result.timing.h1.progress}%`);
        result.summary = parts.join(' | ');

        return result;
    },

    // v28.8: Momentum Divergence (RSI)
    calculateRSI: (candles, period = 14) => {
        if (!candles || candles.length <= period) return [];

        const rsiValues = new Array(candles.length).fill(50);
        let gains = 0;
        let losses = 0;

        // Initial average gains/losses
        for (let i = 1; i <= period; i++) {
            const diff = candles[i].close - candles[i - 1].close;
            if (diff > 0) gains += diff;
            else losses -= diff;
        }

        let avgGain = gains / period;
        let avgLoss = losses / period;

        // Smooth calculation (EMA style)
        for (let i = period + 1; i < candles.length; i++) {
            const diff = candles[i].close - candles[i - 1].close;
            const gain = diff > 0 ? diff : 0;
            const loss = diff < 0 ? -diff : 0;

            avgGain = (avgGain * (period - 1) + gain) / period;
            avgLoss = (avgLoss * (period - 1) + loss) / period;

            const rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
            rsiValues[i] = 100 - (100 / (1 + rs));
        }
        return rsiValues;
    },

    detectRSIDivergence: (candles, period = 14) => {
        if (!candles || candles.length < 50) return null;
        const rsi = CandleIQ.calculateRSI(candles, period);
        if (rsi.length === 0) return null;

        // Use Structure Flow to find swing points
        const flow = CandleIQ.analyzeStructureFlow(candles, 3);
        const swings = flow.swings;
        if (swings.length < 4) return null;

        // Only look at the latest 2 highs and 2 lows
        const highs = swings.filter(s => s.type === 'HIGH').slice(-2);
        const lows = swings.filter(s => s.type === 'LOW').slice(-2);

        // 1. Bearish Divergence (Top reversal)
        if (highs.length === 2) {
            const [p1, p2] = highs;
            const r1 = rsi[p1.index];
            const r2 = rsi[p2.index];

            // Regular Bearish: Price Higher High, RSI Lower High
            if (p2.price > p1.price && r2 < r1 - 3) {
                return { type: 'REGULAR_BEARISH', bias: 'BEARISH', strength: Math.min(100, Math.round((r1 - r2) * 4)), description: 'Price HH, RSI LH (Top Exhaustion)' };
            }
            // Hidden Bearish: Price Lower High, RSI Higher High
            if (p2.price < p1.price && r2 > r1 + 3) {
                return { type: 'HIDDEN_BEARISH', bias: 'BEARISH', strength: Math.min(100, Math.round((r2 - r1) * 3)), description: 'Price LH, RSI HH (Trend Continue Down)' };
            }
        }

        // 2. Bullish Divergence (Bottom reversal)
        if (lows.length === 2) {
            const [p1, p2] = lows;
            const r1 = rsi[p1.index];
            const r2 = rsi[p2.index];

            // Regular Bullish: Price Lower Low, RSI Higher Low
            if (p2.price < p1.price && r2 > r1 + 3) {
                return { type: 'REGULAR_BULLISH', bias: 'BULLISH', strength: Math.min(100, Math.round((r2 - r1) * 4)), description: 'Price LL, RSI HL (Bottom Exhaustion)' };
            }
            // Hidden Bullish: Price Higher Low, RSI Lower Low
            if (p2.price > p1.price && r2 < r1 - 3) {
                return { type: 'HIDDEN_BULLISH', bias: 'BULLISH', strength: Math.min(100, Math.round((r1 - r2) * 3)), description: 'Price HL, RSI LL (Trend Continue Up)' };
            }
        }
        return null;
    }
};

export default CandleIQ;
