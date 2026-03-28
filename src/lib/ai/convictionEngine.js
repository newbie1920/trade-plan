/**
 * convictionEngine.js — AI Conviction Synthesis Engine
 * THE WISE PROPHET ENGINE v28.0
 * 
 * "Bộ Não AI" — The missing intelligence layer.
 * 
 * PROBLEM: Previous system was LINEAR — each module detects independently,
 * then passes data to the next. No cross-validation, no contradiction detection,
 * no adaptive decision-making.
 * 
 * SOLUTION: This engine sits AFTER all analysis modules and BEFORE output.
 * It does what a skilled trader's brain does:
 * 
 * 1. CROSS-VALIDATE — Does the score match the candle force? Does bias match momentum?
 * 2. DETECT CONTRADICTIONS — Flag when signals conflict
 * 3. SYNTHESIZE CONVICTION — A single, honest assessment: confident or cautious?
 * 4. DECIDE ACTION — EXECUTE / WAIT / AVOID / REDUCE_SIZE
 * 
 * Input: Full marketContext (all module results)
 * Output: { conviction, action, cautions, reasoning, adjustedScore }
 */

const CONVICTION_ENGINE = {

    /**
     * Main entry: Synthesize conviction from all analysis signals
     * @param {Object} ctx - Full marketContext from omnipotentAI
     * @returns {Object} Conviction report
     */
    synthesize: (ctx) => {
        const isVi = ctx._isVi !== undefined ? ctx._isVi : true;
        const signals = CONVICTION_ENGINE.extractSignals(ctx);
        const contradictions = CONVICTION_ENGINE.detectContradictions(signals, isVi);
        const conviction = CONVICTION_ENGINE.calculateConviction(signals, contradictions);
        const action = CONVICTION_ENGINE.decideAction(conviction, contradictions, isVi);

        return {
            conviction,     // { level, score, confidence }
            action,         // { type, reason, sizeModifier }
            contradictions, // [{ pair, severity, detail }]
            signals,        // { bias, score, grade, candleForce, ... }
            reasoning: CONVICTION_ENGINE.buildReasoning(signals, contradictions, conviction, action, isVi)
        };
    },

    // ══════════════════════════════════════════════════════
    //  1. SIGNAL EXTRACTION — Normalize all module outputs
    // ══════════════════════════════════════════════════════

    extractSignals: (ctx) => {
        const scoring = ctx.scoring || {};
        const candleIQ = ctx.candleIQ || {};
        const htf = ctx.htfContext || {};
        const candleForce = candleIQ.candleForce || null;
        const h4 = candleIQ.h4 || {};
        const h1 = candleIQ.h1 || {};
        const pa = ctx.priceAction || {};
        const correlation = ctx.correlation || {};

        return {
            // Core bias & score
            tradeBias: ctx.tradeBias || 'NEUTRAL',
            score: scoring.score || 0,
            grade: scoring.grade || 'D',

            // Candle Force (M15/H1/H4)
            candleForce: {
                overall: candleForce?.overall?.status || 'NO_DATA',
                score: candleForce?.overall?.score || 0,
                aligned: candleForce?.overall?.aligned || false,
                m15: candleForce?.m15?.status || 'NO_DATA',
                h1: candleForce?.h1?.status || 'NO_DATA',
                h4: candleForce?.h4?.status || 'NO_DATA'
            },

            // CandleIQ — Structure Health
            trendSustainability: h4?.sustainability?.verdict || 'UNKNOWN',
            trendScore: h4?.sustainability?.score || 50,
            momentumDecay: h4?.momentumDecay?.decaying || false,
            momentumVerdict: h4?.momentumDecay?.verdict || 'HEALTHY',
            structureQuality: h4?.structureFlow?.quality || 'UNKNOWN',
            h1MomentumDecay: h1?.momentumDecay?.decaying || false,

            // HTF Context
            hasH4POI: (htf.h4POIs?.length || 0) > 0,
            hasReversalPattern: (htf.reversalPatterns?.length || 0) > 0,
            pricePosition: htf.pricePosition || 'UNKNOWN',
            h4Structure: htf.h4Structure || null,

            // Price Action
            paConfirmed: pa.confirmation?.confirmed || false,
            paPatterns: pa.patterns?.length || 0,

            // Correlation
            correlationRegime: correlation.regime || 'NEUTRAL',
            correlationDivergence: correlation.divergence || false,

            // MTF Alignment
            mtfAligned: ctx.mtfAlignment?.isFullyAligned || false,
            mtfBias: ctx.mtfAlignment?.bias || 'NEUTRAL',

            // v28.1: Premium/Discount Zone
            premiumDiscountZone: ctx.premiumDiscount?.zone || 'Equilibrium',
            isInOptimalZone: ctx.isInOptimalZone || false,
            isInBadZone: ctx.isInBadZone || false
        };
    },

    // ══════════════════════════════════════════════════════
    //  2. CONTRADICTION DETECTION — The Critical Brain
    // ══════════════════════════════════════════════════════

    detectContradictions: (signals, isVi = true) => {
        const contradictions = [];

        // C1: High Score + Weak Candle Force (MOST DANGEROUS)
        if (signals.score >= 60 && signals.candleForce.score < 40) {
            contradictions.push({
                id: 'SCORE_VS_CANDLE',
                pair: [isVi ? 'Điểm Hội Tụ' : 'Confluence Score', isVi ? 'Lực Nến' : 'Candle Force'],
                severity: 'CRITICAL',
                detail: isVi
                    ? `Điểm hội tụ ${signals.score}/100 (${signals.grade}) nhưng lực nến chỉ ${signals.candleForce.score}/100 (${signals.candleForce.overall}) — NẾN KHÔNG XÁC NHẬN`
                    : `Score ${signals.score}/100 (${signals.grade}) but candle force only ${signals.candleForce.score}/100 (${signals.candleForce.overall}) — CANDLES NOT CONFIRMING`
            });
        }

        // C2: Bullish Bias + Momentum Decay (TREND DYING)
        if (signals.tradeBias !== 'NEUTRAL' && signals.momentumDecay && signals.trendSustainability !== 'STRONG') {
            contradictions.push({
                id: 'BIAS_VS_MOMENTUM',
                pair: [isVi ? 'Xu Hướng Lệnh' : 'Trade Bias', isVi ? 'Động Lượng' : 'Momentum'],
                severity: 'HIGH',
                detail: isVi
                    ? `Xu hướng ${signals.tradeBias === 'BULLISH' ? 'TĂNG' : 'GIẢM'} nhưng động lượng đang ${signals.momentumVerdict === 'DYING' ? 'SUY YẾU' : signals.momentumVerdict === 'DECAYING' ? 'GIẢM DẦN' : signals.momentumVerdict} — xu hướng đang mất lực`
                    : `Bias ${signals.tradeBias} but momentum is ${signals.momentumVerdict} — trend weakening`
            });
        }

        // C3: High Score + CHOPPY Structure (UNRELIABLE MARKET)
        if (signals.score >= 50 && signals.structureQuality === 'CHOPPY') {
            contradictions.push({
                id: 'SCORE_VS_STRUCTURE',
                pair: [isVi ? 'Điểm Số' : 'Score', isVi ? 'Chất Lượng Cấu Trúc' : 'Structure Quality'],
                severity: 'HIGH',
                detail: isVi
                    ? `Điểm hội tụ ${signals.score} nhưng cấu trúc H4 LỘNG XỘN — thị trường không đáng tin`
                    : `Score ${signals.score} but H4 structure is CHOPPY — unreliable market`
            });
        }

        // C4: PA Confirmed but Candle Force REJECT
        if (signals.paConfirmed && signals.candleForce.overall === 'REJECT') {
            contradictions.push({
                id: 'PA_VS_FORCE',
                pair: [isVi ? 'Xác Nhận Nến' : 'PA Confirmation', isVi ? 'Lực Nến' : 'Candle Force'],
                severity: 'HIGH',
                detail: isVi
                    ? `Hành động giá xác nhận entry nhưng lực nến ĐỎ/yếu — nến đang nói NGƯỢC`
                    : `PA confirmed entry but candle force is WEAK/RED — candles saying OPPOSITE`
            });
        }

        // C5: MTF Aligned but H4 Trend DYING
        if (signals.mtfAligned && signals.trendSustainability === 'DYING') {
            contradictions.push({
                id: 'MTF_VS_SUSTAINABILITY',
                pair: [isVi ? 'Đồng Thuận Đa Khung' : 'MTF Alignment', isVi ? 'Sức Khỏe Xu Hướng' : 'Trend Health'],
                severity: 'MEDIUM',
                detail: isVi
                    ? `Đa khung đồng thuận nhưng xu hướng H4 đang HẤP HỐI — cuối xu hướng?`
                    : `MTF aligned but H4 trend is DYING — end of trend?`
            });
        }

        // C6: Correlation Divergence (Macro Risk)
        if (signals.correlationDivergence && signals.score >= 50) {
            contradictions.push({
                id: 'CORRELATION_SHOCK',
                pair: [isVi ? 'Điểm Số' : 'Score', isVi ? 'Tương Quan Vĩ Mô' : 'Macro Correlation'],
                severity: 'HIGH',
                detail: isVi
                    ? `Tương quan liên thị trường đang đảo chiều mạnh — rủi ro vĩ mô cao, giảm khối lượng lệnh`
                    : `Correlation shifting strongly — high macro risk, reduce position size`
            });
        }

        // C7: Multi-TF Candle Force Disagreement
        const tfStatuses = [signals.candleForce.m15, signals.candleForce.h1, signals.candleForce.h4]
            .filter(s => s !== 'NO_DATA');
        const hasReject = tfStatuses.includes('REJECT');
        const hasConfirm = tfStatuses.includes('STRONG_CONFIRM') || tfStatuses.includes('CONFIRM');
        if (hasReject && hasConfirm) {
            contradictions.push({
                id: 'MTF_CANDLE_CONFLICT',
                pair: [isVi ? 'Lực Nến Đa Khung' : 'Candle Force TFs'],
                severity: 'MEDIUM',
                detail: isVi
                    ? `Lực nến M15/H1/H4 mâu thuẫn — có khung xác nhận nhưng khung khác từ chối`
                    : `Candle force M15/H1/H4 conflicting — some TFs confirm but others reject`
            });
        }

        // C8: Trading AGAINST Premium/Discount Zone (v28.1)
        if (signals.isInBadZone) {
            const biasLabel = signals.tradeBias === 'BULLISH' ? (isVi ? 'MUA' : 'LONG') : (isVi ? 'BÁN' : 'SHORT');
            const zoneLabel = signals.premiumDiscountZone;
            contradictions.push({
                id: 'BIAS_VS_PD_ZONE',
                pair: [isVi ? 'Hướng Lệnh' : 'Trade Bias', isVi ? 'Vùng Giá' : 'Price Zone'],
                severity: 'HIGH',
                detail: isVi
                    ? `${biasLabel} trong vùng ${zoneLabel} — NGƯỢC logic Smart Money. SM ${signals.tradeBias === 'BULLISH' ? 'mua ở Discount' : 'bán ở Premium'}, không phải ${zoneLabel}.`
                    : `${biasLabel} in ${zoneLabel} zone — AGAINST Smart Money logic. SM ${signals.tradeBias === 'BULLISH' ? 'buys at Discount' : 'sells at Premium'}, not ${zoneLabel}.`
            });
        }

        return contradictions;
    },

    // ══════════════════════════════════════════════════════
    //  3. CONVICTION CALCULATION
    // ══════════════════════════════════════════════════════

    calculateConviction: (signals, contradictions) => {
        // Start from the confluence score
        let convictionScore = signals.score;

        // BOOST: Strong Candle Force Confirmation
        if (signals.candleForce.overall === 'ALL_CONFIRM' && signals.candleForce.score >= 70) {
            convictionScore += 10;
        } else if (signals.candleForce.overall === 'ALIGNED') {
            convictionScore += 5;
        }

        // BOOST: Strong trend + clean structure
        if (signals.trendSustainability === 'STRONG' && signals.structureQuality === 'STRONG') {
            convictionScore += 5;
        }

        // BOOST: HTF POI + Reversal Pattern present
        if (signals.hasH4POI && signals.hasReversalPattern) {
            convictionScore += 5;
        }

        // v28.1 BOOST: Trading in optimal Premium/Discount zone
        if (signals.isInOptimalZone) {
            convictionScore += 8;
        }

        // PENALTY: Each contradiction reduces conviction
        for (const c of contradictions) {
            switch (c.severity) {
                case 'CRITICAL': convictionScore -= 20; break;
                case 'HIGH': convictionScore -= 12; break;
                case 'MEDIUM': convictionScore -= 6; break;
                default: convictionScore -= 3;
            }
        }

        // PENALTY: Candle Force REJECT
        if (signals.candleForce.overall === 'CONFLICT') {
            convictionScore -= 15;
        }

        // PENALTY: No PA confirmation at all
        if (!signals.paConfirmed && signals.paPatterns === 0) {
            convictionScore -= 8;
        }

        // Clamp
        convictionScore = Math.max(0, Math.min(100, Math.round(convictionScore)));

        // Confidence Level
        let level = 'LOW';
        if (convictionScore >= 80) level = 'VERY_HIGH';
        else if (convictionScore >= 65) level = 'HIGH';
        else if (convictionScore >= 50) level = 'MODERATE';
        else if (convictionScore >= 35) level = 'LOW';
        else level = 'VERY_LOW';

        // Confidence = how sure we are in the analysis itself
        const dataQuality = [
            signals.candleForce.overall !== 'NO_DATA',
            signals.trendSustainability !== 'UNKNOWN',
            signals.structureQuality !== 'UNKNOWN',
            signals.paConfirmed || signals.paPatterns > 0,
            signals.correlationRegime !== 'NEUTRAL'
        ].filter(Boolean).length;

        const confidence = Math.round((dataQuality / 5) * 100);

        return {
            score: convictionScore,
            level,
            confidence,
            originalScore: signals.score,
            delta: convictionScore - signals.score
        };
    },

    // ══════════════════════════════════════════════════════
    //  4. ACTION DECISION — What should trader DO?
    // ══════════════════════════════════════════════════════

    decideAction: (conviction, contradictions, isVi = true) => {
        const hasCritical = contradictions.some(c => c.severity === 'CRITICAL');
        const highCount = contradictions.filter(c => c.severity === 'HIGH' || c.severity === 'CRITICAL').length;

        // AVOID: Critical contradiction or very low conviction
        if (hasCritical || conviction.score < 25) {
            return {
                type: isVi ? 'TỪ CHỐI' : 'AVOID',
                emoji: '🚫',
                reason: hasCritical
                    ? (isVi ? 'Mâu thuẫn NGHIÊM TRỌNG giữa các tín hiệu — KHÔNG VÀO LỆNH' : 'CRITICAL contradiction between signals — DO NOT TRADE')
                    : (isVi ? 'Độ tin cậy quá thấp — thị trường không rõ ràng' : 'Conviction too low — market unclear'),
                sizeModifier: 0
            };
        }

        // WAIT: Multiple high contradictions or low conviction
        if (highCount >= 2 || conviction.score < 40) {
            return {
                type: isVi ? 'CHỜ' : 'WAIT',
                emoji: '⏸️',
                reason: isVi
                    ? `${highCount} mâu thuẫn — chờ nến tiếp hoặc tín hiệu rõ hơn`
                    : `${highCount} contradictions — wait for next candle or clearer signal`,
                sizeModifier: 0
            };
        }

        // REDUCE_SIZE: Some contradictions or moderate conviction
        if (highCount >= 1 || conviction.score < 55) {
            return {
                type: isVi ? 'GIẢM SIZE' : 'REDUCE_SIZE',
                emoji: '⚠️',
                reason: isVi
                    ? 'Có tín hiệu cảnh báo — vào lệnh với khối lượng nhỏ hơn bình thường'
                    : 'Warning signals — enter with reduced position size',
                sizeModifier: 0.5
            };
        }

        // EXECUTE: Clean signals, strong conviction
        if (conviction.score >= 75) {
            return {
                type: isVi ? 'VÀO LỆNH' : 'EXECUTE',
                emoji: '✅',
                reason: isVi
                    ? 'Tín hiệu mạnh, nhất quán — vào lệnh đầy đủ khối lượng'
                    : 'Strong, consistent signals — enter full size',
                sizeModifier: 1.0
            };
        }

        // DEFAULT: Moderate execute
        return {
            type: isVi ? 'VÀO LỆNH' : 'EXECUTE',
            emoji: '🟡',
            reason: isVi ? 'Tín hiệu ổn — vào lệnh bình thường' : 'Signals OK — enter normal size',
            sizeModifier: 0.75
        };
    },

    // ══════════════════════════════════════════════════════
    //  5. REASONING — Human-Readable Summary
    // ══════════════════════════════════════════════════════

    buildReasoning: (signals, contradictions, conviction, action, isVi = true) => {
        const lines = [];

        // Action headline
        lines.push(`${action.emoji} **${action.type}** — ${action.reason}`);
        lines.push('');

        // Conviction summary
        const delta = conviction.delta > 0 ? `+${conviction.delta}` : `${conviction.delta}`;
        const levelMap = {
            'VERY_HIGH': isVi ? 'RẤT CAO' : 'VERY HIGH',
            'HIGH': isVi ? 'CAO' : 'HIGH',
            'MODERATE': isVi ? 'TRUNG BÌNH' : 'MODERATE',
            'LOW': isVi ? 'THẤP' : 'LOW',
            'VERY_LOW': isVi ? 'RẤT THẤP' : 'VERY LOW'
        };
        const levelText = levelMap[conviction.level] || conviction.level;
        lines.push(isVi
            ? `🧠 **Độ Tin Cậy:** ${conviction.score}/100 (${levelText}) — Điểm gốc ${conviction.originalScore} → điều chỉnh ${delta}`
            : `🧠 **Conviction:** ${conviction.score}/100 (${levelText}) — Base ${conviction.originalScore} → adjusted ${delta}`);
        lines.push(isVi
            ? `📊 **Chất Lượng Dữ Liệu:** ${conviction.confidence}% — ${conviction.confidence >= 80 ? 'Dữ liệu đầy đủ' : conviction.confidence >= 60 ? 'Dữ liệu khá tốt' : 'Thiếu dữ liệu'}`
            : `📊 **Data Quality:** ${conviction.confidence}% — ${conviction.confidence >= 80 ? 'Complete data' : conviction.confidence >= 60 ? 'Good data' : 'Missing data'}`);
        lines.push('');

        // Signal confirmations
        const confirms = [];
        if (signals.candleForce.overall === 'ALL_CONFIRM') confirms.push(isVi ? '🕯️ Lực nến Toàn Xác Nhận' : '🕯️ Candle Force ALL CONFIRM');
        if (signals.trendSustainability === 'STRONG') confirms.push(isVi ? '💪 Xu hướng Mạnh Mẽ' : '💪 Trend STRONG');
        if (signals.mtfAligned) confirms.push(isVi ? '📐 Đa Khung Đồng Thuận' : '📐 MTF Aligned');
        if (signals.paConfirmed) confirms.push(isVi ? '⚡ Hành Động Giá Xác Nhận' : '⚡ PA Confirmed');
        if (signals.hasH4POI) confirms.push(isVi ? '🎯 Tại Vùng POI H4' : '🎯 At H4 POI');
        if (signals.hasReversalPattern) confirms.push(isVi ? '🔄 Mô Hình Đảo Chiều' : '🔄 Reversal Pattern');

        if (confirms.length > 0) {
            lines.push(`**${isVi ? 'Xác nhận' : 'Confirmations'}:** ` + confirms.join(' | '));
        }

        // Contradictions
        if (contradictions.length > 0) {
            lines.push('');
            lines.push(`**⚠️ ${isVi ? 'Mâu thuẫn phát hiện' : 'Contradictions detected'}:**`);
            const sevMap = { 'CRITICAL': isVi ? 'NGHIÊM TRỌNG' : 'CRITICAL', 'HIGH': isVi ? 'CAO' : 'HIGH', 'MEDIUM': isVi ? 'TRUNG BÌNH' : 'MEDIUM' };
            for (const c of contradictions) {
                const icon = c.severity === 'CRITICAL' ? '🔴' : c.severity === 'HIGH' ? '🟠' : '🟡';
                lines.push(`${icon} [${sevMap[c.severity] || c.severity}] ${c.detail}`);
            }
        }

        // Size modifier
        if (action.sizeModifier > 0 && action.sizeModifier < 1) {
            lines.push('');
            lines.push(isVi
                ? `💰 **Khối Lượng:** Giảm xuống ${Math.round(action.sizeModifier * 100)}% khối lượng bình thường`
                : `💰 **Size:** Reduced to ${Math.round(action.sizeModifier * 100)}% of normal size`);
        }

        return lines.join('\n');
    }
};

export default CONVICTION_ENGINE;
