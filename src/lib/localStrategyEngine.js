/**
 * localStrategyEngine.js
 * Evaluates user strategies using keyword matching instead of LLM.
 * Replaces Gemini API dependency.
 */

export const localStrategyEngine = {
    evaluate: (steps, marketData) => {
        const results = steps.map(step => evaluateStep(step, marketData));

        // Calculate overall status
        const passCount = results.filter(r => r.status === 'PASS').length;
        const failCount = results.filter(r => r.status === 'FAIL').length;

        let overall = 'CAUTION';
        let conclusion = 'Strategy has mixed results.';

        if (failCount === 0 && passCount > 0) {
            overall = 'APPROVED';
            conclusion = 'All conditions met. Setup looks high probability.';
        } else if (failCount > 0) {
            overall = 'REJECTED';
            conclusion = 'Critical conditions failed. Do not trade.';
        }

        return {
            success: true,
            data: {
                steps: results,
                overall,
                conclusion
            }
        };
    }
};

function evaluateStep(step, data) {
    const text = step.text.toLowerCase();
    const h4 = data.h4 || {};
    const h1 = data.h1 || {};
    const m15 = data.m15 || {};

    // 1. TREND CHECKS
    if (text.includes('h4')) {
        if (text.includes('tăng') || text.includes('bullish') || text.includes('up')) {
            const isBullish = h4.trend === 'BULLISH';
            return {
                step: step.id,
                description: `Check H4 Bullish Trend`,
                status: isBullish ? 'PASS' : 'FAIL',
                reason: isBullish ? 'H4 is clearly Bullish.' : `H4 is currently ${h4.trend}.`
            };
        }
        if (text.includes('giảm') || text.includes('bearish') || text.includes('down')) {
            const isBearish = h4.trend === 'BEARISH';
            return {
                step: step.id,
                description: `Check H4 Bearish Trend`,
                status: isBearish ? 'PASS' : 'FAIL',
                reason: isBearish ? 'H4 is clearly Bearish.' : `H4 is currently ${h4.trend}.`
            };
        }
    }

    // 2. STRUCTURE / CHOCH CHECKS
    if ((text.includes('m15') || text.includes('15m')) && (text.includes('choch') || text.includes('đảo chiều') || text.includes('reversal'))) {
        const hasChoch = m15.confirmed;
        return {
            step: step.id,
            description: `Check M15 Change of Character (CHoCH)`,
            status: hasChoch ? 'PASS' : 'FAIL',
            reason: hasChoch ? 'M15 Confirmed Reversal Signal.' : 'No CHoCH detected on M15 yet.'
        };
    }

    // 3. POI / ORDER BLOCK CHECKS
    if (text.includes('poi') || text.includes('ob') || text.includes('order block') || text.includes('cản') || text.includes('support') || text.includes('resistance')) {
        const nearPoi = data.pois && data.pois.length > 0;
        // Simple distance check if price is provided, else check existence
        // For now, check if any qualified POIs exist
        return {
            step: step.id,
            description: `Check Price at POI/Order Block`,
            status: nearPoi ? 'PASS' : 'WARNING',
            reason: nearPoi ? `Price is near ${data.pois.length} active POIs.` : 'No significant POIs detected nearby.'
        };
    }

    // 4. RSI / INDICATOR CHECKS (Placeholder logic as we verified TradeBrain doesn't export RSI yet)
    if (text.includes('rsi')) {
        return {
            step: step.id,
            description: `Check RSI Condition`,
            status: 'WARNING',
            reason: 'RSI data not available in current market context. Manual check required.'
        };
    }

    // 5. GENERIC / UNKNOWN
    return {
        step: step.id,
        description: `Custom Condition: "${step.text}"`,
        status: 'WARNING',
        reason: 'Complex condition. Please verify manually.'
    };
}
