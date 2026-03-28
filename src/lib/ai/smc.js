/**
 * smc.js - Smart Money Concept (SMC) Detection Logic
 * UPGRADED TO LUXALGO v2.0 STANDARD
 */

const SMC = {
    // Constants matching Pine Script
    BULLISH: 1,
    BEARISH: -1,
    BOS: 'BOS',
    CHOCH: 'CHoCH',

    /**
     * detectLegs - Identifies swing legs (swing highs/lows)
     * @param {Array} candles 
     * @param {number} size - Lookback size
     * @returns {Array} - Array of legs with type, price, index, time
     */
    detectLegs: (candles, size = 10) => {
        if (!candles || candles.length < size * 2) return [];
        const legs = [];
        let currentLeg = -1; // 0: bearish, 1: bullish

        for (let i = size; i < candles.length - size; i++) {
            const highZone = candles.slice(i - size, i).map(c => c.high);
            const lowZone = candles.slice(i - size, i).map(c => c.low);
            const maxHigh = Math.max(...highZone);
            const minLow = Math.min(...lowZone);

            if (candles[i].high > maxHigh) {
                if (currentLeg !== 0) {
                    legs.push({ type: 'high', price: candles[i].high, index: i, time: candles[i].time, crossed: false });
                    currentLeg = 0;
                }
            } else if (candles[i].low < minLow) {
                if (currentLeg !== 1) {
                    legs.push({ type: 'low', price: candles[i].low, index: i, time: candles[i].time, crossed: false });
                    currentLeg = 1;
                }
            }
        }
        return legs;
    },

    /**
     * detectStructure - Detects BOS and CHoCH based on leg breaks
     * @param {Array} candles 
     * @param {boolean} isInternal 
     * @returns {Object}
     */
    detectStructure: (candles, isInternal = false) => {
        const size = isInternal ? 5 : 10;
        if (!candles || candles.length < size * 2) return { trend: 'Neutral', structure: [], bos: [], choch: [] };

        const legs = SMC.detectLegs(candles, size);
        if (legs.length < 2) return { trend: 'Neutral', structure: [], bos: [], choch: [] };

        let trend = 0; // 1: Bullish, -1: Bearish
        const structure = [];

        for (let i = 0; i < candles.length; i++) {
            const currentCandle = candles[i];

            // Update last known pivots
            const pastHighs = legs.filter(l => l.type === 'high' && l.index < i && !l.crossed);
            const pastLows = legs.filter(l => l.type === 'low' && l.index < i && !l.crossed);

            const lastHigh = pastHighs[pastHighs.length - 1];
            const lastLow = pastLows[pastLows.length - 1];

            if (lastHigh && currentCandle.close > lastHigh.price) {
                const type = trend === -1 ? SMC.CHOCH : SMC.BOS;
                structure.push({ type, side: 'Bullish', price: lastHigh.price, time: currentCandle.time, index: i });
                lastHigh.crossed = true;
                trend = 1;
            }

            if (lastLow && currentCandle.close < lastLow.price) {
                const type = trend === 1 ? SMC.CHOCH : SMC.BOS;
                structure.push({ type, side: 'Bearish', price: lastLow.price, time: currentCandle.time, index: i });
                lastLow.crossed = true;
                trend = -1;
            }
        }

        return {
            trend: trend === 1 ? 'Bullish' : trend === -1 ? 'Bearish' : 'Neutral',
            structure,
            bos: structure.filter(s => s.type === SMC.BOS),
            choch: structure.filter(s => s.type === SMC.CHOCH),
            lastHigh: legs.filter(l => l.type === 'high').pop(),
            lastLow: legs.filter(l => l.type === 'low').pop()
        };
    },

    /**
     * detectCHoCH - Helper for backward compatibility
     */
    detectCHoCH: (candles, side) => {
        const s = SMC.detectStructure(candles, true);
        const found = s.choch.find(c => c.side.toUpperCase() === side.toUpperCase());
        return found || false;
    },

    /**
     * detectOrderBlocks - Finds OBs with volatility filtering
     */
    findPOIs: (candles, trend, isInternal = false) => {
        const pois = [];
        const lookback = isInternal ? 50 : 100;
        const data = candles.slice(-lookback);

        // Volatility filter (Simplified ATR)
        const trs = candles.slice(-200).map((c, i, arr) => {
            if (i === 0) return c.high - c.low;
            return Math.max(c.high - c.low, Math.abs(c.high - arr[i - 1].close), Math.abs(c.low - arr[i - 1].close));
        });
        const atr = trs.reduce((a, b) => a + b, 0) / trs.length;

        for (let i = 1; i < data.length - 1; i++) {
            const current = data[i];
            const next = data[i + 1];
            const isHighVol = (current.high - current.low) >= (2 * atr);

            if (current.close < current.open && next.close > current.high) {
                pois.push({
                    type: 'OB',
                    side: 'Bullish',
                    price: current.low,
                    zone: [current.low, current.high],
                    time: current.time,
                    isInternal,
                    isHighVol
                });
            }
            else if (current.close > current.open && next.close < current.low) {
                pois.push({
                    type: 'OB',
                    side: 'Bearish',
                    price: current.high,
                    zone: [current.low, current.high],
                    time: current.time,
                    isInternal,
                    isHighVol
                });
            }
        }

        const lastClose = candles[candles.length - 1].close;
        return pois.filter(p => {
            if (p.side === 'Bullish' && lastClose < p.zone[0]) return false;
            if (p.side === 'Bearish' && lastClose > p.zone[1]) return false;
            return true;
        }).reverse().slice(0, 5);
    },

    /**
     * detectFairValueGaps - Dynamic threshold FVG
     */
    findFVGs: (candles) => {
        const fvgs = [];
        const bodies = candles.slice(-100).map(c => Math.abs(c.close - c.open) / (c.open || 1));
        const avgBody = bodies.reduce((a, b) => a + b, 0) / bodies.length;
        const threshold = avgBody * 2;

        for (let i = 2; i < candles.length; i++) {
            const c1 = candles[i - 2];
            const c2 = candles[i - 1];
            const c3 = candles[i];

            const bodyPercent = Math.abs(c2.close - c2.open) / (c2.open || 1);
            if (bodyPercent < threshold) continue;

            if (c1.high < c3.low) {
                fvgs.push({ type: 'Bullish', top: c3.low, bottom: c1.high, time: c2.time });
            } else if (c1.low > c3.high) {
                fvgs.push({ type: 'Bearish', top: c1.low, bottom: c3.high, time: c2.time });
            }
        }
        return fvgs.reverse().slice(0, 5);
    },

    /**
     * Premium & Discount Zones
     */
    detectPremiumDiscount: (candles) => {
        const lookback = 100;
        const recent = candles.slice(-lookback);
        const high = Math.max(...recent.map(c => c.high));
        const low = Math.min(...recent.map(c => c.low));
        const equilibrium = (high + low) / 2;

        const lastClose = candles[candles.length - 1].close;
        let zone = 'Equilibrium';
        if (lastClose > equilibrium) zone = 'Premium'; // Above 50%
        else if (lastClose < equilibrium) zone = 'Discount'; // Below 50%

        return { high, low, equilibrium, zone };
    },

    /**
     * detectBreakerBlocks - Finds failed OBs that flip their role (SMC Breaker)
     * v28.8 implementation
     */
    detectBreakerBlocks: (candles) => {
        if (!candles || candles.length < 50) return [];
        const pois = [];
        const lookback = 150;
        const data = candles.slice(-lookback);
        const lastClose = candles[candles.length - 1].close;

        for (let i = 1; i < data.length - 1; i++) {
            const current = data[i];
            const next = data[i + 1];

            // Potential OB candidates
            if (current.close < current.open && next.close > current.high) {
                // Bullish OB Candidate
                const high = current.high;
                const low = current.low;
                // If price has since closed BELOW this OB, it's a candidate for a BEARISH BREAKER
                if (lastClose < low) {
                    pois.push({ type: 'BREAKER', side: 'Bearish', price: high, zone: [low, high], time: current.time });
                }
            } else if (current.close > current.open && next.close < current.low) {
                // Bearish OB Candidate
                const high = current.high;
                const low = current.low;
                // If price has since closed ABOVE this OB, it's a candidate for a BULLISH BREAKER
                if (lastClose > high) {
                    pois.push({ type: 'BREAKER', side: 'Bullish', price: low, zone: [low, high], time: current.time });
                }
            }
        }

        // Return most recent 3 breakers that price is currently near
        return pois.filter(b => {
            const dist = b.side === 'Bullish' ? Math.abs(lastClose - b.price) : Math.abs(lastClose - b.price);
            const pctDist = dist / lastClose;
            return pctDist < 0.05; // Within 5% of price
        }).reverse().slice(0, 3);
    },

    /**
     * MTF Levels
     */
    detectMTFLevels: (candles) => {
        const last24 = candles.slice(-24);
        const dailyHigh = Math.max(...last24.map(c => c.high));
        const dailyLow = Math.min(...last24.map(c => c.low));

        return {
            daily: { high: dailyHigh, low: dailyLow },
            pivots: SMC.findSwingPoints(candles, 20)
        };
    },

    findSwingPoints: (candles, lookback = 3) => {
        const highs = [];
        const lows = [];
        for (let i = lookback; i < candles.length - lookback; i++) {
            const current = candles[i];
            const left = candles.slice(i - lookback, i);
            const right = candles.slice(i + 1, i + lookback + 1);

            const isHigh = left.every(c => c.high <= current.high) && right.every(c => c.high < current.high);
            const isLow = left.every(c => c.low >= current.low) && right.every(c => c.low > current.low);

            if (isHigh) highs.push({ price: current.high, index: i, time: current.time });
            if (isLow) lows.push({ price: current.low, index: i, time: current.time });
        }
        return {
            highs: highs.sort((a, b) => b.index - a.index),
            lows: lows.sort((a, b) => b.index - a.index)
        };
    },

    detectEQ: (candles, tolerance = 0.0015) => {
        const swings = SMC.findSwingPoints(candles, 3);
        const groupEqual = (points) => {
            const results = [];
            const used = new Set();
            for (let i = 0; i < points.length; i++) {
                if (used.has(i)) continue;
                const cluster = [points[i]];
                for (let j = i + 1; j < points.length; j++) {
                    if (used.has(j)) continue;
                    const diff = Math.abs(points[i].price - points[j].price) / points[i].price;
                    if (diff <= tolerance) {
                        cluster.push(points[j]);
                        used.add(j);
                    }
                }
                if (cluster.length >= 2) {
                    results.push({
                        price: cluster.reduce((s, c) => s + c.price, 0) / cluster.length,
                        count: cluster.length,
                        strength: Math.min(100, cluster.length * 30)
                    });
                }
            }
            return results;
        };

        return {
            equalHighs: groupEqual(swings.highs),
            equalLows: groupEqual(swings.lows)
        };
    },

    detectVolumeProfile: (candles, bins = 24) => {
        if (!candles || candles.length < 10) return { poc: 0, hvn: [], lvn: [], vah: 0, val: 0, bias: 'Neutral' };
        const highs = candles.map(c => c.high);
        const lows = candles.map(c => c.low);
        const rangeHigh = Math.max(...highs);
        const rangeLow = Math.min(...lows);
        const binSize = (rangeHigh - rangeLow) / bins;

        const profile = Array.from({ length: bins }, (_, i) => ({
            priceLevel: rangeLow + (i + 0.5) * binSize,
            priceLow: rangeLow + i * binSize,
            priceHigh: rangeLow + (i + 1) * binSize,
            volume: 0
        }));

        candles.forEach(c => {
            const vol = c.volume || Math.abs(c.close - c.open) || 1;
            for (let b = 0; b < bins; b++) {
                if (c.low <= profile[b].priceHigh && c.high >= profile[b].priceLow) {
                    profile[b].volume += vol;
                }
            }
        });

        const maxVol = Math.max(...profile.map(p => p.volume));
        const pocBin = profile.find(p => p.volume === maxVol);
        const poc = pocBin ? pocBin.priceLevel : 0;
        const lastClose = candles[candles.length - 1].close;
        const bias = lastClose > poc ? 'Bullish' : 'Bearish';

        return { poc, bias, profile };
    },

    detectCompression: (candles) => {
        if (!candles || candles.length < 20) return false;
        const recent = candles.slice(-20);
        const ranges = recent.map(c => c.high - c.low);
        const recentAvgRange = ranges.slice(-5).reduce((s, r) => s + r, 0) / 5;
        const prevAvgRange = ranges.slice(0, 15).reduce((s, r) => s + r, 0) / 15;
        const rangeRatio = prevAvgRange > 0 ? recentAvgRange / prevAvgRange : 1;

        if (rangeRatio < 0.45) {
            return {
                type: 'NARROW_RANGE',
                severity: (1 - rangeRatio) * 100,
                description: `Price compression detected: Range contracted by ${((1 - rangeRatio) * 100).toFixed(0)}%`
            };
        }
        return false;
    },

    detectSweep: (candles, lookback = 20) => {
        if (!candles || candles.length < 30) return [];
        const sweeps = [];
        const swings = SMC.findSwingPoints(candles.slice(0, -lookback), 5);
        const recent = candles.slice(-lookback);

        recent.forEach(c => {
            swings.lows.forEach(sw => {
                if (c.low < sw.price && c.close > sw.price) {
                    sweeps.push({ type: 'BULLISH_SWEEP', price: sw.price, time: c.time });
                }
            });
            swings.highs.forEach(sw => {
                if (c.high > sw.price && c.close < sw.price) {
                    sweeps.push({ type: 'BEARISH_SWEEP', price: sw.price, time: c.time });
                }
            });
        });
        return sweeps;
    },

    detectInducement: (candles, pois, trend) => {
        if (!pois) return [];
        const inducements = [];
        const swings = SMC.findSwingPoints(candles, 2);

        pois.forEach(poi => {
            swings.lows.forEach(sw => {
                const dist = (sw.price - poi.price) / poi.price;
                if (dist > 0 && dist < 0.01) {
                    inducements.push({ price: sw.price, type: 'Bait Low', poi: poi.price });
                }
            });
        });
        return inducements;
    },

    /**
     * detectInstitutionalBias - Analyzes D1 Institutional "Footprints"
     * @param {Array} candles - D1 candles
     */
    detectInstitutionalBias: (candles) => {
        if (!candles || candles.length < 5) return { bias: 'Neutral', strength: 0, description: '' };

        const recent = candles.slice(-5);
        const trs = candles.slice(-20).map((c, i, arr) => {
            if (i === 0) return c.high - c.low;
            return Math.max(c.high - c.low, Math.abs(c.high - arr[i - 1].close), Math.abs(c.low - arr[i - 1].close));
        });
        const atr = trs.reduce((a, b) => a + b, 0) / trs.length;

        let bullishCount = 0;
        let bearishCount = 0;
        let momentumScore = 0;
        let deepCandle = null;

        recent.forEach(c => {
            const bodySize = Math.abs(c.close - c.open);
            const isBullish = c.close > c.open;
            const fullSize = c.high - c.low;

            if (isBullish) bullishCount++; else bearishCount++;

            // Deep Momentum detection (2x ATR body)
            if (bodySize > 1.8 * atr) {
                momentumScore += 2;
                deepCandle = { type: isBullish ? 'Bullish' : 'Bearish', price: c.close };
            }
        });

        const bias = bullishCount > bearishCount ? 'Bullish' : (bearishCount > bullishCount ? 'Bearish' : 'Neutral');
        const countStr = bias === 'Bullish' ? `${bullishCount}/5` : `${bearishCount}/5`;

        return {
            bias,
            strength: momentumScore + Math.abs(bullishCount - bearishCount),
            description: `${countStr} nến D1 ${bias === 'Bullish' ? 'xanh' : 'đỏ'}${deepCandle ? ` + Phát hiện nến đẩy ${deepCandle.type === 'Bullish' ? 'TĂNG' : 'GIẢM'} mạnh` : ''}`,
            deepCandle
        };
    },

    /**
     * calculateMTFAlignment - Intelligent Cross-Correlation
     */
    calculateMTFAlignment: (mtfResults) => {
        const weights = { '1D': 0.4, '4H': 0.3, '1H': 0.2, '15m': 0.1 };
        let totalScore = 0;
        const directions = [];

        for (const [tf, data] of Object.entries(mtfResults)) {
            if (!data) continue;
            const multiplier = data.trend === 'Bullish' ? 1 : (data.trend === 'Bearish' ? -1 : 0);
            totalScore += multiplier * (weights[tf] || 0.1);
            directions.push({ tf, trend: data.trend });
        }

        const bias = totalScore > 0.15 ? 'Bullish' : (totalScore < -0.15 ? 'Bearish' : 'Neutral');
        const alignCount = directions.filter(d => d.trend === (totalScore > 0 ? 'Bullish' : 'Bearish')).length;

        return {
            bias,
            score: totalScore,
            alignment: `${alignCount}/${directions.length}`,
            isFullyAligned: alignCount === directions.length,
            directions
        };
    },

    /**
     * scorePOIQuality - Score POI quality based on bias + Premium/Discount zone
     * LONG → POI in Discount zone = best (Smart Money buys low)
     * SHORT → POI in Premium zone = best (Smart Money sells high)
     * @param {Object} poi - POI object with price, zone, side
     * @param {string} tradeBias - 'BULLISH' or 'BEARISH'
     * @param {Object} premiumDiscount - { high, low, equilibrium, zone }
     * @returns {number} Quality score (0-100)
     */
    scorePOIQuality: (poi, tradeBias, premiumDiscount) => {
        if (!poi || !premiumDiscount || !premiumDiscount.equilibrium) return 50;

        let score = 50; // Start neutral
        const eq = premiumDiscount.equilibrium;
        const range = premiumDiscount.high - premiumDiscount.low;
        if (range <= 0) return 50;

        // How deep into the optimal zone? (0 = at EQ, 1 = at extreme)
        const distFromEQ = Math.abs(poi.price - eq) / (range / 2);
        const depthBonus = Math.min(30, Math.round(distFromEQ * 30));

        if (tradeBias === 'BULLISH') {
            // LONG: POI below EQ = Discount = GOOD
            if (poi.price < eq) {
                score += depthBonus; // Deeper into Discount = better
            } else {
                score -= depthBonus; // In Premium = bad for longs
            }
        } else {
            // SHORT: POI above EQ = Premium = GOOD
            if (poi.price > eq) {
                score += depthBonus; // Deeper into Premium = better
            } else {
                score -= depthBonus; // In Discount = bad for shorts
            }
        }

        // Bonus for high-vol POI (institutional footprint)
        if (poi.isHighVol) score += 10;

        return Math.max(0, Math.min(100, score));
    },

    /**
     * detectReversalPatterns - Detects reversal candle patterns
     * @param {Array} candles - D1 or H4 candles
     * @param {string} tf - Timeframe label ('D1' or 'H4')
     * @returns {Array} Array of detected reversal patterns
     */
    detectReversalPatterns: (candles, tf = 'H4') => {
        if (!candles || candles.length < 3) return [];
        const patterns = [];
        const recent = candles.slice(-5); // Check last 5 candles

        for (let i = 1; i < recent.length; i++) {
            const prev = recent[i - 1];
            const curr = recent[i];
            const prevBody = Math.abs(prev.close - prev.open);
            const currBody = Math.abs(curr.close - curr.open);
            const currRange = curr.high - curr.low;
            const prevIsBull = prev.close > prev.open;
            const currIsBull = curr.close > curr.open;

            // 1. ENGULFING
            if (!prevIsBull && currIsBull && currBody > prevBody * 1.2 && curr.close > prev.open && curr.open <= prev.close) {
                patterns.push({ type: 'BULLISH_ENGULFING', tf, price: curr.close, time: curr.time, strength: 'STRONG' });
            }
            if (prevIsBull && !currIsBull && currBody > prevBody * 1.2 && curr.close < prev.open && curr.open >= prev.close) {
                patterns.push({ type: 'BEARISH_ENGULFING', tf, price: curr.close, time: curr.time, strength: 'STRONG' });
            }

            // 2. PIN BAR (Long wick rejection)
            const upperWick = curr.high - Math.max(curr.open, curr.close);
            const lowerWick = Math.min(curr.open, curr.close) - curr.low;

            if (lowerWick > currBody * 2 && lowerWick > upperWick * 2 && currRange > 0) {
                patterns.push({ type: 'BULLISH_PINBAR', tf, price: curr.close, time: curr.time, strength: lowerWick > currBody * 3 ? 'STRONG' : 'MODERATE' });
            }
            if (upperWick > currBody * 2 && upperWick > lowerWick * 2 && currRange > 0) {
                patterns.push({ type: 'BEARISH_PINBAR', tf, price: curr.close, time: curr.time, strength: upperWick > currBody * 3 ? 'STRONG' : 'MODERATE' });
            }

            // 3. INSIDE BAR (Compression before breakout)
            if (i >= 2) {
                const prevPrev = recent[i - 2];
                const isInside = prev.high <= prevPrev.high && prev.low >= prevPrev.low;
                if (isInside) {
                    const breakout = curr.close > prevPrev.high ? 'BULLISH' : (curr.close < prevPrev.low ? 'BEARISH' : null);
                    if (breakout) {
                        patterns.push({ type: `${breakout}_INSIDE_BAR`, tf, price: curr.close, time: curr.time, strength: 'MODERATE' });
                    }
                }
            }
        }

        return patterns;
    },

    /**
     * analyzeHTF - Complete Higher-Timeframe Context Analysis
     * @param {Array} h4Candles - H4 candle data
     * @param {Array} d1Candles - D1 candle data
     * @returns {Object} Full HTF context
     */
    analyzeHTF: (h4Candles, d1Candles) => {
        const result = {
            h4Structure: null,
            h4KeyLevels: { resistance: [], support: [] },
            h4POIs: [],
            h4FVGs: [],
            pdh: null,
            pdl: null,
            pwd: { high: null, low: null },
            reversalPatterns: [],
            pricePosition: 'UNKNOWN',
            summary: ''
        };

        if (!h4Candles || h4Candles.length < 20) return result;

        // 1. H4 Structure (BOS / CHoCH)
        result.h4Structure = SMC.detectStructure(h4Candles);
        const h4Trend = result.h4Structure.trend;

        // 2. H4 Key Swing Levels (Support / Resistance)
        const h4Swings = SMC.findSwingPoints(h4Candles, 5);
        const lastClose = h4Candles[h4Candles.length - 1].close;

        // Resistance = swing highs above price
        result.h4KeyLevels.resistance = h4Swings.highs
            .filter(h => h.price > lastClose)
            .sort((a, b) => a.price - b.price)  // Nearest first
            .slice(0, 3);

        // Support = swing lows below price
        result.h4KeyLevels.support = h4Swings.lows
            .filter(l => l.price < lastClose)
            .sort((a, b) => b.price - a.price)  // Nearest first
            .slice(0, 3);

        // 3. H4 POIs (Order Blocks on H4)
        result.h4POIs = SMC.findPOIs(h4Candles, h4Trend);

        // 4. H4 FVGs
        result.h4FVGs = SMC.findFVGs(h4Candles);

        // 5. PDH / PDL (Previous Day High/Low from D1 candles)
        if (d1Candles && d1Candles.length >= 2) {
            const prevDay = d1Candles[d1Candles.length - 2]; // Yesterday
            result.pdh = prevDay.high;
            result.pdl = prevDay.low;

            // Previous Week approx (last 5 D1 candles before today)
            if (d1Candles.length >= 6) {
                const weekCandles = d1Candles.slice(-6, -1);
                result.pwd = {
                    high: Math.max(...weekCandles.map(c => c.high)),
                    low: Math.min(...weekCandles.map(c => c.low))
                };
            }
        }

        // 6. Reversal Patterns on D1 and H4
        const d1Reversals = SMC.detectReversalPatterns(d1Candles, 'D1');
        const h4Reversals = SMC.detectReversalPatterns(h4Candles, 'H4');
        result.reversalPatterns = [...d1Reversals, ...h4Reversals];

        // 7. Price Position relative to H4 structure
        const nearestRes = result.h4KeyLevels.resistance[0]?.price;
        const nearestSup = result.h4KeyLevels.support[0]?.price;

        if (nearestRes && nearestSup) {
            const distToRes = (nearestRes - lastClose) / lastClose;
            const distToSup = (lastClose - nearestSup) / lastClose;

            if (distToRes < 0.003) result.pricePosition = 'AT_RESISTANCE';
            else if (distToSup < 0.003) result.pricePosition = 'AT_SUPPORT';
            else if (distToRes < distToSup) result.pricePosition = 'APPROACHING_RESISTANCE';
            else result.pricePosition = 'APPROACHING_SUPPORT';
        }

        // PDH/PDL proximity check
        if (result.pdh && Math.abs(lastClose - result.pdh) / lastClose < 0.003) {
            result.pricePosition = 'AT_PDH';
        }
        if (result.pdl && Math.abs(lastClose - result.pdl) / lastClose < 0.003) {
            result.pricePosition = 'AT_PDL';
        }

        // 8. Summary
        const h4CHoCH = result.h4Structure.choch.length > 0 ? result.h4Structure.choch[result.h4Structure.choch.length - 1] : null;
        const latestReversal = result.reversalPatterns[result.reversalPatterns.length - 1];

        let summaryParts = [`H4 Trend: ${h4Trend}`];
        if (h4CHoCH) summaryParts.push(`H4 CHoCH ${h4CHoCH.side} @ ${h4CHoCH.price?.toFixed?.(1) || h4CHoCH.price}`);
        if (result.pdh) summaryParts.push(`PDH: ${result.pdh.toFixed?.(1) || result.pdh}`);
        if (result.pdl) summaryParts.push(`PDL: ${result.pdl.toFixed?.(1) || result.pdl}`);
        if (latestReversal) summaryParts.push(`${latestReversal.tf} ${latestReversal.type.replace('_', ' ')}`);

        result.summary = summaryParts.join(' | ');

        return result;
    },

    detectRangeBoundaries: (candles, lookback = 20) => {
        if (!candles || candles.length < lookback) return null;
        const recent = candles.slice(-lookback);
        const highs = recent.map(c => c.high);
        const lows = recent.map(c => c.low);
        const maxHigh = Math.max(...highs);
        const minLow = Math.min(...lows);
        const width = maxHigh - minLow;

        // Quality check: erratic wicks shouldn't define the range
        // We use 90th percentile to filter out extreme wicks
        const sortedHighs = [...highs].sort((a, b) => a - b);
        const sortedLows = [...lows].sort((a, b) => a - b);
        const cleanHigh = sortedHighs[Math.floor(sortedHighs.length * 0.9)];
        const cleanLow = sortedLows[Math.floor(sortedLows.length * 0.1)];

        return {
            high: cleanHigh,
            low: cleanLow,
            width: cleanHigh - cleanLow,
            center: (cleanHigh + cleanLow) / 2,
            maxHigh,
            minLow
        };
    },

    /**
     * detectCompressionPatterns - Identifies specific consolidation patterns
     * Triangles, Wedges, Channels
     */
    detectCompressionPatterns: (candles) => {
        if (!candles || candles.length < 50) return null;
        const swings = SMC.findSwingPoints(candles, 5);
        if (swings.highs.length < 3 || swings.lows.length < 3) return null;

        // Get last 3 Swing Highs and Lows
        const lastHighs = swings.highs.slice(0, 3); // Nearest first
        const lastLows = swings.lows.slice(0, 3);   // Nearest first

        // Helper: Check slope/trend of points
        const isLowerHighs = lastHighs[0].price < lastHighs[1].price && lastHighs[1].price < lastHighs[2].price;
        const isHigherHighs = lastHighs[0].price > lastHighs[1].price && lastHighs[1].price > lastHighs[2].price;
        const isFlatHighs = Math.abs(lastHighs[0].price - lastHighs[1].price) / lastHighs[0].price < 0.002;

        const isHigherLows = lastLows[0].price > lastLows[1].price && lastLows[1].price > lastLows[2].price;
        const isLowerLows = lastLows[0].price < lastLows[1].price && lastLows[1].price < lastLows[2].price;
        const isFlatLows = Math.abs(lastLows[0].price - lastLows[1].price) / lastLows[0].price < 0.002;

        // 1. SYMMETRICAL TRIANGLE: Lower Highs + Higher Lows (Coiling)
        if (isLowerHighs && isHigherLows) {
            return {
                type: 'SYMMETRICAL_TRIANGLE',
                bias: 'NEUTRAL',
                breakoutLevel: { high: lastHighs[0].price, low: lastLows[0].price },
                quality: 'HIGH'
            };
        }

        // 2. ASCENDING TRIANGLE: Flat Highs + Higher Lows (Bullish pressure)
        if (isFlatHighs && isHigherLows) {
            return {
                type: 'ASCENDING_TRIANGLE',
                bias: 'BULLISH',
                breakoutLevel: { high: lastHighs[0].price },
                quality: 'HIGH'
            };
        }

        // 3. DESCENDING TRIANGLE: Lower Highs + Flat Lows (Bearish pressure)
        if (isLowerHighs && isFlatLows) {
            return {
                type: 'DESCENDING_TRIANGLE',
                bias: 'BEARISH',
                breakoutLevel: { high: lastHighs[0].price, low: lastLows[0].price },
                quality: 'HIGH'
            };
        }

        // 4. FALLING WEDGE: Lower Highs + Lower Lows (Converging)
        // Check convergence: Distance between H/L shrinking?
        const dist1 = lastHighs[0].price - lastLows[0].price; // Newest
        const dist2 = lastHighs[1].price - lastLows[1].price;
        const dist3 = lastHighs[2].price - lastLows[2].price; // Oldest
        if (isLowerHighs && isLowerLows && dist1 < dist2 && dist2 < dist3) {
            return {
                type: 'FALLING_WEDGE',
                bias: 'BULLISH', // Reversal pattern
                breakoutLevel: { high: lastHighs[0].price, low: lastLows[0].price },
                quality: 'MEDIUM'
            };
        }

        // 5. RISING WEDGE: Higher Highs + Higher Lows (Converging)
        if (isHigherHighs && isHigherLows && dist1 < dist2 && dist2 < dist3) {
            return {
                type: 'RISING_WEDGE',
                bias: 'BEARISH', // Reversal pattern
                breakoutLevel: { high: lastHighs[0].price, low: lastLows[0].price },
                quality: 'MEDIUM'
            };
        }

        // 6. CHANNEL: Parallel Highs/Lows
        // Approx check: distances relatively stable
        const distAvg = (dist1 + dist2 + dist3) / 3;
        const distVar = Math.abs(dist1 - distAvg) / distAvg;
        if (distVar < 0.15) { // <15% variation in width
            if (isHigherHighs && isHigherLows) return { type: 'BULLISH_CHANNEL', bias: 'BULLISH', breakoutLevel: null, quality: 'MEDIUM' };
            if (isLowerHighs && isLowerLows) return { type: 'BEARISH_CHANNEL', bias: 'BEARISH', breakoutLevel: null, quality: 'MEDIUM' };
            if (isFlatHighs && isFlatLows) return { type: 'RECTANGLE_CHANNEL', bias: 'NEUTRAL', breakoutLevel: { high: lastHighs[0].price, low: lastLows[0].price }, quality: 'MEDIUM' };
        }

        return null;
    }
};

export default SMC;
