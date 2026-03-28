import { store } from './store';
import okxService from './marketService';
import evolutionService from './evolutionService';

const ARCHIVE_KEY = 'archived_ai_plans';

export const planService = {
    /**
     * Archive a newly generated AI plan
     * @param {Object} planData - { asset, timestamp, report, context }
     */
    async archivePlan(report) {
        if (!report) return null;
        const plans = await store.get(ARCHIVE_KEY, []);

        // Normalize trade bias to uppercase to avoid N/A issues
        const normalizedBias = (report.tradeBias || 'NEUTRAL').toUpperCase();

        // Prevent near-duplicate archiving (same asset within 2 mins, or same asset+price within 10 mins)
        const now = Date.now();
        const isDuplicate = plans.some(p => {
            const timeDiff = now - new Date(p.date).getTime();
            const sameAsset = p.asset === report.asset;
            const samePrice = Math.abs((p.action?.price || 0) - (report.action?.price || 0)) < 0.01;

            // If same asset within 2 mins, it's definitely a duplicate auto-refresh
            if (sameAsset && timeDiff < 120000) return true;
            // If same asset and same price within 10 mins, it's a duplicate
            if (sameAsset && samePrice && timeDiff < 600000) return true;
            return false;
        });

        if (isDuplicate) {
            console.log(`[planService] Skip duplicate for ${report.asset}`);
            return null;
        }

        const newPlan = {
            id: now.toString(),
            date: new Date().toISOString(),
            status: 'PENDING',
            asset: report.asset,
            action: report.action, // { type, price, sl, tp, ... }
            report: { ...report, tradeBias: normalizedBias }, // Ensure bias is normalized
            auditLog: []
        };

        // Cap at 30 plans to stay within Firestore 1MB document limit
        const updatedPlans = [newPlan, ...plans].slice(0, 30);
        await store.set(ARCHIVE_KEY, updatedPlans);
        return newPlan;
    },

    /**
     * Get all archived plans
     */
    async getArchivedPlans() {
        return await store.get(ARCHIVE_KEY, []);
    },

    /**
     * Delete a plan from archive
     */
    async deletePlan(planId) {
        const plans = await store.get(ARCHIVE_KEY, []);
        const filtered = plans.filter(p => p.id !== planId);
        await store.set(ARCHIVE_KEY, filtered);
    },

    /**
     * Clear all archived plans
     */
    async clearArchive() {
        await store.set(ARCHIVE_KEY, []);
    },

    /**
     * Verify a plan's outcome using future market data
     * @param {Object} plan - The plan object to verify
     */
    async verifyPlan(plan) {
        if (plan.status !== 'PENDING') return plan;

        try {
            const ts = new Date(plan.date).getTime();
            // Fetch candles after the plan was created
            const futureMTF = await okxService.fetchMTFData(plan.asset, ts, 'after');
            const futureCandles = futureMTF['1H'] || []; // Use H1 for reliability

            if (futureCandles.length < 3) return plan;

            const { price: entry, sl, tp, type } = plan.action;
            const bias = type.includes('BUY') ? 'BULLISH' : (type.includes('SELL') ? 'BEARISH' : 'NEUTRAL');

            if (bias === 'NEUTRAL' || !entry || !sl || !tp) {
                return { ...plan, status: 'EXPIRED', auditLog: ['Dữ liệu kế hoạch không đầy đủ (Missing targets).'] };
            }

            let outcome = 'PENDING';
            const log = [];
            let maxProgress = 0; // 0 to 1 (1 = hit TP)

            for (const c of futureCandles) {
                const candleTime = new Date(c.ts).toLocaleTimeString();

                if (bias === 'BULLISH') {
                    // Track progress
                    const currentProgress = (c.high - entry) / (tp - entry);
                    if (currentProgress > maxProgress) maxProgress = Math.min(1, currentProgress);

                    if (c.high >= tp) {
                        outcome = 'WIN';
                        log.push(`[${candleTime}] Chạm TP tại $${tp.toLocaleString()}.`);
                        break;
                    }
                    if (c.low <= sl) {
                        outcome = 'LOSS';
                        log.push(`[${candleTime}] Chạm SL tại $${sl.toLocaleString()}. ${maxProgress > 0.8 ? '(Gần chạm TP - Near Miss)' : ''}`);
                        break;
                    }
                } else if (bias === 'BEARISH') {
                    // Track progress
                    const currentProgress = (entry - c.low) / (entry - tp);
                    if (currentProgress > maxProgress) maxProgress = Math.min(1, currentProgress);

                    if (c.low <= tp) {
                        outcome = 'WIN';
                        log.push(`[${candleTime}] Chạm TP tại $${tp.toLocaleString()}.`);
                        break;
                    }
                    if (c.high >= sl) {
                        outcome = 'LOSS';
                        log.push(`[${candleTime}] Chạm SL tại $${sl.toLocaleString()}. ${maxProgress > 0.8 ? '(Gần chạm TP - Near Miss)' : ''}`);
                        break;
                    }
                }
            }

            if (outcome !== 'PENDING') {
                const plans = await store.get(ARCHIVE_KEY, []);
                const updatedPlan = { ...plan, status: outcome, verifiedAt: new Date().toISOString(), auditLog: log, maxProgress };

                const updatedPlans = plans.map(p =>
                    p.id === plan.id ? updatedPlan : p
                );
                await store.set(ARCHIVE_KEY, updatedPlans);

                // Trigger Neural Learning immediately
                try {
                    evolutionService.evolveByAsset(plan.asset, updatedPlans);
                } catch (evErr) {
                    console.error('[planService] Evolution trigger error:', evErr);
                }

                return updatedPlan;
            }

            return plan;
        } catch (err) {
            console.error('Plan verification error:', err);
            return plan;
        }
    }
};

export default planService;
