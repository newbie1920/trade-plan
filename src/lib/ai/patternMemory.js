/**
 * patternMemory.js - Setup Fingerprint & Memory Storage
 * THE WISE PROPHET ENGINE v26.0
 * 
 * "Remembers" setup contexts (fingerprints) and their outcomes.
 * Allows the AI to say: "History shows this setup has a 72% Win Rate."
 */

import { store } from '../store';

const MEMORY_KEY = 'ai_pattern_memory';

const PATTERN_MEMORY = {
    /**
     * Generate a unique fingerprint for a trade context
     * v28.0: Enriched with 10 features for higher-resolution memory
     * @param {Object} context - { h4Trend, h1Trend, entryType, asset, ... }
     * @returns {string} Hash/ID of the pattern
     */
    generateFingerprint: (context) => {
        // Core features (v26.0)
        const features = [
            context.assetType || 'CRYPTO',       // CRYPTO, FOREX, GOLD
            context.h4Trend || 'NEUTRAL',
            context.h1PoiType || 'NONE',          // OB, FVG, SWEEP
            context.entryTrigger || 'PA',         // PA, LIMIT
            context.confluences?.includes('SWEEP') ? 'SWEEP' : 'NORMAL'
        ];

        // v28.0: Context Intelligence features
        const candleForce = context.candleIQ?.candleForce?.overall?.status || 'UNKNOWN';
        const structureQ = context.candleIQ?.h4?.structureFlow?.quality || 'UNKNOWN';
        const momentum = context.candleIQ?.h4?.momentumDecay?.decaying ? 'DECAY' : 'HEALTHY';
        const htfAlign = (context.htfContext?.h4POIs?.length || 0) > 0 ? 'AT_POI' : 'NO_LEVEL';
        const session = PATTERN_MEMORY.detectSession();

        features.push(candleForce); // ALL_CONFIRM, ALIGNED, MIXED, CONFLICT
        features.push(structureQ);  // STRONG, CLEAN, CHOPPY
        features.push(momentum);    // HEALTHY, DECAY
        features.push(htfAlign);    // AT_POI, NO_LEVEL
        features.push(session);     // ASIAN, LONDON, NY, OVERLAP

        return features.join('|');
    },

    /**
     * Detect current trading session based on UTC hour
     * @returns {string} ASIAN | LONDON | NY | OVERLAP
     */
    detectSession: () => {
        const utcHour = new Date().getUTCHours();
        if (utcHour >= 0 && utcHour < 7) return 'ASIAN';
        if (utcHour >= 7 && utcHour < 13) return 'LONDON';
        if (utcHour >= 13 && utcHour < 17) return 'OVERLAP';
        if (utcHour >= 17 && utcHour < 22) return 'NY';
        return 'ASIAN'; // Late night = Asian
    },

    /**
     * Recall historical performance for this specific setup
     * @param {Object} context 
     */
    recall: async (context) => {
        const memory = await store.get(MEMORY_KEY, {});
        const fingerprint = PATTERN_MEMORY.generateFingerprint(context);
        const data = memory[fingerprint];

        if (!data) return null;

        return {
            fingerprint,
            wins: data.wins,
            losses: data.losses,
            total: data.wins + data.losses,
            winRate: Math.round((data.wins / (data.wins + data.losses)) * 100),
            avgRR: parseFloat((data.totalRR / (data.wins + data.losses)).toFixed(2)) || 0,
            lastSeen: data.lastSeen
        };
    },

    /**
     * Memorize a trade outcome -> Update the pattern stats
     * @param {Object} trade - { pnl, rr }
     * @param {Object} context 
     */
    memorize: async (trade, context) => {
        const memory = await store.get(MEMORY_KEY, {});
        const fingerprint = PATTERN_MEMORY.generateFingerprint(context);

        if (!memory[fingerprint]) {
            memory[fingerprint] = {
                wins: 0,
                losses: 0,
                totalRR: 0,
                lastSeen: null
            };
        }

        const entry = memory[fingerprint];
        const isWin = parseFloat(trade.pnl) > 0;

        entry.wins += isWin ? 1 : 0;
        entry.losses += isWin ? 0 : 1;
        entry.totalRR += parseFloat(trade.rr) || (isWin ? 2 : -1); // Fallback RR
        entry.lastSeen = new Date().toISOString();

        await store.set(MEMORY_KEY, memory);
        return entry;
    }
};

export default PATTERN_MEMORY;
