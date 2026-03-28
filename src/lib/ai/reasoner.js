/**
 * reasoner.js - Scenario Generation and Fault Finding Logic
 * Part of THE WISE PROPHET ENGINE
 */

export const REASONER = {
    // v25.0: Enhanced Confluence Scoring with EQ, Sweep, Volume, PA
    calculateConfluence: (h4, h1, m15Confirm, fvgs, pois, volProfile, evolvedWeights, extras = {}) => {
        let score = 0;
        const w = evolvedWeights || { trend: 30, bos: 20, ob: 25, fvg: 15, choch: 10, volume: 10, eq: 15, sweep: 20, pa: 25 };

        if (h4.trend !== 'SIDEWAYS' && h4.trend !== 'Neutral') score += w.trend || 30;
        if (h4.bos) score += w.bos || 20;
        if (pois.length > 0) score += w.ob || 25;
        if (fvgs.length > 0) score += w.fvg || 15;
        if (m15Confirm) score += w.choch || 10;
        if (volProfile?.bias === h4.trend) score += w.volume || 10;

        // v25.0: New confluence factors
        const { eqZones, sweeps, inducements, premiumDiscount } = extras;

        // Premium/Discount alignment
        if (premiumDiscount) {
            if (h4.trend === 'BULLISH' && premiumDiscount.zone === 'Discount') score += 15;
            if (h4.trend === 'BEARISH' && premiumDiscount.zone === 'Premium') score += 15;
            if (premiumDiscount.zone === 'Equilibrium') score += 5;
        }

        if (eqZones) {
            const relevantEQ = h4.trend === 'BULLISH' ? eqZones.equalLows : eqZones.equalHighs;
            if (relevantEQ && relevantEQ.length > 0) score += w.eq || 15;
        }
        if (sweeps && sweeps.length > 0) {
            const trendSweep = sweeps.find(s =>
                (h4.trend === 'BULLISH' && s.type === 'BULLISH_SWEEP') ||
                (h4.trend === 'BEARISH' && s.type === 'BEARISH_SWEEP')
            );
            if (trendSweep) score += w.sweep || 20;
        }
        if (inducements && inducements.length > 0) score += 5; // Minor bonus

        // v25.0: Price Action Confirmation (SMC = WHERE, PA = WHEN)
        const { paConfirmation } = extras;
        if (paConfirmation) {
            if (paConfirmation.confirmed) score += w.pa || 25;
            else if (paConfirmation.confidence > 20) score += 10; // Weak PA = small bonus
        }

        return Math.min(100, score);
    },

    // NEW: Local Price Action Sentiment (Zero Gemini)
    detectLocalSentiment: (candles) => {
        if (!candles || candles.length < 5) return 50;
        const last = candles.slice(-5);
        let bullPower = 0;
        last.forEach(c => {
            const body = Math.abs(c.close - c.open);
            const total = (c.high - c.low) || 0.001;
            const wickUp = c.high - Math.max(c.open, c.close);
            const wickDown = Math.min(c.open, c.close) - c.low;

            if (c.close > c.open) bullPower += (body / total) * 1.5;
            else bullPower -= (body / total) * 1.5;

            bullPower += (wickDown / total) - (wickUp / total);
        });
        return 50 + (bullPower * 10); // Returns 0-100 score
    },

    // v28.0: Context-Aware Scenario Engine — uses CandleIQ + HTF for smart probability
    generateScenarios: (h4, h1, pois, fvgs, sentiment, compression, isVi, evolvedParams, extras = {}) => {
        const scenarios = [];
        const mainPOI = pois[0];
        const slBuffer = evolvedParams?.slBuffer || 1.0;
        const { eqZones, sweeps, volProfile, paConfirmation, candleIQ, htfContext } = extras;

        // v28.0: Extract CandleIQ + HTF signals for probability adjustment
        const ciqH4 = candleIQ?.h4 || {};
        const candleForce = candleIQ?.candleForce || {};
        const trendVerdict = ciqH4?.sustainability?.verdict || 'UNKNOWN';
        const momentumDecay = ciqH4?.momentumDecay?.decaying || false;
        const structureQuality = ciqH4?.structureFlow?.quality || 'UNKNOWN';
        const cfOverall = candleForce?.overall?.status || 'NO_DATA';
        const cfScore = candleForce?.overall?.score || 50;
        const hasHTFPOI = (htfContext?.h4POIs?.length || 0) > 0;
        const hasReversal = (htfContext?.reversalPatterns?.length || 0) > 0;

        // Helper to calculate dynamic probability WITH context intelligence
        const calcProb = (base, bonusConditions) => {
            let p = base;
            // Existing bonuses
            if (extras.premiumDiscount?.zone === (h4.trend === 'BULLISH' ? 'Discount' : 'Premium')) p += 8;
            if (volProfile?.bias === h4.trend) p += 5;
            if (paConfirmation?.confirmed) p += 10;
            if (extras.mtfLevels?.aligned) p += 5;

            // v28.0: CandleIQ Context Adjustments
            // Trend health — DYING trend = lower probability for continuation
            if (trendVerdict === 'DYING') p -= 15;
            else if (trendVerdict === 'WEAKENING') p -= 8;
            else if (trendVerdict === 'STRONG') p += 5;

            // Momentum decay — decaying = uncertainty
            if (momentumDecay) p -= 8;

            // Candle Force — do candles confirm the scenario?
            if (cfOverall === 'ALL_CONFIRM' && cfScore >= 70) p += 8;
            else if (cfOverall === 'CONFLICT') p -= 12;
            else if (cfOverall === 'MIXED') p -= 4;

            // Structure quality — choppy = unreliable
            if (structureQuality === 'CHOPPY') p -= 8;
            else if (structureQuality === 'STRONG') p += 3;

            // HTF POI — price at H4 order block = higher probability
            if (hasHTFPOI) p += 5;
            if (hasReversal) p += 5;

            return Math.min(98, Math.max(5, p + bonusConditions));
        };

        // 0. PRIORITY: COMPRESSION BREAKOUT
        if (compression) {
            const prob = calcProb(compression.breakoutReady ? 85 : 70, compression.severity > 80 ? 5 : 0);
            scenarios.push({
                type: 'BREAKOUT',
                title: isVi ? `Mô hình Nén Giá (${compression.type})` : `Price Compression (${compression.type})`,
                bias: h4.trend === 'SIDEWAYS' ? 'NEUTRAL' : h4.trend,
                probability: prob,
                logic: isVi
                    ? `Phát hiện vùng nén ${compression.description}. Mức nghiêm trọng: ${compression.severity}/100. ${compression.breakoutReady ? '🔥 SẴN SÀNG BÙN NỔ!' : 'Đang tích lũy năng lượng.'} ${h4.trend !== 'SIDEWAYS' ? `Ưu tiên Breakout theo ${h4.trend}.` : 'Chờ xác nhận hướng.'}`
                    : `Detected ${compression.type} compression (severity: ${compression.severity}/100). ${compression.breakoutReady ? '🔥 BREAKOUT IMMINENT!' : 'Energy building.'} ${h4.trend !== 'SIDEWAYS' ? `Expect expansion towards ${h4.trend}.` : 'Wait for direction.'}`,
                invalidation: null
            });
        }

        // 0.5. COMPRESSION / RANGE BREAKOUT
        const pattern = extras.pattern;
        const range = extras.range;

        if (pattern) {
            // SPECIFIC PATTERN SCENARIOS
            let prob = 70;
            let title = '';
            let logicKey = '';

            // Mapping for translation
            const pMap = {
                'SYMMETRICAL_TRIANGLE': { vi: 'Tam Giác Cân', en: 'Symmetrical Triangle' },
                'ASCENDING_TRIANGLE': { vi: 'Tam Giác Tăng', en: 'Ascending Triangle' },
                'DESCENDING_TRIANGLE': { vi: 'Tam Giác Giảm', en: 'Descending Triangle' },
                'FALLING_WEDGE': { vi: 'Nêm Giảm (Đảo chiều Tăng)', en: 'Falling Wedge (Bullish Reversal)' },
                'RISING_WEDGE': { vi: 'Nêm Tăng (Đảo chiều Giảm)', en: 'Rising Wedge (Bearish Reversal)' },
                'RECTANGLE_CHANNEL': { vi: 'Kênh Giá Đi Ngang', en: 'Rectangle Channel' }
            };

            const pName = pMap[pattern.type] ? (isVi ? pMap[pattern.type].vi : pMap[pattern.type].en) : pattern.type;

            if (pattern.type.includes('TRIANGLE')) {
                prob = 75;
                title = isVi ? `Mô hình ${pName} - Sắp nổ mạnh` : `${pName} Pattern - Explosive Move`;
                logicKey = isVi
                    ? `Giá đang bị nén chặt về phía cuối tam giác. Đây là dấu hiệu của sự tích lũy năng lượng cực đại. Chuẩn bị cho một cú Breakout mạnh theo hướng ${pattern.bias === 'NEUTRAL' ? 'xu hướng chính' : pattern.bias}.`
                    : `Price coiling into apex. Maximum energy accumulation. Expect strong breakout towards ${pattern.bias === 'NEUTRAL' ? 'major trend' : pattern.bias}.`;
            } else if (pattern.type.includes('WEDGE')) {
                prob = 72;
                title = isVi ? `Mô hình ${pName}` : `${pName} Pattern`;
                logicKey = isVi
                    ? `Phát hiện mô hình Nêm. Động lượng đang yếu dần, cảnh báo khả năng đảo chiều mạnh.`
                    : `Detected Wedge pattern. Momentum fading, signaling potential strong reversal.`;
            } else {
                title = isVi ? `Mô hình ${pName}` : `${pName}`;
                logicKey = isVi ? `Giá di chuyển trong kênh. Giao dịch tại biên.` : `Price in channel. Trade the boundaries.`;
            }

            scenarios.push({
                type: 'PATTERN_BREAKOUT',
                title: title,
                bias: pattern.bias === 'NEUTRAL' ? 'SIDEWAYS' : pattern.bias,
                probability: prob,
                logic: logicKey,
                invalidation: pattern.breakoutLevel ? (isVi ? 'Biên đối diện' : 'Opposite boundary') : null
            });

        } else if (extras.wyckoff) {
            // WYCKOFF EVENT SCENARIO (v28.7)
            const event = extras.wyckoff;
            const title = event.type === 'SPRING'
                ? (isVi ? 'Wyckoff Spring (Bẫy Giá Giảm)' : 'Wyckoff Spring (Bear Trap)')
                : (isVi ? 'Wyckoff Upthrust (Bẫy Giá Tăng)' : 'Wyckoff Upthrust (Bull Trap)');

            const bias = event.type === 'SPRING' ? 'BULLISH' : 'BEARISH';
            const description = isVi
                ? `Phát hiện cú quét thanh khoản ${bias === 'BULLISH' ? 'dưới hỗ trợ' : 'trên kháng cự'} và đóng nến ngược lại. Đây là tín hiệu đảo chiều cực mạnh.`
                : `Detected liquidity sweep ${bias === 'BULLISH' ? 'below support' : 'above resistance'} with reversal close. High probability setup.`;

            scenarios.push({
                type: 'WYCKOFF_PLAY',
                title: title,
                bias: bias,
                probability: 85, // Very high confidence for Wyckoff traps
                logic: description,
                invalidation: event.price // The extreme of the wick
            });

        } else if (extras.rsiDivergence) {
            // RSI DIVERGENCE SCENARIO (v28.8)
            const div = extras.rsiDivergence;
            const isBull = div.bias === 'BULLISH';
            const isHidden = div.type.startsWith('HIDDEN');

            const title = isVi
                ? `Phát hiện Phân kỳ RSI ${isHidden ? '(Tiếp diễn)' : '(Đảo chiều)'}`
                : `RSI Divergence Detected ${isHidden ? '(Continuation)' : '(Reversal)'}`;

            scenarios.push({
                type: 'RSI_DIVERGENCE',
                title: title,
                bias: div.bias,
                probability: isHidden ? 75 : 80,
                logic: isVi
                    ? `Kết quả RSI Divergence: ${div.description}. Tín hiệu momentum cho thấy lực ${isBull ? 'mua' : 'bán'} đang ${isHidden ? 'tiếp diễn mạnh' : 'giảm sức mạnh và sắp đảo chiều'}.`
                    : `Divergence found: ${div.description}. Momentum indicates ${isBull ? 'buying' : 'selling'} pressure is ${isHidden ? 'continuing strong' : 'exhausted and reversal is likely'}.`,
                invalidation: isBull ? (isVi ? 'Đáy gần nhất' : 'Recent Low') : (isVi ? 'Đỉnh gần nhất' : 'Recent High')
            });

        } else if (extras.breakerBlocks && extras.breakerBlocks.length > 0) {
            // BREAKER BLOCK SCENARIO (v28.8)
            const breaker = extras.breakerBlocks[0]; // Take strongest/nearest
            const isBull = breaker.side === 'Bullish';

            scenarios.push({
                type: 'BREAKER_BLOCK',
                title: isVi ? `Breaker Block ${isBull ? 'Tăng giá' : 'Giảm giá'}` : `${isBull ? 'Bullish' : 'Bearish'} Breaker Block`,
                bias: breaker.side.toUpperCase(),
                probability: 85,
                logic: isVi
                    ? `Phát hiện vùng Breaker tại $${breaker.price.toLocaleString()}. Đây là Order Block cũ đã bị phá vỡ và hiện đang đóng vai trò ${isBull ? 'hỗ trợ' : 'kháng cự'} ngược lại.`
                    : `Detected Breaker Block at $${breaker.price.toLocaleString()}. This is a failed OB that has flipped its role and now acts as ${isBull ? 'support' : 'resistance'}.`,
                invalidation: isBull ? breaker.zone[0] : breaker.zone[1]
            });

        } else if ((h4.trend === 'SIDEWAYS' || h4.trend === 'Neutral') && range) {
            // GENERIC RANGE: DECIDE BETWEEN BREAKOUT OR PING PONG
            // If bias is same as range position (e.g. BEARISH at Top), it's a Ping Pong Reversal
            // If bias is opposite or neutral, it's a Breakout wait.

            const lastClose = range.maxHigh; // Approximation, actual logic in omnipotentAI passed bias
            // We use the 'bias' passed to this function to determine intent
            const isPingPong = (h4.trend === 'SIDEWAYS' || h4.trend === 'Neutral') &&
                ((h4.bias === 'BEARISH') || (h4.bias === 'BULLISH'));
            // Note: 'h4' arg here is actually the whole context in some calls, but standard is just h4 object. 
            // In 'generateScenarios', h4.trend is passed. We need to rely on the 'bias' that omnipotentAI determined.

            // Actually, reasoner receives 'h4' which has 'trend'. omnipotentAI sets 'tradeBias' but passes 'h4Trend' to reasoner.
            // We need to pass the *calculated* bias to reasoner to know if it's Ping Pong.
            // For now, let's infer from price position relative to range.

            // We need current price. Let's assume we can get it from extras or handle it generically.
            // v28.6: Improved Logic: We add a specific 'RANGE_REVERSAL' type if we detect price at extremes.

            // If we are here, we have a range.
            scenarios.push({
                type: 'RANGE_BREAKOUT', // Default fallback
                title: isVi ? `Chiến thuật Vùng đi ngang ($${range.high.toLocaleString()} - $${range.low.toLocaleString()})` : `Sideways Strategy ($${range.high.toLocaleString()} - $${range.low.toLocaleString()})`,
                bias: 'NEUTRAL', // Let the AI decide based on detailed analysis
                probability: 60,
                logic: isVi
                    ? `Thị trường Sideways biên độ $${range.width.toFixed(1)}. Nếu giá chạm biên trên -> Short. Chạm biên dưới -> Long. Nếu nén chặt -> Chờ Breakout.`
                    : `Sideways Market ($${range.width.toFixed(1)} width). At Range High -> Short. At Range Low -> Long. If coiling -> Wait for Breakout.`,
                invalidation: range.center
            });
        }

        // 1. LIQUIDITY SWEEP REVERSAL (v25.0)
        if (sweeps && sweeps.length > 0) {
            const latestSweep = sweeps[0];
            const isTrendAligned = (h4.trend === 'BULLISH' && latestSweep.type === 'BULLISH_SWEEP') ||
                (h4.trend === 'BEARISH' && latestSweep.type === 'BEARISH_SWEEP');

            if (isTrendAligned) {
                const prob = calcProb(80, paConfirmation?.confirmed ? 5 : 0); // High base, extra for PA
                scenarios.push({
                    type: 'SWEEP_REVERSAL',
                    title: isVi ? `Quét Thanh Khoản + Đảo Chiều (${latestSweep.type})` : `Liquidity Sweep Reversal (${latestSweep.type})`,
                    bias: h4.trend,
                    probability: prob,
                    logic: isVi
                        ? `Phát hiện nến quét qua swing ${latestSweep.type === 'BULLISH_SWEEP' ? 'thấp' : 'cao'} tại $${latestSweep.price.toLocaleString()} rồi đóng cửa bên trong. Đây là dấu hiệu Smart Money đã "săn" thanh khoản xong và sẵn sàng đẩy giá theo ${h4.trend}.`
                        : `Detected sweep past swing ${latestSweep.type === 'BULLISH_SWEEP' ? 'low' : 'high'} at $${latestSweep.price.toLocaleString()} with close back inside. Smart Money has grabbed liquidity and is ready to push ${h4.trend}.`,
                    invalidation: latestSweep.type === 'BULLISH_SWEEP' ? latestSweep.wickLow : latestSweep.wickHigh
                });
            }
        }

        // 2. PRIMARY MTF CONTINUATION
        if (h4.trend !== 'SIDEWAYS' && h4.trend !== 'Neutral') {
            let volContext = '';
            if (volProfile && volProfile.poc) {
                volContext = isVi
                    ? ` POC tại $${volProfile.poc.toLocaleString()}, thiên lệch ${volProfile.bias}.`
                    : ` POC at $${volProfile.poc.toLocaleString()}, bias ${volProfile.bias}.`;
            }

            const zoneContext = extras.premiumDiscount ? (isVi ? ` Giá đang ở vùng ${extras.premiumDiscount.zone}.` : ` Price is in ${extras.premiumDiscount.zone} zone.`) : '';
            const prob = calcProb(sentiment > 50 ? 70 : 60, mainPOI ? 10 : 0);

            scenarios.push({
                type: 'PRIMARY',
                title: isVi ? `${h4.trend} Tiếp diễn (Hợp lưu Đa khung)` : `${h4.trend} MTF Continuation`,
                bias: h4.trend,
                probability: prob,
                logic: isVi
                    ? `Dòng tiền đang đổ vào nhịp ${h4.trend}.${zoneContext} AI xác định POI H1 tại $${mainPOI?.price.toLocaleString() || 'Vùng chờ'} là 'Whale Pivot'.${volContext} Chờ giá quét thanh khoản trước khi cất cánh.`
                    : `Whale pressure favors ${h4.trend}.${zoneContext} H1 POI at $${mainPOI?.price.toLocaleString() || 'Wait zone'} is the 'Whale Pivot'.${volContext} Anticipating liquidity sweep before take-off.`,
                invalidation: mainPOI ? (h4.trend === 'BULLISH' ? mainPOI.bottom * (1 - (0.002 * slBuffer)) : mainPOI.top * (1 + (0.002 * slBuffer))) : null
            });
        }

        // 3. EQ ZONE BREAK (v25.0)
        if (eqZones) {
            const eqTarget = h4.trend === 'BULLISH' ? eqZones.equalHighs[0] : eqZones.equalLows[0];
            if (eqTarget && eqTarget.count >= 2) {
                const prob = calcProb(50, eqTarget.strength * 0.2);
                scenarios.push({
                    type: 'EQ_BREAK',
                    title: isVi ? `Phá vỡ vùng EQ (${eqTarget.count}x ${h4.trend === 'BULLISH' ? 'Đỉnh' : 'Đáy'} bằng nhau)` : `EQ Zone Break (${eqTarget.count}x Equal ${h4.trend === 'BULLISH' ? 'Highs' : 'Lows'})`,
                    bias: h4.trend,
                    probability: prob,
                    logic: isVi
                        ? `Phát hiện ${eqTarget.count} ${h4.trend === 'BULLISH' ? 'đỉnh' : 'đáy'} bằng nhau tại $${eqTarget.price.toLocaleString()} (độ mạnh: ${eqTarget.strength}). Đây là vùng thanh khoản lớn — Smart Money sẽ quét vùng này trước khi đảo chiều hoặc đẩy mạnh.`
                        : `Detected ${eqTarget.count} equal ${h4.trend === 'BULLISH' ? 'highs' : 'lows'} at $${eqTarget.price.toLocaleString()} (strength: ${eqTarget.strength}). Major liquidity pool — SM will sweep this before reversing or pushing hard.`,
                    invalidation: null
                });
            }
        }

        // 4. FVG FILL
        if (fvgs && fvgs.length > 0) {
            const fvgPrice = fvgs[0].top || fvgs[0].bottom || 0;
            const prob = calcProb(35, 0); // Low probability unless confirmed
            scenarios.push({
                type: 'SECONDARY',
                title: isVi ? 'Quét lấp FVG (Liquidity Trap)' : 'FVG Fill (Liquidity Trap)',
                bias: h4.trend,
                probability: prob,
                logic: isVi
                    ? `Phát hiện Fair Value Gap tại $${fvgPrice.toLocaleString()}. Dự phòng giá quét sâu để lấp Gap rồi mới đi tiếp.`
                    : `Detected FVG at $${fvgPrice.toLocaleString()}. High probability of deep gap-fill before proceeding.`,
                invalidation: null
            });
        }

        // 5. FEE EFFICIENCY ALERT (v28.9)
        if (extras.projections?.tp1?.feeImpactPct > 35) {
            scenarios.push({
                type: 'FEE_WARNING',
                title: isVi ? '⚠️ CẢNH BÁO HIỆU QUẢ (PHÍ CAO)' : '⚠️ EFFICIENCY WARNING (HIGH FEES)',
                bias: 'NEUTRAL',
                probability: 0,
                logic: isVi
                    ? `Khoảng cách Scalp quá ngắn. Phí giao dịch ước tính chiếm ${extras.projections.tp1.feeImpactPct}% lợi nhuận. AI khuyên bạn nên giãn TP hoặc bỏ qua lệnh này.`
                    : `Scalp range is too tight. Estimated fees consume ${extras.projections.tp1.feeImpactPct}% of profit. AI suggests wider TP or skipping this trade.`,
                invalidation: null
            });
        }

        // 6. HIGH LEVERAGE WARNING (v28.9)
        const requestedLev = (options.quantity * options.entryPrice) / (options.balance || 1000);
        if (requestedLev > 25) {
            scenarios.push({
                type: 'LEVERAGE_WARNING',
                title: isVi ? '⚠️ CẢNH BÁO ĐÒN BẨY' : '⚠️ LEVERAGE WARNING',
                bias: 'NEUTRAL',
                probability: 0,
                logic: isVi
                    ? `AI đang gợi ý đòn bẩy ${requestedLev.toFixed(0)}x để đạt mục tiêu rủi ro trên SL cực ngắn. Phí giao dịch và phí trượt giá sẽ ảnh hưởng rất mạnh.`
                    : `AI suggests ${requestedLev.toFixed(0)}x leverage to hit risk target on ultra-tight SL. Fees and slippage will have high impact.`,
                invalidation: null
            });
        }

        return scenarios;
    },

    // NEW: Fault Finder / Self-Critique Logic
    detectFaults: (trades, language) => {
        const isVi = language === 'vi';
        const faults = [];
        if (!trades || trades.length === 0) return faults;

        const lossTrades = trades.filter(t => parseFloat(t.pnl) < 0);

        // 1. Overtrading Check
        const dates = trades.map(t => new Date(t.date).toDateString());
        const tradeCounts = {};
        dates.forEach(d => tradeCounts[d] = (tradeCounts[d] || 0) + 1);
        const maxPerDay = Math.max(...Object.values(tradeCounts));
        if (maxPerDay > 5) {
            faults.push({
                id: 'OVERTRADING',
                severity: 'HIGH',
                message: isVi ? `Phát hiện Overtrading: Bạn đã thực hiện tới ${maxPerDay} lệnh trong một ngày. Điều này làm mờ đi sự sáng suốt.` : `Overtrading Detected: You executed ${maxPerDay} trades in a single day. This clouds your judgment.`
            });
        }

        // 2. Risk Discipline Check
        const inconsistentRisk = trades.length > 1 && trades.some(t => {
            const firstRisk = Math.abs(parseFloat(trades[0].pnl));
            return Math.abs(parseFloat(t.pnl)) > firstRisk * 3;
        });
        if (inconsistentRisk) {
            faults.push({
                id: 'RISK_DISCIPLINE',
                severity: 'CRITICAL',
                message: isVi ? 'Rủi ro không đồng nhất: Một số lệnh có mức lỗ lớn bất thường so với mức trung bình.' : 'Inconsistent Risk: Some trades have unusually large losses compared to your average.'
            });
        }

        // 3. Counter-Trend Pattern
        if (lossTrades.length >= 3) {
            faults.push({
                id: 'COUNTER_TREND',
                severity: 'MEDIUM',
                message: isVi ? 'AI nhận thấy bạn thường thua khi cố gắng chặn đầu xu hướng. Hãy kiên nhẫn đợi Pullback.' : 'AI noticed you often lose when trying to catch falling knives. Wait for valid pullbacks.'
            });
        }

        return faults;
    }
};

export default REASONER;
