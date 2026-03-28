import { describe, it, expect } from 'vitest';
import SMC from '../smc';
import { EQ_CANDLES, SWEEP_CANDLES, BULLISH_CANDLES } from './fixtures';

describe('SMC Detection Engine', () => {
    it('should detect structures (BOS/CHOCH)', () => {
        const result = SMC.detectStructure(BULLISH_CANDLES, true); // Using internal structure (size=5) for easier detection
        expect(result.bos.length).toBeGreaterThan(0);
        expect(result.trend).toBeDefined();
    });

    it('should detect Equal Highs (EQ)', () => {
        const result = SMC.detectEQ(EQ_CANDLES);
        expect(result.equalHighs.length).toBeGreaterThan(0);
        expect(result.equalHighs[0].price).toBeCloseTo(53000, -2);
    });

    it('should detect Liquidity Sweeps', () => {
        const result = SMC.detectSweep(SWEEP_CANDLES);
        expect(result.length).toBeGreaterThan(0);
        expect(result[0].type).toBe('BEARISH_SWEEP');
    });

    it('should handle insufficient data gracefully', () => {
        const result = SMC.detectStructure([]);
        expect(result.trend).toBe('Neutral');

        const eq = SMC.detectEQ([]);
        expect(eq.equalHighs).toEqual([]);
    });

    it('should detect Point of Control (POC) in Volume Profile', () => {
        const result = SMC.detectVolumeProfile(BULLISH_CANDLES);
        expect(result.poc).toBeDefined();
        expect(typeof result.poc).toBe('number');
    });

    it('should verify detectCHoCH backwards compatibility', () => {
        const result = SMC.detectCHoCH(BULLISH_CANDLES, 'BULLISH');
        expect(result).toBeDefined();
    });

    it('should detect Institutional Bias (D1)', () => {
        const result = SMC.detectInstitutionalBias(BULLISH_CANDLES);
        expect(result.bias).toBeDefined();
        expect(result.description).toContain('nến D1');
    });

    it('should calculate MTF Alignment intelligently', () => {
        const mockMTF = {
            '1D': { trend: 'Bullish' },
            '4H': { trend: 'Bullish' },
            '1H': { trend: 'Bullish' },
            '15m': { trend: 'Bearish' }
        };
        const result = SMC.calculateMTFAlignment(mockMTF);
        expect(result.bias).toBe('Bullish');
        expect(result.score).toBeGreaterThan(0);
        expect(result.alignment).toBe('3/4');
    });
});
