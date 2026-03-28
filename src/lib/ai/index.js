/**
 * AI Module Barrel Export
 * Central export point for all AI/ML modules
 */

// Core AI Engine - Import the ProphetAI object
import ProphetAI from './omnipotentAI.js';

// Export as both default and named 'tradeBrain'
export const tradeBrain = ProphetAI;
export default ProphetAI;

// Analysis Engines
export { default as CandleIQ } from './candleIQ.js';
export { default as CONVICTION_ENGINE } from './convictionEngine.js';
export { default as SCORING } from './scoringEngine.js';
export { REASONER } from './reasoner.js';
export { default as SMC } from './smc.js';
export { default as PA } from './priceAction.js';

// Intelligence & Memory
export { default as PATTERN_MEMORY } from './patternMemory.js';
export { default as CORRELATION } from './correlationEngine.js';
export { default as INSIGHT_ENGINE } from './insightEngine.js';
export { default as SESSION_MANAGER } from './sessionManager.js';
export { default as SMART_JOURNAL } from './smartJournal.js';

// Simulation & Evolution
export { default as runFastSimulation } from './simulation.js';

// Utilities
export { default as AI_UTILS } from './utils.js';
