/**
 * tradeBrain.js - Proxy for the modular Prophet AI Engine
 * THE WISE PROPHET v23.0 [MODULAR]
 */

import { tradeBrain as tradeBrainCore } from './ai/index';

export const tradeBrain = tradeBrainCore;

export const {
    omnipotentLocalAI,
    runFastSimulation,
    generatePlan,
    critiqueUserPlan
} = tradeBrainCore;

export default tradeBrainCore;
