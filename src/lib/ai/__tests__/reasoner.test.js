import { describe, it, expect } from 'vitest';
import REASONER from '../reasoner';
import { BULLISH_CANDLES } from './fixtures';

describe('AI Reasoner Engine', () => {
    it('should calculate confluence correctly', () => {
        const h4 = { trend: 'BULLISH', bos: true };
        const h1 = { trend: 'BULLISH' };
        const m15Confirm = true;
        const fvgs = [{ type: 'Bullish' }];
        const pois = [{ type: 'OB', price: 50000 }];
        const volProfile = { bias: 'BULLISH', poc: 50000 };
        const weights = { trend: 30, bos: 20, ob: 25, fvg: 15, choch: 10, volume: 10, eq: 15, sweep: 20, pa: 25 };
        const extras = { paConfirmation: { confirmed: true } };

        const score = REASONER.calculateConfluence(h4, h1, m15Confirm, fvgs, pois, volProfile, weights, extras);
        expect(score).toBeGreaterThan(80);
        expect(score).toBeLessThanOrEqual(100);
    });

    it('should generate logical scenarios', () => {
        const h4 = { trend: 'BULLISH' };
        const h1 = { trend: 'BULLISH' };
        const pois = [{ price: 50000 }];
        const result = REASONER.generateScenarios(h4, h1, pois, [], 80, null, true, {});

        expect(result.length).toBeGreaterThan(0);
        expect(result[0].bias).toBe('BULLISH');
    });

    it('should detect technical faults', () => {
        const mockTrades = [
            { id: 1, pnl: -100, date: '2026-02-01' },
            { id: 2, pnl: -100, date: '2026-02-01' },
            { id: 3, pnl: -100, date: '2026-02-01' },
            { id: 4, pnl: -100, date: '2026-02-01' },
            { id: 5, pnl: -100, date: '2026-02-01' },
            { id: 6, pnl: -100, date: '2026-02-01' }
        ];
        const result = REASONER.detectFaults(mockTrades, 'en');
        const overtrading = result.find(f => f.id === 'OVERTRADING');
        expect(overtrading).toBeDefined();
    });
});
