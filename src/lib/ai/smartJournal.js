/**
 * smartJournal.js - Automated Trade Journaling & Analysis
 * Part of THE WISE PROPHET ENGINE v25.0
 * 
 * Automatically generates detailed notes for each trade using SMC context.
 * Performs weekly/monthly performance reviews.
 */

import { store } from '../store';
import { notificationStore } from '../notificationStore';
import PATTERN_MEMORY from './patternMemory'; // v26.0

const JOURNAL_KEY = 'ai_smart_journal';

const SMART_JOURNAL = {
    /** 
     * Create a journal entry after a trade
     * @param {Object} trade - The trade that was just completed/archived
     * @param {Object} context - { smc, marketContext, psychologicalState }
     */
    addEntry: async (trade, context = {}) => {
        const journal = await store.get(JOURNAL_KEY, []);

        // v26.0: Memorize the pattern if context is available
        if (context.marketContext) {
            try {
                await PATTERN_MEMORY.memorize(trade, context.marketContext);
                console.log('[Memory] Pattern memorized for', trade.asset);
            } catch (err) {
                console.warn('[Memory] Failed to memorize pattern:', err);
            }
        }

        const entry = {
            id: Date.now(),
            tradeId: trade.id || trade.clientOrderId,
            timestamp: new Date().toISOString(),
            asset: trade.asset || trade.symbol,
            type: trade.type || trade.direction,
            pnl: parseFloat(trade.pnl) || 0,

            // AI Analysis Tags
            tags: SMART_JOURNAL._generateTags(trade, context),

            // Structured Critique
            analysis: {
                smcConfirmation: context.smc?.confirmed || false,
                regimeAlignment: context.marketContext?.correlation?.regime || 'NEUTRAL',
                sentimentMatch: context.marketContext?.sentiment ? (trade.direction === 'LONG' ? context.marketContext.sentiment > 50 : context.marketContext.sentiment < 50) : null
            },

            // Automated Commentary
            notes: SMART_JOURNAL._generateNotes(trade, context)
        };

        journal.unshift(entry);
        await store.set(JOURNAL_KEY, journal.slice(0, 100)); // Last 100 entries

        return entry;
    },

    /** Generate insights for a specific period */
    getInsights: async (days = 7) => {
        const journal = await store.get(JOURNAL_KEY, []) || [];
        const cutoff = Date.now() - (days * 24 * 60 * 60 * 1000);
        const recent = journal.filter(e => new Date(e.timestamp).getTime() > cutoff);

        if (recent.length === 0) return null;

        const totalPnl = recent.reduce((s, e) => s + e.pnl, 0);
        const wins = recent.filter(e => e.pnl > 0).length;

        // Find best setup
        const tagCounts = {};
        recent.forEach(e => {
            e.tags.forEach(t => {
                tagCounts[t] = (tagCounts[t] || 0) + (e.pnl > 0 ? 1 : -1);
            });
        });

        const sortedTags = Object.entries(tagCounts).sort((a, b) => b[1] - a[1]);
        const bestPerformers = sortedTags.filter(t => t[1] > 0).map(t => t[0]);
        // Sort bad performers by score ascending (worst first)
        const badPerformers = sortedTags.filter(t => t[1] < 0).sort((a, b) => a[1] - b[1]).map(t => t[0]);

        return {
            period: `${days} Days`,
            totalPnl: totalPnl.toFixed(2),
            winRate: ((wins / recent.length) * 100).toFixed(1),
            bestPerformers,
            badPerformers,
            summary: `In the last ${days} days, you performed best with ${bestPerformers[0] || 'N/A'} setups. Watch out for ${badPerformers[0] || 'N/A'}.`
        };
    },

    _generateTags: (trade, context) => {
        const tags = [];
        if (trade.style) tags.push(trade.style.toUpperCase());
        if (context.smc?.trend) tags.push(context.smc.trend);
        if (context.marketContext?.correlation?.regime) tags.push(context.marketContext.correlation.regime);
        if (context.psychologicalState?.status) tags.push(context.psychologicalState.status);

        // Strategy tags
        if (context.smc?.sweeps?.length > 0) tags.push('SMC_SWEEP');
        if (context.smc?.fvg) tags.push('FVG_ENTRY');

        return [...new Set(tags)]; // Unique tags
    },

    _generateNotes: (trade, context) => {
        const pnl = parseFloat(trade.pnl) || 0;
        const isWin = pnl > 0;
        const asset = trade.asset || trade.symbol;

        let notes = `${isWin ? '✅ Success' : '❌ Loss'} on ${asset}. `;

        if (context.smc?.confirmed) {
            notes += "SMC structure was validated. ";
        } else {
            notes += "Caution: Entry lacked full SMC confirmation. ";
        }

        if (context.marketContext?.correlation?.divergence) {
            notes += "Note: High correlation divergence detected during trade. ";
        }

        if (context.psychologicalState?.status === 'TILTED') {
            notes += "Warning: Trade taken while in a tilted emotional state. Avoid revenge trading.";
        }

        return notes;
    }
};

export default SMART_JOURNAL;
