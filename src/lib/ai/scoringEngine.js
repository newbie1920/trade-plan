/**
 * scoringEngine.js - Confluence Scoring & Grading System
 * THE WISE PROPHET ENGINE v26.0
 * 
 * "Don't just take the trade. Grade the trade."
 * 
 * Calculates a 0-100 Confidence Score based on:
 * 1. MTF Trend Alignment (30%)
 * 2. Pattern Memory Win Rate (20%)
 * 3. Price Action / Structure (15%)
 * 4. Liquidity / Traps (15%)
 * 5. Correlation (BTC/ETH/DXY) (10%)
 * 6. Volume / Order Flow (10%)
 */

const SCORING = {
    /**
     * Calculate the Confluence Score
     * @param {Object} context - The analyzed market context
     * @returns {Object} { score, grade, breakdown, reasoning }
     */
    evaluate: (context) => {
        let score = 0;
        const breakdown = {};
        const reasoning = [];

        // 1. MTF Alignment (Max 30)
        // ------------------------------------------
        let mtfScore = 0;
        const bias = context.mtfAlignment?.bias || 'NEUTRAL';
        const isAligned = context.mtfAlignment?.isFullyAligned;

        if (isAligned) {
            mtfScore = 30; // Perfect alignment (D1 + H4 + H1)
            reasoning.push('✅ Full MTF Alignment (D1/H4/H1)');
        } else if (bias === 'BULLISH' || bias === 'BEARISH') {
            mtfScore = 15; // Partial alignment
            reasoning.push('⚠️ Partial MTF Alignment');
        } else {
            mtfScore = 0; // Conflicting trends
            reasoning.push('❌ MTF Conflict (D1 vs H4)');
        }
        score += mtfScore;
        breakdown.mtf = mtfScore;


        // 2. Pattern Memory (Max 20)
        // ------------------------------------------
        let memScore = 0;
        const memData = context.patternMemory || null; // Passed from omnipotentAI

        if (memData && memData.total >= 3) {
            if (memData.winRate >= 70) {
                memScore = 20;
                reasoning.push(`🧠 High-Win Pattern (${memData.winRate}%)`);
            } else if (memData.winRate >= 50) {
                memScore = 10;
                reasoning.push(`🧠 Moderate Pattern (${memData.winRate}%)`);
            } else {
                memScore = 0;
                reasoning.push(`💀 Low-Win Pattern (${memData.winRate}%) - Be Careful`);
            }
        } else {
            memScore = 10; // Neutral if no history
            reasoning.push('🧠 No specific pattern history (Neutral)');
        }
        score += memScore;
        breakdown.memory = memScore;


        // 3. Price Action / Structure (Max 15)
        // ------------------------------------------
        let paScore = 0;
        const hasCHoCH = context.priceAction?.confirmation?.choch;
        const hasBOS = context.priceAction?.confirmation?.bos;
        const validPOI = context.priceAction?.summary?.poiType && context.priceAction.summary.poiType !== 'NONE';

        if (hasCHoCH) {
            paScore += 15;
            reasoning.push('⚡ CHoCH confirmed entry');
        } else if (hasBOS) {
            paScore += 10;
            reasoning.push('⚡ BOS continuation');
        } else if (validPOI) {
            paScore += 5;
            reasoning.push('📍 Valid POI interaction');
        }
        score += paScore;
        breakdown.pa = paScore;


        // 4. Liquidity / Sweeps (Max 15)
        // ------------------------------------------
        let liqScore = 0;
        const sweeps = context.sweeps || [];
        const hasSweep = sweeps.length > 0;
        const inducement = context.inducements?.length > 0;

        if (hasSweep) {
            liqScore += 15;
            reasoning.push('🧹 Liquidity Sweep detected');
        } else if (inducement) {
            liqScore += 10;
            reasoning.push('🪤 Inducement nearby');
        }
        score += liqScore;
        breakdown.liquidity = liqScore;


        // 5. Correlation (Max 10)
        // ------------------------------------------
        let corrScore = 5; // Start neutral
        const regime = context.correlation?.regime; // 'RISK_ON', 'RISK_OFF', 'NEUTRAL'
        const tradeBias = context.tradeBias; // 'BULLISH', 'BEARISH'

        // Simple logic:
        // RISK_ON (Crypto+Gold Up) -> Good for Longs
        // RISK_OFF (Crypto+Gold Down) -> Good for Shorts
        const isLong = tradeBias === 'BULLISH';
        const isShort = tradeBias === 'BEARISH';

        if (regime === 'RISK_ON') {
            if (isLong) { corrScore = 10; reasoning.push('🔗 Risk-On favors Longs'); }
            if (isShort) { corrScore = 0; reasoning.push('⚠️ Fighting Risk-On flow'); }
        } else if (regime === 'RISK_OFF') {
            if (isShort) { corrScore = 10; reasoning.push('🔗 Risk-Off favors Shorts'); }
            if (isLong) { corrScore = 0; reasoning.push('⚠️ Fighting Risk-Off flow'); }
        } else {
            reasoning.push('🔗 Correlation Neutral');
        }
        score += corrScore;
        breakdown.correlation = corrScore;


        // 6. Volume / Order Flow (Max 10)
        // ------------------------------------------
        let volScore = 5; // Default neutral
        const volBias = context.volProfile?.bias; // 'Bullish', 'Bearish', 'Neutral'

        if (volBias && tradeBias) {
            if (volBias.toUpperCase() === tradeBias.toUpperCase()) {
                volScore = 10;
                reasoning.push('📊 Volume Profile aligns');
            } else if (volBias !== 'Neutral') {
                volScore = 0;
                reasoning.push('⚠️ Volume Mismatch');
            }
        }
        score += volScore;
        breakdown.volume = volScore;


        // 7. HTF Confluence Bonus (Max +15 / Min -5)
        // ------------------------------------------
        let htfBonus = 0;
        const htf = context.htfContext;

        if (htf) {
            // Bonus: Price at H4 POI + Reversal Pattern = Very Strong
            const hasH4POI = htf.h4POIs && htf.h4POIs.length > 0;
            const hasReversal = htf.reversalPatterns && htf.reversalPatterns.length > 0;
            const atKeyLevel = htf.pricePosition && htf.pricePosition.startsWith('AT_');

            if (hasH4POI && hasReversal) {
                htfBonus += 15;
                reasoning.push('🔥 H4 POI + Reversal Candle (Max Confluence)');
            } else if (atKeyLevel && hasReversal) {
                htfBonus += 10;
                reasoning.push('🔥 At Key Level + Reversal Signal');
            } else if (hasH4POI || atKeyLevel) {
                htfBonus += 5;
                reasoning.push('📊 Near H4 Key Level');
            } else {
                htfBonus -= 5;
                reasoning.push('⚠️ No H4 Level Confluence');
            }

            // PDH/PDL Bonus
            if (htf.pricePosition === 'AT_PDH' || htf.pricePosition === 'AT_PDL') {
                htfBonus += 5;
                reasoning.push(`📍 At ${htf.pricePosition === 'AT_PDH' ? 'PDH' : 'PDL'} (Key Daily Level)`);
            }
        }
        score += htfBonus;
        breakdown.htfConfluence = htfBonus;

        // 8. CandleIQ - Trend Sustainability & Momentum (Max +10 / Min -10)
        // ------------------------------------------
        let candleIQBonus = 0;
        const ciq = context.candleIQ;

        if (ciq?.h4?.sustainability) {
            const ts = ciq.h4.sustainability;
            if (ts.verdict === 'STRONG') {
                candleIQBonus += 10;
                reasoning.push('💪 H4 Trend STRONG — clean sustainable structure');
            } else if (ts.verdict === 'DYING') {
                candleIQBonus -= 10;
                reasoning.push('💀 H4 Trend DYING — avoid new entries');
            } else if (ts.verdict === 'WEAKENING') {
                candleIQBonus -= 5;
                reasoning.push('⚠️ H4 Trend Weakening — caution');
            }
        }

        if (ciq?.h4?.momentumDecay?.decaying) {
            candleIQBonus -= 5;
            reasoning.push(`⚡ H4 Momentum Decay (${ciq.h4.momentumDecay.verdict})`);
        }

        if (ciq?.h4?.structureFlow?.quality === 'CHOPPY') {
            candleIQBonus -= 5;
            reasoning.push('🔀 H4 Structure CHOPPY — unreliable');
        }

        score += candleIQBonus;
        breakdown.candleIQ = candleIQBonus;

        // 9. Candle Force Validation (Max +15 / Min -10)
        // ------------------------------------------
        let candleForceBonus = 0;
        const cf = ciq?.candleForce;

        if (cf?.overall) {
            const cfStatus = cf.overall.status;
            const cfScore = cf.overall.score || 0;

            if (cfStatus === 'ALL_CONFIRM' && cfScore >= 70) {
                candleForceBonus = 15;
                reasoning.push(`🕯️ Candle Force ALL CONFIRM (${cfScore}/100) — nến mạnh xác nhận`);
            } else if (cfStatus === 'ALIGNED' || (cfStatus === 'ALL_CONFIRM' && cfScore < 70)) {
                candleForceBonus = 10;
                reasoning.push(`🕯️ Candle Force Aligned (${cfScore}/100)`);
            } else if (cfStatus === 'MIXED') {
                candleForceBonus = 0;
                reasoning.push(`🕯️ Candle Force Mixed (${cfScore}/100) — nến chưa rõ`);
            } else if (cfStatus === 'CONFLICT') {
                candleForceBonus = -10;
                reasoning.push(`🕯️ ❌ Candle Force CONFLICT (${cfScore}/100) — nến NGƯỢC hướng!`);
            }
        }
        score += candleForceBonus;
        breakdown.candleForce = candleForceBonus;

        // 10. Premium/Discount Zone Validation (Max +15 / Min -15)
        // ------------------------------------------
        // SMC Logic: Smart Money BUYS in Discount, SELLS in Premium
        let pdZoneBonus = 0;
        const pdZone = context.premiumDiscount?.zone;

        if (pdZone && tradeBias) {
            const isOptimal = (tradeBias === 'BULLISH' && pdZone === 'Discount') ||
                (tradeBias === 'BEARISH' && pdZone === 'Premium');
            const isBad = (tradeBias === 'BULLISH' && pdZone === 'Premium') ||
                (tradeBias === 'BEARISH' && pdZone === 'Discount');

            if (isOptimal) {
                pdZoneBonus = 15;
                reasoning.push(`💎 ${tradeBias === 'BULLISH' ? 'LONG' : 'SHORT'} trong vùng ${pdZone} — Smart Money zone`);
            } else if (isBad) {
                pdZoneBonus = -15;
                reasoning.push(`⛔ ${tradeBias === 'BULLISH' ? 'LONG' : 'SHORT'} trong vùng ${pdZone} — NGƯỢC logic SMC!`);
            } else {
                pdZoneBonus = 0;
                reasoning.push(`📊 Giá ở Equilibrium — neutral zone`);
            }
        }
        score += pdZoneBonus;
        breakdown.pdZone = pdZoneBonus;

        // Clamp score to 0-100
        score = Math.max(0, Math.min(100, score));

        // Grade Calculation
        let grade = 'C';
        if (score >= 90) grade = 'S';
        else if (score >= 75) grade = 'A';
        else if (score >= 60) grade = 'B';
        else if (score >= 40) grade = 'C';
        else grade = 'D'; // Danger

        return {
            score,
            grade,
            breakdown,
            reasoning
        };
    }
};

export default SCORING;
