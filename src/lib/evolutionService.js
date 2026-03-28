/**
 * evolutionService.js - AI Strategy Evolution Logic
 * THE WISE PROPHET ENGINE v25.0
 * 
 * Real Genetic Algorithm: population-based evolution with crossover,
 * mutation, elitism, and Sharpe Ratio fitness function.
 */

import riskAnalysisEngine from './riskAnalysisEngine';

const STORAGE_KEY = 'assassin_evolution_config';
const POPULATION_KEY = 'assassin_evolution_population';
const ASSET_CONFIG_PREFIX = 'assassin_evolution_config_';
const NEURAL_MEMORY_KEY = 'assassin_neural_memory';

// ══════════════════════════════════════════
//  Parameter Bounds (hard constraints)
// ══════════════════════════════════════════
// ══════════════════════════════════════════
//  Evolution Traits (Unlockable Skills)
// ══════════════════════════════════════════
export const EVOLUTION_TRAITS = [
    { id: 'trait_1', level: 2, name: { en: 'Trend Filter', vi: 'Bộ Lọc Xu Hướng' }, desc: { en: 'Unlocks multi-timeframe trend filtering.', vi: 'Mở khóa bộ lọc xu hướng đa khung thời gian.' } },
    { id: 'trait_2', level: 5, name: { en: 'Volume Profile', vi: 'Hồ Sơ Khối Lượng' }, desc: { en: 'Unlocks Volume Profile (POC/VAH/VAL) analysis.', vi: 'Mở khóa phân tích Volume Profile (POC/VAH/VAL).' } },
    { id: 'trait_3', level: 10, name: { en: 'Liquidity Sweep', vi: 'Quét Thanh Khoản' }, desc: { en: 'Unlocks Liquidity Sweep detection.', vi: 'Mở khóa phát hiện quét thanh khoản (Sweep).' } },
    { id: 'trait_4', level: 15, name: { en: 'Inducement Trap', vi: 'Bẫy Giá (Inducement)' }, desc: { en: 'Unlocks smart money trap detection.', vi: 'Mở khóa phát hiện bẫy giá của cá mập.' } },
    { id: 'trait_5', level: 20, name: { en: 'God Mode', vi: 'Chế Độ Thượng Đế' }, desc: { en: 'Unlocks full market microstructure analysis.', vi: 'Mở khóa phân tích cấu trúc vi mô toàn diện.' } }
];

const PARAM_BOUNDS = {
    slBuffer: { min: 0.3, max: 3.0 },
    tpRatio: { min: 1.0, max: 6.0 },
    weights: {
        fvg: { min: 5, max: 40 },
        ob: { min: 5, max: 50 },
        inducement: { min: 0, max: 30 },
        choch: { min: 5, max: 40 },
        volume: { min: 0, max: 25 },
        eq: { min: 0, max: 30 },
        sweep: { min: 0, max: 35 },
        pa: { min: 0, max: 35 }
    }
};

const POPULATION_SIZE = 30;
const ELITE_COUNT = 5;
const MUTATION_RATE = 0.15;
const MUTATION_STRENGTH = 0.2;

// ══════════════════════════════════════════
//  Utility functions
// ══════════════════════════════════════════
const clamp = (val, min, max) => Math.max(min, Math.min(max, val));
const randBetween = (min, max) => min + Math.random() * (max - min);

/** Deep clone a parameter set */
const cloneParams = (params) => ({
    slBuffer: params.slBuffer,
    tpRatio: params.tpRatio,
    weights: { ...params.weights }
});

/** Create a random parameter set within bounds */
const randomParams = () => ({
    slBuffer: randBetween(PARAM_BOUNDS.slBuffer.min, PARAM_BOUNDS.slBuffer.max),
    tpRatio: randBetween(PARAM_BOUNDS.tpRatio.min, PARAM_BOUNDS.tpRatio.max),
    weights: Object.fromEntries(
        Object.entries(PARAM_BOUNDS.weights).map(([k, v]) => [k, randBetween(v.min, v.max)])
    )
});

// ══════════════════════════════════════════
//  Genetic Operators
// ══════════════════════════════════════════

/** Crossover: blend two parents (uniform crossover with random ratio) */
const crossover = (parentA, parentB) => {
    const ratio = 0.3 + Math.random() * 0.4; // 30-70% blend
    const child = {
        slBuffer: parentA.slBuffer * ratio + parentB.slBuffer * (1 - ratio),
        tpRatio: parentA.tpRatio * ratio + parentB.tpRatio * (1 - ratio),
        weights: {}
    };

    for (const key of Object.keys(PARAM_BOUNDS.weights)) {
        const a = parentA.weights[key] ?? PARAM_BOUNDS.weights[key].min;
        const b = parentB.weights[key] ?? PARAM_BOUNDS.weights[key].min;
        child.weights[key] = a * ratio + b * (1 - ratio);
    }

    return child;
};

/** Mutation: randomly perturb parameters */
const mutate = (params) => {
    const mutated = cloneParams(params);

    if (Math.random() < MUTATION_RATE) {
        const delta = (Math.random() - 0.5) * 2 * MUTATION_STRENGTH * (PARAM_BOUNDS.slBuffer.max - PARAM_BOUNDS.slBuffer.min);
        mutated.slBuffer = clamp(mutated.slBuffer + delta, PARAM_BOUNDS.slBuffer.min, PARAM_BOUNDS.slBuffer.max);
    }
    if (Math.random() < MUTATION_RATE) {
        const delta = (Math.random() - 0.5) * 2 * MUTATION_STRENGTH * (PARAM_BOUNDS.tpRatio.max - PARAM_BOUNDS.tpRatio.min);
        mutated.tpRatio = clamp(mutated.tpRatio + delta, PARAM_BOUNDS.tpRatio.min, PARAM_BOUNDS.tpRatio.max);
    }

    for (const [key, bounds] of Object.entries(PARAM_BOUNDS.weights)) {
        if (Math.random() < MUTATION_RATE) {
            const delta = (Math.random() - 0.5) * 2 * MUTATION_STRENGTH * (bounds.max - bounds.min);
            mutated.weights[key] = clamp((mutated.weights[key] || 0) + delta, bounds.min, bounds.max);
        }
    }

    return mutated;
};

/** Tournament selection: pick 3 random individuals, return the best */
const tournamentSelect = (population) => {
    const candidates = [];
    for (let i = 0; i < 3; i++) {
        candidates.push(population[Math.floor(Math.random() * population.length)]);
    }
    candidates.sort((a, b) => b.fitness - a.fitness);
    return candidates[0];
};

// ══════════════════════════════════════════
//  Main Evolution Service
// ══════════════════════════════════════════

const evolutionService = {
    getConfig: (asset = null) => {
        const key = asset ? `${ASSET_CONFIG_PREFIX}${asset.split('/')[0].split('-')[0].toUpperCase()}` : STORAGE_KEY;
        const stored = localStorage.getItem(key);
        if (stored) {
            try {
                const parsed = JSON.parse(stored);
                // Ensure v25.0+ weight keys exist
                if (parsed.parameters?.weights) {
                    parsed.parameters.weights.eq = parsed.parameters.weights.eq ?? 15;
                    parsed.parameters.weights.sweep = parsed.parameters.weights.sweep ?? 20;
                    parsed.parameters.weights.pa = parsed.parameters.weights.pa ?? 25;
                }
                return parsed;
            } catch (e) {
                console.error('Failed to parse evolution config', e);
            }
        }

        // Default config (The Pro Prophet V1)
        const defaultConfig = {
            generation: 1,
            fitness: 0,
            level: 1,
            lessons: [],
            parameters: {
                slBuffer: 1.0,
                tpRatio: 2.0,
                trendSensitivity: 50,
                weights: {
                    fvg: 20, ob: 30, inducement: 15, choch: 25,
                    volume: 10, eq: 15, sweep: 20, pa: 25
                }
            }
        };

        // If it's a new asset config, inherit from global if exists
        if (asset && key !== STORAGE_KEY) {
            const global = evolutionService.getConfig(null);
            return { ...global, generation: 1, assetControlled: asset };
        }

        return defaultConfig;
    },

    saveConfig: (config, asset = null) => {
        const key = asset ? `${ASSET_CONFIG_PREFIX}${asset.split('/')[0].split('-')[0].toUpperCase()}` : STORAGE_KEY;
        localStorage.setItem(key, JSON.stringify(config));
    },

    /** Get or initialize the population */
    getPopulation: () => {
        const stored = localStorage.getItem(POPULATION_KEY);
        if (stored) {
            try {
                return JSON.parse(stored);
            } catch (e) { /* fall through */ }
        }

        // Initialize population: seed with current best + random individuals
        const config = evolutionService.getConfig();
        const population = [{ params: cloneParams(config.parameters), fitness: config.fitness || 0 }];

        for (let i = 1; i < POPULATION_SIZE; i++) {
            population.push({ params: randomParams(), fitness: 0 });
        }

        return population;
    },

    savePopulation: (population) => {
        localStorage.setItem(POPULATION_KEY, JSON.stringify(population));
    },

    /**
     * Run one generation of evolution using a fitness evaluator
     * @param {Function} fitnessEvaluator - (params) => { fitness, pnl, winRate, trades, maxDrawdown, sharpe }
     * @returns {{ generation, bestFitness, bestParams, populationStats }}
     */
    evolveGeneration: (fitnessEvaluator) => {
        const config = evolutionService.getConfig();
        let population = evolutionService.getPopulation();

        // 1. Evaluate fitness for all individuals
        population = population.map(individual => {
            if (individual.fitness === 0 || Math.random() < 0.3) {
                // Re-evaluate: either never evaluated or 30% chance to re-evaluate (noise reduction)
                const result = fitnessEvaluator(individual.params);
                return { params: individual.params, fitness: result.fitness, metrics: result };
            }
            return individual;
        });

        // 2. Sort by fitness (best first)
        population.sort((a, b) => b.fitness - a.fitness);

        // 3. Elitism: keep top ELITE_COUNT unchanged
        const nextGen = population.slice(0, ELITE_COUNT).map(ind => ({
            params: cloneParams(ind.params),
            fitness: ind.fitness,
            metrics: ind.metrics
        }));

        // 4. Generate rest of population via crossover + mutation
        while (nextGen.length < POPULATION_SIZE) {
            const parentA = tournamentSelect(population);
            const parentB = tournamentSelect(population);
            let childParams = crossover(parentA.params, parentB.params);
            childParams = mutate(childParams);
            nextGen.push({ params: childParams, fitness: 0 });
        }

        // 5. Update config with the best individual
        const best = nextGen[0];
        config.generation++;
        config.fitness = best.fitness;
        config.parameters = cloneParams(best.params);

        evolutionService.saveConfig(config);
        evolutionService.savePopulation(nextGen);

        // Population statistics
        const fitnesses = population.filter(p => p.fitness !== 0).map(p => p.fitness);
        const avgFitness = fitnesses.length > 0 ? fitnesses.reduce((a, b) => a + b, 0) / fitnesses.length : 0;

        return {
            generation: config.generation,
            bestFitness: best.fitness,
            bestParams: best.params,
            bestMetrics: best.metrics,
            populationStats: {
                size: nextGen.length,
                elites: ELITE_COUNT,
                avgFitness: avgFitness.toFixed(2),
                diversity: evolutionService._calcDiversity(nextGen)
            }
        };
    },

    /**
     * Legacy evolve() — backward compatible wrapper
     * Uses simple trade-based adaptation (no simulation data needed)
     */
    evolve: (trades) => {
        const config = evolutionService.getConfig();
        if (!trades || trades.length === 0) return config;

        const recentTrades = trades.slice(-20);
        const wins = recentTrades.filter(t => parseFloat(t.pnl) > 0);
        const losses = recentTrades.filter(t => parseFloat(t.pnl) < 0);
        const winRate = (wins.length / recentTrades.length) * 100;

        // Adaptive adjustments based on recent performance
        const avgWin = wins.length > 0 ? wins.reduce((s, t) => s + parseFloat(t.pnl), 0) / wins.length : 0;
        const avgLoss = losses.length > 0 ? Math.abs(losses.reduce((s, t) => s + parseFloat(t.pnl), 0) / losses.length) : 1;
        const realRR = avgLoss > 0 ? avgWin / avgLoss : 1;

        // Adjust SL buffer
        if (winRate < 35) {
            config.parameters.slBuffer = clamp(config.parameters.slBuffer + 0.15, PARAM_BOUNDS.slBuffer.min, PARAM_BOUNDS.slBuffer.max);
        } else if (winRate > 55 && realRR < 1.5) {
            config.parameters.slBuffer = clamp(config.parameters.slBuffer - 0.1, PARAM_BOUNDS.slBuffer.min, PARAM_BOUNDS.slBuffer.max);
        }

        // Adjust TP ratio based on realized R:R
        if (realRR > 2.5 && winRate > 45) {
            config.parameters.tpRatio = clamp(config.parameters.tpRatio + 0.15, PARAM_BOUNDS.tpRatio.min, PARAM_BOUNDS.tpRatio.max);
        } else if (realRR < 1.0) {
            config.parameters.tpRatio = clamp(config.parameters.tpRatio - 0.2, PARAM_BOUNDS.tpRatio.min, PARAM_BOUNDS.tpRatio.max);
        }

        config.generation++;
        config.fitness = (winRate * realRR) / 2;
        evolutionService.saveConfig(config);
        return config;
    },

    /**
     * v28.3: Real-time Asset-specific Evolution
     * Called automatically after each verified trade outcome.
     */
    evolveByAsset: (asset, trades) => {
        if (!asset || !trades || trades.length === 0) return;

        const cleanAsset = asset.split('/')[0].split('-')[0].toUpperCase();
        console.log(`[Evolution] Running real-time learning for ${cleanAsset}...`);

        const config = evolutionService.getConfig(cleanAsset);
        const filteredTrades = trades.filter(t => t.asset?.includes(cleanAsset)).slice(-15);

        if (filteredTrades.length === 0) return;

        const lastTrade = filteredTrades[0];
        const isLoss = parseFloat(lastTrade.pnl) < 0 || lastTrade.status === 'LOSS';
        const isNearMiss = (lastTrade.maxProgress || 0) > 0.8 && isLoss;
        const winTrades = filteredTrades.filter(t => parseFloat(t.pnl) > 0 || t.status === 'WIN');
        const recentWinRate = (winTrades.length / filteredTrades.length) * 100;

        // 1. NEURAL MEMORY: Learn from specific failure
        if (isLoss) {
            const entry = lastTrade.action?.price;
            const sl = lastTrade.action?.sl;
            if (entry && sl) {
                evolutionService.addNeuralMemory(cleanAsset, {
                    type: isNearMiss ? 'NEAR_MISS_TRAP' : 'STOP_HUNT',
                    entry,
                    sl,
                    timestamp: Date.now(),
                    maxProgress: lastTrade.maxProgress,
                    reason: isNearMiss ? 'Price almost hit TP then reversed' : 'Price hit SL and reversed'
                });
            }
        }

        // 2. SL BUFFER ADAPTATION
        if (recentWinRate < 40) {
            config.parameters.slBuffer = clamp(config.parameters.slBuffer + 0.2, PARAM_BOUNDS.slBuffer.min, PARAM_BOUNDS.slBuffer.max);
            evolutionService.assimilateLesson(`Widened ${cleanAsset} SL Buffer due to low winrate (${recentWinRate.toFixed(0)}%)`);
        } else if (recentWinRate > 60) {
            config.parameters.slBuffer = clamp(config.parameters.slBuffer - 0.05, PARAM_BOUNDS.slBuffer.min, PARAM_BOUNDS.slBuffer.max);
        }

        // 2b. TP RATIO ADAPTATION (New: Greedy reduction)
        if (isNearMiss) {
            config.parameters.tpRatio = clamp(config.parameters.tpRatio - 0.3, PARAM_BOUNDS.tpRatio.min, PARAM_BOUNDS.tpRatio.max);
            evolutionService.assimilateLesson(`Lowered ${cleanAsset} TP expectation after a Near Miss event.`);
        } else if (recentWinRate < 35 && config.parameters.tpRatio > 1.5) {
            config.parameters.tpRatio = clamp(config.parameters.tpRatio - 0.1, PARAM_BOUNDS.tpRatio.min, PARAM_BOUNDS.tpRatio.max);
            evolutionService.assimilateLesson(`Lowered ${cleanAsset} TP Ratio to ${config.parameters.tpRatio.toFixed(1)} to improve hit rate.`);
        } else if (recentWinRate > 65) {
            config.parameters.tpRatio = clamp(config.parameters.tpRatio + 0.05, PARAM_BOUNDS.tpRatio.min, PARAM_BOUNDS.tpRatio.max);
        }

        // 3. WEIGHT ADAPTATION
        if (isLoss && config.parameters.weights.ob > 10) {
            config.parameters.weights.ob -= 1;
            config.parameters.weights.choch += 1;
        }

        config.generation++;
        evolutionService.saveConfig(config, cleanAsset);
        console.log(`[Evolution] ${cleanAsset} updated. New SL Buffer: ${config.parameters.slBuffer.toFixed(2)}, TP Ratio: ${config.parameters.tpRatio.toFixed(2)}`);
        return config;
    },

    addNeuralMemory: (asset, data) => {
        try {
            const stored = localStorage.getItem(NEURAL_MEMORY_KEY);
            const memory = stored ? JSON.parse(stored) : {};
            if (!memory[asset]) memory[asset] = [];

            memory[asset].unshift(data);
            if (memory[asset].length > 20) memory[asset].pop();

            localStorage.setItem(NEURAL_MEMORY_KEY, JSON.stringify(memory));
        } catch (e) {
            console.error("Neural Memory Error:", e);
        }
    },

    getNeuralMemory: (asset) => {
        try {
            const stored = localStorage.getItem(NEURAL_MEMORY_KEY);
            const memory = stored ? JSON.parse(stored) : {};
            return memory[asset] || [];
        } catch (e) {
            return [];
        }
    },

    /**
     * v25.0: Enhanced User Habits Analysis
     * Classifies trades by setup type and calculates per-setup statistics
     * Supports optional 'asset' filtering for targeted intelligence.
     */
    analyzeUserHabits: (trades, asset = null) => {
        if (!trades || trades.length === 0) return null;

        // Filter by asset if provided
        const filteredTrades = asset
            ? trades.filter(t => t.asset?.includes(asset) || t.symbol?.includes(asset))
            : trades;

        const totalTrades = filteredTrades.length;
        if (totalTrades === 0) return null;

        const winTrades = filteredTrades.filter(t => parseFloat(t.pnl) > 0);
        const winRate = (winTrades.length / totalTrades) * 100;

        // Classify trades by type
        const matrix = {
            scalpLong: { wins: 0, total: 0, pnl: 0 },
            scalpShort: { wins: 0, total: 0, pnl: 0 },
            swingLong: { wins: 0, total: 0, pnl: 0 },
            swingShort: { wins: 0, total: 0, pnl: 0 }
        };

        trades.forEach(t => {
            const pnl = parseFloat(t.pnl) || 0;
            const isScalp = t.style === 'scalp' || (t.holdTime && t.holdTime < 60);
            const isLong = t.direction === 'LONG' || t.direction === 'BUY' || t.type === 'BUY_LIMIT';
            const key = `${isScalp ? 'scalp' : 'swing'}${isLong ? 'Long' : 'Short'}`;

            if (matrix[key]) {
                matrix[key].total++;
                matrix[key].pnl += pnl;
                if (pnl > 0) matrix[key].wins++;
            }
        });

        // Find best setup type
        const setupStats = Object.entries(matrix)
            .filter(([, v]) => v.total >= 2)
            .map(([k, v]) => ({
                type: k,
                winRate: ((v.wins / v.total) * 100).toFixed(1),
                count: v.total,
                avgPnl: (v.pnl / v.total).toFixed(2)
            }))
            .sort((a, b) => parseFloat(b.winRate) - parseFloat(a.winRate));

        const bestSetup = setupStats[0];

        // Risk recommendations based on performance
        const avgPnl = trades.reduce((s, t) => s + (parseFloat(t.pnl) || 0), 0) / totalTrades;
        const maxConsecutiveLosses = evolutionService._maxConsecutive(trades, t => parseFloat(t.pnl) < 0);

        // Calculate average duration (minutes)
        let totalDuration = 0;
        let durationCount = 0;
        trades.forEach(t => {
            if (t.entryTime && t.exitTime) {
                const diff = (new Date(t.exitTime) - new Date(t.entryTime)) / 60000;
                if (diff > 0) { totalDuration += diff; durationCount++; }
            } else if (t.duration) {
                totalDuration += parseFloat(t.duration); durationCount++;
            }
        });
        const avgDuration = durationCount > 0 ? (totalDuration / durationCount).toFixed(0) : '0';

        // Calculate realRR for the stats
        const avgWin = winTrades.length > 0 ? winTrades.reduce((s, t) => s + parseFloat(t.pnl), 0) / winTrades.length : 0;
        const lossTradesArr = filteredTrades.filter(t => parseFloat(t.pnl) < 0);
        const avgLoss = lossTradesArr.length > 0 ? Math.abs(lossTradesArr.reduce((s, t) => s + parseFloat(t.pnl), 0) / lossTradesArr.length) : 1;
        const realRRVal = avgLoss > 0 ? avgWin / avgLoss : 1;

        return {
            totalTrades,
            winRate: winRate.toFixed(1),
            avgDuration,
            recommendedLeverage: winRate > 55 ? 20 : winRate > 40 ? 15 : 10,
            recommendedLot: maxConsecutiveLosses >= 4 ? 0.005 : winRate > 50 ? 0.015 : 0.01,
            leverageReason: winRate > 55
                ? 'Strong WR supports moderate leverage.'
                : winRate > 40
                    ? 'Average WR — conservative leverage.'
                    : `Low WR (${winRate.toFixed(0)}%) — reduce risk immediately.`,
            lotReason: maxConsecutiveLosses >= 4
                ? `${maxConsecutiveLosses} consecutive losses detected — halving lot size.`
                : 'Lot size calibrated to recent performance.',
            successMatrix: Object.fromEntries(
                Object.entries(matrix).map(([k, v]) => [k, {
                    winRate: v.total > 0 ? ((v.wins / v.total) * 100).toFixed(1) : '0.0',
                    count: v.total,
                    avgPnl: v.total > 0 ? (v.pnl / v.total).toFixed(2) : '0.00'
                }])
            ),
            bestSetup: bestSetup || null,
            setupStats,
            tpStrategy: bestSetup && parseFloat(bestSetup.winRate) > 60 ? 'AGGRESSIVE' : 'STRUCTURE',
            maxConsecutiveLosses,
            avgPnl: avgPnl.toFixed(2),
            realRR: realRRVal.toFixed(2),
            // v25.0: New Neural Insights
            emotionStats: riskAnalysisEngine.analyzeByEmotion(filteredTrades),
            imageStats: riskAnalysisEngine.analyzeByImages(filteredTrades),
            leverageStats: riskAnalysisEngine.analyzeByLeverage(filteredTrades)
        };
    },

    /**
     * v26.0: Get Asset-Specific Optimal Stats
     * Returns tailored parameters for a specific asset.
     */
    getAssetSpecificStats: (trades, asset) => {
        const habits = evolutionService.analyzeUserHabits(trades, asset);
        const config = evolutionService.getConfig();

        if (!habits) return {
            leverage: 20,
            riskPercent: 0.01,
            tpRatio: config.parameters.tpRatio || 2.0
        };

        // Aggressive R:R if winrate is high on this specific asset
        let optimalTP = parseFloat(config.parameters.tpRatio);
        if (parseFloat(habits.winRate) > 60) optimalTP += 0.5;
        if (parseFloat(habits.realRR) > 2.5) optimalTP += 0.3;

        return {
            leverage: habits.recommendedLeverage,
            riskPercent: habits.recommendedLot,
            tpRatio: clamp(optimalTP, PARAM_BOUNDS.tpRatio.min, PARAM_BOUNDS.tpRatio.max),
            winRate: habits.winRate,
            realRR: habits.realRR
        };
    },

    getTraderDNA: (habits) => {
        if (!habits) return 'NOVICE-1';
        if (habits.totalTrades < 5) return 'NANO-X';
        const wr = parseFloat(habits.winRate);
        if (wr > 65) return 'ELITE-9';
        if (wr > 55) return 'PRO-7';
        if (wr > 45) return 'CONSISTENT-5';
        if (wr > 35) return 'DEVELOPING-3';
        return 'RECOVERY-2';
    },

    /**
     * Store a learned lesson from Deep Backtest
     */
    assimilateLesson: (lesson) => {
        if (!lesson) return;
        try {
            const stored = localStorage.getItem('assassin_lessons_learned');
            const lessons = stored ? JSON.parse(stored) : [];

            // Avoid duplicates at the top
            if (lessons.length > 0 && lessons[0] === lesson) return;

            lessons.unshift(lesson);
            // Keep max 50 lessons
            if (lessons.length > 50) lessons.pop();

            localStorage.setItem('assassin_lessons_learned', JSON.stringify(lessons));

            // Also update current config to reflect "wisdom gain"
            const config = evolutionService.getConfig();
            if (!config.lessons) config.lessons = [];
            config.lessons.unshift(lesson);
            if (config.lessons.length > 50) config.lessons.pop();
            evolutionService.saveConfig(config);

        } catch (e) {
            console.error("Failed to assimilate lesson", e);
        }
    },

    /**
     * Retrieve recent lessons
     */
    getLessons: (limit = 5) => {
        try {
            const stored = localStorage.getItem('assassin_lessons_learned');
            const lessons = stored ? JSON.parse(stored) : [];
            return lessons.slice(0, limit);
        } catch (e) {
            return [];
        }
    },

    analyzePsychology: (trades) => {
        if (!trades || trades.length < 3) return { status: 'STABLE', message: 'Not enough data.', score: 50 };

        const recent = trades.slice(-5);
        const losses = recent.filter(t => parseFloat(t.pnl) < 0);
        const consecutiveLosses = evolutionService._maxConsecutive(recent, t => parseFloat(t.pnl) < 0);

        // Multi-factor psychology score
        let score = 50;
        score -= consecutiveLosses * 12; // -12 per consecutive loss
        score += recent.filter(t => parseFloat(t.pnl) > 0).length * 5; // +5 per win
        score = clamp(score, 0, 100);

        if (consecutiveLosses >= 3) {
            return { status: 'TILTED', message: `${consecutiveLosses} consecutive losses — HIGH revenge trade risk. Stop trading.`, score };
        }
        if (losses.length >= 3) {
            return { status: 'STRESSED', message: 'Multiple recent losses. Consider taking a break.', score };
        }
        if (score > 70) {
            return { status: 'CONFIDENT', message: 'Riding a positive streak. Stay disciplined.', score };
        }
        return { status: 'STABLE', message: 'Emotional state appears calm.', score };
    },

    // ══════════════════════════════════════════
    //  Internal utilities
    // ══════════════════════════════════════════

    /** Calculate max consecutive items matching a predicate */
    _maxConsecutive: (arr, predicate) => {
        let max = 0, current = 0;
        for (const item of arr) {
            if (predicate(item)) { current++; max = Math.max(max, current); }
            else { current = 0; }
        }
        return max;
    },

    /** Calculate population diversity (0=identical, 1=maximum diversity) */
    _calcDiversity: (population) => {
        if (population.length < 2) return 0;
        const params = population.map(p => p.params);
        let totalVariance = 0;
        let count = 0;

        // Measure variance of SL and TP across population
        const slValues = params.map(p => p.slBuffer);
        const tpValues = params.map(p => p.tpRatio);

        const variance = (arr) => {
            const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
            return arr.reduce((s, v) => s + (v - mean) ** 2, 0) / arr.length;
        };

        totalVariance += variance(slValues) / ((PARAM_BOUNDS.slBuffer.max - PARAM_BOUNDS.slBuffer.min) ** 2);
        totalVariance += variance(tpValues) / ((PARAM_BOUNDS.tpRatio.max - PARAM_BOUNDS.tpRatio.min) ** 2);
        count += 2;

        for (const key of Object.keys(PARAM_BOUNDS.weights)) {
            const vals = params.map(p => p.weights[key] ?? 0);
            const range = PARAM_BOUNDS.weights[key].max - PARAM_BOUNDS.weights[key].min;
            totalVariance += variance(vals) / (range ** 2 || 1);
            count++;
        }

        return Math.min(1, Math.sqrt(totalVariance / count) * 5).toFixed(3);
    },

    // v25.0: Exposed for testing
    _randomParams: randomParams,
    _crossover: crossover,
    _mutate: mutate,
    _tournamentSelect: tournamentSelect
};

export default evolutionService;
