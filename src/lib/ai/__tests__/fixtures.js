/**
 * fixtures.js - Mock candle data for AI Testing
 * v25.0: Enhanced ZigZag data for SMC detection
 */

// Trend Bullish Scenario (with clear BOS)
// Strategy: Need at least 5-6 legs to detect TWO Break of Structure events
export const BULLISH_CANDLES = Array.from({ length: 200 }, (_, i) => {
    let price = 50000;
    // Leg 1: Up (0-30) -> High at 53000
    if (i < 30) price += i * 100;
    // Leg 2: Down (30-50) -> Low at 51000
    else if (i < 50) price = 53000 - (i - 30) * 100;
    // Leg 3: Up (50-80) -> Breaks 53000 (HH at 55800)
    else if (i < 80) price = 51000 + (i - 50) * 160;
    // Leg 4: Down (80-100) -> Low at 54000
    else if (i < 100) price = 55800 - (i - 80) * 90;
    // Leg 5: Up (100-130) -> Breaks 55800 (HH at 60000)
    else if (i < 130) price = 54000 + (i - 100) * 200;
    // Leg 6: Down (130-150) -> Confirm Peak 5
    else if (i < 150) price = 60000 - (i - 130) * 100;
    // Fill rest
    else price = 58000;

    return {
        time: i * 1000,
        open: price,
        high: price + 10,
        low: price - 10,
        close: price + 2,
        volume: 1000
    };
});

// EQ (Equal Highs) Scenario
export const EQ_CANDLES = Array.from({ length: 100 }, (_, i) => {
    let price = 50000;
    if (i < 30) price += i * 100; // Peak 1 at 53000
    else if (i < 50) price = 53000 - (i - 30) * 100; // Trough
    else if (i < 80) price = 51000 + (i - 50) * 66.6; // Peak 2 at ~53000
    else price = 52000;

    // Force exact equality for test
    if (i === 30 || i === 80) price = 53000;

    return {
        time: i * 1000,
        open: price - 10,
        high: price,
        low: price - 100,
        close: price,
        volume: 1000
    };
});

// { ZIGZAG_CANDLES, SWEEP_CANDLES } unchanged logic but ensure enough length
export const ZIGZAG_CANDLES = Array.from({ length: 120 }, (_, i) => {
    let price;
    const phase = i % 20;
    if (phase < 10) price = 50000 + (phase * 100);
    else price = 51000 - ((phase - 10) * 100);
    const trend = Math.floor(i / 20) * 200;
    price += trend;
    return { time: i * 1000, open: price, high: price + 50, low: price - 50, close: price + 10, volume: 1000 };
});

export const SWEEP_CANDLES = Array.from({ length: 120 }, (_, i) => {
    let price = 50000;
    if (i < 40) price += i * 100; // High at 54000
    else if (i < 80) price = 54000 - (i - 40) * 100; // Down to 50000
    else if (i === 100) price = 54100; // Wicks above 54000
    else price = 53800; // Closes below 54000

    return {
        time: i * 1000,
        open: i === 100 ? 53950 : price - 10,
        high: i === 100 ? 54100 : price,
        low: price - 20,
        close: i === 100 ? 53800 : price,
        volume: 2000
    };
});
