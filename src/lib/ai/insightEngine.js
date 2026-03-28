/**
 * insightEngine.js - Dynamic Analysis & Reporting Engine
 * THE WISE PROPHET ENGINE v26.0
 * 
 * Replaces static templates with dynamic, scored insights.
 * Prioritizes what matters most to the trader right now.
 */

const INSIGHTS_REGISTRY = [
    // 1. LIQUIDITY SWEEPS (High Priority)
    {
        id: 'liquidity_sweep',
        category: 'CRITICAL',
        sensitivity: 'HIGH',
        condition: (ctx) => ctx.sweeps && ctx.sweeps.length > 0,
        score: (ctx) => ctx.sweeps.length * 20, // +20 per sweep
        render: (ctx, lang) => {
            const isVi = lang === 'vi';
            const sweep = ctx.sweeps[0]; // Take the most recent/significant
            const type = sweep.type.includes('BULLISH') ? (isVi ? 'Quét Đáy (Bullish)' : 'Bullish Sweep') : (isVi ? 'Quét Đỉnh (Bearish)' : 'Bearish Sweep');
            return {
                title: isVi ? '💥 SĂN THANH KHOẢN (SWEEP)' : '💥 LIQUIDITY SWEEP DETECTED',
                text: isVi
                    ? `Phát hiện hành động giá **${type}** tại ${sweep.price}. Cá mập đã lấy thanh khoản → Khả năng đảo chiều cao.`
                    : `Detected **${type}** at ${sweep.price}. Liquidity has been grabbed → High reversal probability.`,
                confidenceBoost: 15
            };
        }
    },

    // 2. COMPRESSION (Warning)
    {
        id: 'compression',
        category: 'WARNING',
        sensitivity: 'MEDIUM',
        condition: (ctx) => ctx.compression && ctx.compression.isCompressed,
        score: (ctx) => ctx.compression.severity * 10,
        render: (ctx, lang) => {
            const isVi = lang === 'vi';
            return {
                title: isVi ? '⚠️ NÉN GIÁ (COMPRESSION)' : '⚠️ PRICE COMPRESSION',
                text: isVi
                    ? `Giá đang bị nén chặt (Rank: ${ctx.compression.severity}). Chuẩn bị có biến động mạnh (Breakout). Cẩn thận Fakeout.`
                    : `Price is compressing (Rank: ${ctx.compression.severity}). Expect a violent breakout relative soon. Watch for Fakeouts.`,
                confidenceBoost: 0 // Neutral validation, high volatility risk
            };
        }
    },

    // 3. MTF ALIGNMENT (Confirmation)
    {
        id: 'mtf_alignment',
        category: 'CONFIRMATION',
        sensitivity: 'MEDIUM',
        condition: (ctx) => ctx.mtfAlignment && ctx.mtfAlignment.isFullyAligned,
        score: (ctx) => 15,
        render: (ctx, lang) => {
            const isVi = lang === 'vi';
            const bias = ctx.mtfAlignment.bias;
            return {
                title: isVi ? '✅ ĐỒNG BỘ ĐA KHUNG (FULL ALIGNMENT)' : '✅ FULL MTF ALIGNMENT',
                text: isVi
                    ? `Tất cả các khung (D1/H4/H1) đều đang ủng hộ xu hướng **${bias}**. Đây là cơ hội A+.`
                    : `All timeframes (D1/H4/H1) support the **${bias}** trend. This is an A+ setup context.`,
                confidenceBoost: 10
            };
        }
    },

    // 4. CONTRARIAN WARNING (Danger)
    {
        id: 'contrarian_warning',
        category: 'DANGER',
        sensitivity: 'HIGH',
        condition: (ctx) => ctx.tradeBias && ctx.h4Trend && ctx.tradeBias !== ctx.h4Trend && ctx.h4Trend !== 'SIDEWAYS',
        score: (ctx) => 25,
        render: (ctx, lang) => {
            const isVi = lang === 'vi';
            return {
                title: isVi ? '⛔ CẢNH BÁO ĐÁNH NGƯỢC XU HƯỚNG' : '⛔ CONTRARIAN TRADE WARNING',
                text: isVi
                    ? `Bạn đang định trade **${ctx.tradeBias}** trong khi xu hướng H4 là **${ctx.h4Trend}**. Rủi ro rất cao!`
                    : `You are planning to trade **${ctx.tradeBias}** against the **${ctx.h4Trend}** H4 trend. High risk!`,
                confidenceBoost: -20
            };
        }
    },

    // 5. PA CONFIRMATION (Entry Trigger)
    {
        id: 'pa_confirmation',
        category: 'ENTRY',
        sensitivity: 'HIGH',
        condition: (ctx) => ctx.priceAction && ctx.priceAction.confirmation && ctx.priceAction.confirmation.confirmed,
        score: (ctx) => 30, // High score because it's the trigger
        render: (ctx, lang) => {
            const isVi = lang === 'vi';
            const pattern = ctx.priceAction.confirmation.pattern || 'Signal';
            return {
                title: isVi ? '🕯️ XÁC NHẬN NẾN (PA SIGNAL)' : '🕯️ PA CONFIRMATION',
                text: isVi
                    ? `Đã xuất hiện tín hiệu **${pattern}** tại vùng quan trọng. Entry được kích hoạt.`
                    : `**${pattern}** signal detected at key level. Entry is validated.`,
                confidenceBoost: 10
            };
        }
    },

    // 6. NO PA SIGNAL (Wait)
    {
        id: 'no_pa_signal',
        category: 'WAIT',
        sensitivity: 'HIGH',
        condition: (ctx) => ctx.priceAction && !ctx.priceAction.confirmation.confirmed,
        score: (ctx) => 20,
        render: (ctx, lang) => {
            const isVi = lang === 'vi';
            return {
                title: isVi ? '⏳ CHƯA CÓ TÍN HIỆU NẾN' : '⏳ NO PA SIGNAL',
                text: isVi
                    ? `Giá đã về vùng POI nhưng chưa có mô hình nến đảo chiều. **Hãy kiên nhẫn đợi thêm.**`
                    : `Price reached POI but no reversal pattern yet. **Be patient and wait.**`,
                confidenceBoost: -10
            };
        }
    },

    // 7. CORRELATION DIVERGENCE (Macro Risk)
    {
        id: 'correlation_divergence',
        category: 'MACRO',
        sensitivity: 'MEDIUM',
        condition: (ctx) => ctx.correlation && ctx.correlation.divergence,
        score: (ctx) => 18,
        render: (ctx, lang) => {
            const isVi = lang === 'vi';
            return {
                title: isVi ? '🔗 PHÂN KỲ LIÊN THỊ TRƯỜNG' : '🔗 CORRELATION DIVERGENCE',
                text: isVi
                    ? `Cảnh báo: Tương quan giữa BTC và Vàng đang bị phá vỡ. Có thể có biến động bất ngờ.`
                    : `Warning: Correlation between BTC and Gold is breaking down. Expect unexpected volatility.`,
                confidenceBoost: -5
            };
        }
    },

    // 8. PREMIUM/DISCOUNT ZONE (v28.1 - Smart Money Zone Awareness)
    {
        id: 'premium_discount_zone',
        category: 'CRITICAL',
        sensitivity: 'HIGH',
        condition: (ctx) => ctx.premiumDiscount && ctx.premiumDiscount.zone && ctx.premiumDiscount.zone !== 'Equilibrium' && ctx.tradeBias,
        score: (ctx) => {
            const isBad = (ctx.tradeBias === 'BULLISH' && ctx.premiumDiscount.zone === 'Premium') ||
                (ctx.tradeBias === 'BEARISH' && ctx.premiumDiscount.zone === 'Discount');
            return isBad ? 35 : 20;
        },
        render: (ctx, lang) => {
            const isVi = lang === 'vi';
            const zone = ctx.premiumDiscount.zone;
            const isBullish = ctx.tradeBias === 'BULLISH';
            const isBad = (isBullish && zone === 'Premium') || (!isBullish && zone === 'Discount');

            if (isBad) {
                return {
                    title: isVi ? '⛔ VÙNG GIÁ NGƯỢC LOGIC SMC' : '⛔ WRONG PRICE ZONE',
                    text: isVi
                        ? `${isBullish ? 'MUA' : 'BÁN'} trong vùng **${zone}** — Smart Money ${isBullish ? 'mua ở Discount (giá rẻ), không phải Premium (giá đắt)' : 'bán ở Premium (giá đắt), không phải Discount (giá rẻ)'}. Cân nhắc giảm size hoặc chờ giá về vùng tối ưu.`
                        : `${isBullish ? 'LONG' : 'SHORT'} in **${zone}** zone — Smart Money ${isBullish ? 'buys at Discount, not Premium' : 'sells at Premium, not Discount'}. Consider reducing size or waiting for optimal zone.`,
                    confidenceBoost: -15
                };
            }

            return {
                title: isVi ? '💎 ĐÚNG VÙNG GIÁ SMART MONEY' : '💎 SMART MONEY ZONE',
                text: isVi
                    ? `${isBullish ? 'MUA' : 'BÁN'} trong vùng **${zone}** — đúng logic Smart Money. Đây là vùng giá ${zone === 'Discount' ? 'chiết khấu (giá rẻ) lý tưởng để MUA' : 'cao cấp (giá đắt) lý tưởng để BÁN'}.`
                    : `${isBullish ? 'LONG' : 'SHORT'} in **${zone}** zone — aligns with Smart Money logic. This is the ${zone === 'Discount' ? 'ideal zone for buying' : 'ideal zone for selling'}.`,
                confidenceBoost: 10
            };
        }
    }
];

const insightEngine = {
    /**
     * Generate a prioritized list of insights based on market context
     * @param {Object} context - The AI market context (mtfAlignment, sweeps, etc.)
     * @param {string} lang - 'vi' or 'en'
     * @returns {Object} { insights: Array, riskScore: Number, summary: String }
     */
    analyze: (context, lang = 'vi') => {
        const activeInsights = [];
        let totalScore = 0;
        let confidenceAdjust = 0;

        // 1. Evaluate all rules
        INSIGHTS_REGISTRY.forEach(rule => {
            if (rule.condition(context)) {
                const score = rule.score(context);
                const rendered = rule.render(context, lang);

                activeInsights.push({
                    id: rule.id,
                    score,
                    category: rule.category,
                    ...rendered
                });

                confidenceAdjust += rendered.confidenceBoost || 0;
            }
        });

        // 2. Sort by importance (Score DESC)
        activeInsights.sort((a, b) => b.score - a.score);

        // 3. Generate Summary Report (Top 3-4 insights)
        const topInsights = activeInsights.slice(0, 4);
        let summaryReport = `## 🧠 ${lang === 'vi' ? 'PHÂN TÍCH CHUYÊN SÂU' : 'DEEP INSIGHTS'}\n\n`;

        if (topInsights.length === 0) {
            summaryReport += lang === 'vi'
                ? "> *Thị trường đang khá yên bình. Chưa có tín hiệu đặc biệt nào.*"
                : "> *Market is quiet. No significant signals detected.*";
        } else {
            topInsights.forEach(insight => {
                const icon = getCategoryIcon(insight.category);
                summaryReport += `### ${icon} ${insight.title}\n`;
                summaryReport += `> ${insight.text}\n\n`;
            });
        }

        return {
            insights: activeInsights,
            topInsights,
            confidenceAdjust,
            summaryReport
        };
    }
};

function getCategoryIcon(category) {
    switch (category) {
        case 'CRITICAL': return '🔥';
        case 'DANGER': return '⛔';
        case 'WARNING': return '⚠️';
        case 'CONFIRMATION': return '✅';
        case 'ENTRY': return '🔫';
        case 'WAIT': return '⏳';
        case 'MACRO': return '🌍';
        default: return 'ℹ️';
    }
}

export default insightEngine;
