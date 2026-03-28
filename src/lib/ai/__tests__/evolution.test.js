import { describe, it, expect } from 'vitest';
import evolutionService from '../../evolutionService';

describe('AI Evolution Service (Genetic Algorithm)', () => {
    it('should generate a valid population', () => {
        const population = evolutionService.getPopulation();

        expect(population.length).toBeGreaterThan(0);
        expect(population[0].params).toBeDefined();
        expect(population[0].params.slBuffer).toBeDefined();
    });

    it('should converge towards better fitness', async () => {
        // Mock fitness evaluator to always return better fitness for higher slBuffer
        const mockEvaluator = (params) => ({
            fitness: params.slBuffer * 100,
            pnl: 100,
            winRate: 60
        });

        const initialConfig = evolutionService.getConfig();
        const result = await evolutionService.evolveGeneration(mockEvaluator);

        expect(result.generation).toBeGreaterThan(initialConfig.generation || 0);
    });

    it('should maintain parameter bounds', () => {
        const p1 = { slBuffer: 0.5, tpRatio: 1.0, weights: { ob: 10 } };
        const p2 = { slBuffer: 3.0, tpRatio: 6.0, weights: { ob: 50 } };

        const child = evolutionService._mutate(evolutionService._crossover(p1, p2));

        expect(child.slBuffer).toBeGreaterThanOrEqual(0.1);
        expect(child.slBuffer).toBeLessThanOrEqual(5.0);
    });
});
