/**
 * spotDCAEngine.js - Spot DCA Analysis Engine v4.0 (Elite Strategy - W1/D1 Confluence)
 * 
 * Phân tích đầu tư Spot dài hạn dựa trên Chu kỳ (Cycles) và Hợp lưu Đa khung thời gian (W1/D1).
 * - Elite Accumulation: Gom mạnh khi W1 đi ngang tại EMA 200 hoặc Đáy chu kỳ.
 * - Value Accumulation: Gom nhẹ khi D1 đi ngang/chạm EMA 200 (Pullback).
 */

// ============================================
// CORE CALCULATORS
// ============================================

export function calculateEMA(candles, period = 200) {
    if (!candles || candles.length < period) return [];
    const k = 2 / (period + 1);
    const emaValues = [];
    let sum = 0;
    for (let i = 0; i < period; i++) sum += candles[i].close;
    let ema = sum / period;
    for (let i = 0; i < period - 1; i++) emaValues.push(null);
    emaValues.push(ema);
    for (let i = period; i < candles.length; i++) {
        ema = candles[i].close * k + ema * (1 - k);
        emaValues.push(ema);
    }
    return emaValues;
}

function calculateZScore(price, ema, candles, period = 200) {
    if (!candles || candles.length < period) return 0;
    const recent = candles.slice(-period).map(c => c.close);
    const mean = ema;
    const squareDiffs = recent.map(v => Math.pow(v - mean, 2));
    const avgSquareDiff = squareDiffs.reduce((a, b) => a + b, 0) / period;
    const stdDev = Math.sqrt(avgSquareDiff);
    return (price - mean) / (stdDev || 0.000001);
}

function calculateCompressionScore(candles, lookback = 20) {
    if (!candles || candles.length < lookback) return { score: 0, isCompressed: false };
    const recent = candles.slice(-lookback);
    const ranges = recent.map(c => c.high - c.low);
    const avgRange = ranges.reduce((a, b) => a + b, 0) / lookback;
    const highest = Math.max(...recent.map(c => c.high));
    const lowest = Math.min(...recent.map(c => c.low));
    const totalRange = highest - lowest;
    const compression = (avgRange * lookback) / (totalRange || 1);
    const score = Math.min(100, Math.round(compression * 15));
    return { score, isCompressed: score > 65 };
}

function detectCycleBoundaries(candles) {
    if (!candles || candles.length < 100) return { cycleHigh: 0, cycleLow: 0 };
    const prices = candles.map(c => c.close);
    return {
        cycleHigh: Math.max(...prices),
        cycleLow: Math.min(...prices)
    };
}

function detectTrend(candles, emaValues) {
    if (!candles || emaValues.length < 20) return { trend: 'UNKNOWN', strength: 0 };
    const currPrice = candles[candles.length - 1].close;
    const currEMA = emaValues[emaValues.length - 1];
    const prevEMA = emaValues[emaValues.length - 10]; // Weekly EMA slope should be measured over more bars
    const isAbove = currPrice > currEMA;
    const isSlopingUp = currEMA > prevEMA;

    // Check if EMA is flat (sideways)
    const emaSlope = Math.abs((currEMA - prevEMA) / prevEMA * 100);
    const isFlat = emaSlope < 0.5; // Sideways threshold

    if (isFlat) return { trend: 'SIDEWAYS', strength: 1, isFlat: true };
    if (isAbove && isSlopingUp) return { trend: 'UPTREND', strength: 2, isFlat: false };
    if (!isAbove && !isSlopingUp) return { trend: 'DOWNTREND', strength: 2, isFlat: false };
    return { trend: 'MIXED', strength: 1, isFlat: false };
}

function analyzeHistoricalCycle(candles, emaValues) {
    if (!candles || candles.length < 200 || emaValues.length < 200) {
        return { abovePercent: 50, belowPercent: 50, maxPullbackPct: 0, avgDistancePct: 0 };
    }
    let aboveCount = 0;
    let totalDist = 0;
    let maxPullback = 0;
    let validCount = 0;
    for (let i = 200; i < candles.length; i++) {
        const price = candles[i].close;
        const ema = emaValues[i];
        if (!ema) continue;
        const dist = ((price - ema) / ema) * 100;
        totalDist += dist;
        validCount++;
        if (price > ema) aboveCount++;
        if (dist < maxPullback) maxPullback = dist;
    }
    return {
        abovePercent: Math.round((aboveCount / validCount) * 100),
        belowPercent: 100 - Math.round((aboveCount / validCount) * 100),
        maxPullbackPct: Math.abs(parseFloat(maxPullback.toFixed(1))),
        avgDistancePct: parseFloat((totalDist / validCount).toFixed(1))
    };
}

// ============================================
// CONFLUENCE LOGIC
// ============================================

function detectConfluenceStatus(d1Trend, w1Trend, zScore, price, d1EMA, w1EMA, compression) {
    // Check if EMAs are crossing or very close (Structural Confluence)
    const emaProximity = Math.abs((d1EMA - w1EMA) / w1EMA);
    const isEMAHybrid = emaProximity < 0.02; // Within 2% of each other

    // Condition 1: Elite Accumulation (W1 Sideways or EMA Crossover/Proximity)
    const isW1Elite = (w1Trend.isFlat || isEMAHybrid || Math.abs((price - w1EMA) / w1EMA) < 0.05) && zScore < 0.5;

    // Condition 2: Value Accumulation (D1 Pullback/Sideways near EMA)
    const isD1Value = (d1Trend.isFlat || Math.abs((price - d1EMA) / d1EMA) < 0.03) && zScore < 1.0;

    return { isW1Elite, isD1Value, isEMAHybrid };
}

// ============================================
// POSITION & ZONE ANALYSIS
// ============================================

function analyzePricePosition(currentPrice, ema200, zScore, confluence) {
    let zone, zoneLabel, zoneColor;

    if (confluence.isW1Elite) {
        zone = 'W1_ELITE_BOTTOM';
        zoneLabel = { vi: '💀 ĐÁY TRƯỜNG KỲ (W1)', en: '💀 CYCLE BOTTOM (W1)' };
        zoneColor = 'emerald';
    } else if (confluence.isD1Value) {
        zone = 'D1_PULLBACK_VALUE';
        zoneLabel = { vi: '💎 MUA GIÁ TRỊ (D1)', en: '💎 VALUE PULLBACK (D1)' };
        zoneColor = 'emerald';
    } else if (zScore <= -2.2) {
        zone = 'CAPITULATION';
        zoneLabel = { vi: '💀 HOẢNG LOẠN CỰC ĐỘ', en: '💀 CAPITULATION' };
        zoneColor = 'emerald';
    } else if (zScore >= 2.2) {
        zone = 'EUPHORIA';
        zoneLabel = { vi: '🚨 HƯNG PHẤN CỰC ĐỘ', en: '🚨 EUPHORIA' };
        zoneColor = 'rose';
    } else {
        zone = zScore > 0 ? 'PREMIUM' : 'DISCOUNT';
        zoneLabel = { vi: zScore > 0 ? '📈 VÙNG PREMIUM' : '💰 VÙNG CHIẾT KHẤU', en: zScore > 0 ? '📈 PREMIUM' : '💰 DISCOUNT' };
        zoneColor = zScore > 0 ? 'amber' : 'emerald';
    }
    return { zone, zoneLabel, zoneColor, zScore: parseFloat(zScore.toFixed(2)) };
}

function calculateDCABuyZones(currentPrice, d1EMA, boundaries, confluence, asset) {
    const { cycleLow } = boundaries;
    const decimals = asset.includes('XAU') ? 2 : asset.includes('BTC') ? 1 : 2;

    // Elite Bottom mapped to Cycle Low or deeply under W1 context
    // Value Pullback mapped to D1 EMA

    const zoneConfigs = [
        { price: d1EMA, alloc: confluence.isW1Elite ? 10 : 20, vi: 'D1 Fair Value', en: 'D1 Fair Value' },
        { price: d1EMA * 0.92, alloc: 15, vi: 'Discount zone', en: 'Discount' },
        { price: d1EMA * 0.85, alloc: 20, vi: 'Major Support', en: 'Major Support' },
        { price: Math.max(cycleLow * 1.05, d1EMA * 0.75), alloc: 25, vi: 'Cycle Low Entry', en: 'Cycle Low' },
        { price: cycleLow, alloc: confluence.isW1Elite ? 30 : 20, vi: 'Bottom Floor', en: 'Bottom Floor' },
    ];

    return zoneConfigs.map((cfg, i) => {
        const price = parseFloat(cfg.price.toFixed(decimals));
        return {
            id: `B${i + 1}`,
            price,
            allocation: cfg.alloc,
            label: cfg.vi,
            labelEn: cfg.en,
            distanceFromCurrent: parseFloat(((currentPrice - price) / currentPrice * 100).toFixed(2)),
            isActive: currentPrice <= price * 1.05,
            isFarAbove: currentPrice > price * 1.15,
        };
    });
}

function calculateDCASellZones(currentPrice, ema200, boundaries, asset) {
    const { cycleHigh } = boundaries;
    const decimals = asset.includes('XAU') ? 2 : asset.includes('BTC') ? 1 : 2;
    const zoneConfigs = [
        { price: ema200 * 1.25, alloc: 10, vi: 'Profit Taking 1', en: 'TP1' },
        { price: ema200 * 1.45, alloc: 15, vi: 'Profit Taking 2', en: 'TP2' },
        { price: ema200 * 1.75, alloc: 20, vi: 'Major Output', en: 'Major Output' },
        { price: cycleHigh * 0.95, alloc: 25, vi: 'Cycle Top Area', en: 'Cycle Top Area' },
        { price: cycleHigh, alloc: 30, vi: 'Absolute Top', en: 'Absolute Top' },
    ];
    return zoneConfigs.map((cfg, i) => {
        const price = parseFloat(cfg.price.toFixed(decimals));
        return {
            id: `S${i + 1}`,
            price,
            allocation: cfg.alloc,
            label: cfg.vi,
            labelEn: cfg.en,
            distanceFromCurrent: parseFloat(((price - currentPrice) / currentPrice * 100).toFixed(2)),
            isActive: currentPrice >= price * 0.95,
            isFarBelow: currentPrice < price * 0.85,
        };
    });
}

// ============================================
// RECOMMENDATION ENGINE
// ============================================

function generateRecommendation(currentPrice, zScore, boundaries, confluence, compression, isVi) {
    let action, reasoning, urgency;
    const { cycleLow, cycleHigh } = boundaries;

    if (confluence.isW1Elite) {
        action = isVi ? '💀 ĐÁY TRƯỜNG KỲ (ELITE)' : '💀 ELITE CYCLE BOTTOM';
        const hybridText = confluence.isEMAHybrid ? (isVi ? ' (Hợp lưu EMA 200 W1/D1)' : ' (EMA 200 W1/D1 Convergence)') : '';
        reasoning = isVi
            ? `Phát hiện hợp lưu khung Tuần (W1)${hybridText}. EMA 200 đang đi ngang hoặc giá sát đáy lịch sử. Đây là vùng gom hàng an toàn và quan trọng nhất chu kỳ.`
            : `Weekly (W1) confluence detected${hybridText}. EMA 200 is sideways or price is near structural bottom. Highest conviction accumulation zone.`;
        urgency = 'HIGH';
    } else if (confluence.isD1Value) {
        action = isVi ? '💎 MUA GIÁ TRỊ (PULLBACK)' : '💎 VALUE BUY (PULLBACK)';
        reasoning = isVi
            ? `Giá D1 đang chạm hoặc đi ngang gần EMA 200. Tín hiệu pullback lành mạnh trong xu hướng. Khuyến nghị mua gom với khối lượng vừa phải.`
            : `D1 price touching or sideways near EMA 200. Healthy pullback signal. Recommend moderate value accumulation.`;
        urgency = 'MEDIUM';
    } else if (zScore <= -2.5) {
        action = isVi ? '💸 MUA HOẢNG LOẠN' : '💸 PANIC BUY';
        reasoning = isVi
            ? `Giá đạt ngưỡng hoảng loạn thống kê cực độ (Z: ${zScore}). Dù chưa chạm đáy cấu trúc nhưng là vùng chiết khấu hiếm có.`
            : `Price reached extreme statistical fear (Z: ${zScore}). Rare discount area despite no structural touch yet.`;
        urgency = 'HIGH';
    } else if (zScore >= 2.5 || currentPrice >= cycleHigh * 0.95) {
        action = isVi ? '🚨 BÁN ĐỈNH CHU KỲ' : '🚨 SELL CYCLE TOP';
        reasoning = isVi
            ? `Giá đạt ngưỡng hưng phấn cực độ (Z-Score: ${zScore.toFixed(1)}) và gần đỉnh cũ. Ưu tiên bán DCA thoát hàng.`
            : `Price in extreme euphoria (Z-Score: ${zScore.toFixed(1)}) near structural top. Prioritize DCA selling.`;
        urgency = 'HIGH';
    } else {
        action = isVi ? '✅ THEO DÕI CHU KỲ' : '✅ WATCHING CYCLE';
        reasoning = isVi
            ? `Giá đang vận động bình thường. Chưa có tín hiệu hợp lưu Elite (W1) hay Value (D1) rõ rệt để tăng quy mô gom hàng.`
            : `Price moving normally. No clear W1 Elite or D1 Value confluence detected for active accumulation.`;
        urgency = 'LOW';
    }
    return { action, reasoning, urgency, zScore: parseFloat(zScore.toFixed(2)), compression, confluence };
}

// ============================================
// MAIN ENGINE
// ============================================

export function analyzeSpotDCA(mtfData, asset, language = 'vi') {
    const isVi = language === 'vi';
    const w1Candles = mtfData['1W'];
    const d1Candles = mtfData['1D'];
    const h4Candles = mtfData['4H'];
    const h1Candles = mtfData['1H'];

    if (!d1Candles || d1Candles.length < 200) {
        return { success: false, message: isVi ? 'Không đủ dữ liệu D1/4H' : 'Insufficient data' };
    }

    const d1EMA = calculateEMA(d1Candles, 200);
    const w1EMA = w1Candles && w1Candles.length >= 200 ? calculateEMA(w1Candles, 200) : [];
    const h4EMA = h4Candles && h4Candles.length >= 200 ? calculateEMA(h4Candles, 200) : [];
    const h1EMA = h1Candles && h1Candles.length >= 200 ? calculateEMA(h1Candles, 200) : [];

    const currentPrice = d1Candles[d1Candles.length - 1].close;
    const currentD1EMA = d1EMA[d1EMA.length - 1];
    const currentW1EMA = w1EMA.length > 0 ? w1EMA[w1EMA.length - 1] : currentD1EMA; // Fallback to D1 if no W1 EMA

    const zScore = calculateZScore(currentPrice, currentD1EMA, d1Candles);
    const boundaries = detectCycleBoundaries(d1Candles);
    const compression = calculateCompressionScore(d1Candles);

    const d1Trend = detectTrend(d1Candles, d1EMA);
    const w1Trend = w1Candles ? detectTrend(w1Candles, w1EMA) : { trend: 'UNKNOWN', strength: 0, isFlat: false };
    const h4Trend = h4EMA.length > 0 ? detectTrend(h4Candles, h4EMA) : null;
    const h1Trend = h1EMA.length > 0 ? detectTrend(h1Candles, h1EMA) : null;

    // Calculate overall trend for compatibility
    const trendsList = [d1Trend, h4Trend, h1Trend].filter(t => t !== null);
    const upCount = trendsList.filter(t => t.trend.includes('UP')).length;
    const downCount = trendsList.filter(t => t.trend.includes('DOWN')).length;
    let overallTrend = 'MIXED';
    if (upCount >= 2) overallTrend = 'UPTREND';
    else if (downCount >= 2) overallTrend = 'DOWNTREND';

    const confluence = detectConfluenceStatus(d1Trend, w1Trend, zScore, currentPrice, currentD1EMA, currentW1EMA, compression);
    const pricePosition = analyzePricePosition(currentPrice, currentD1EMA, zScore, confluence);
    const dcaBuyZones = calculateDCABuyZones(currentPrice, currentD1EMA, boundaries, confluence, asset);
    const dcaSellZones = calculateDCASellZones(currentPrice, currentD1EMA, boundaries, asset);
    const recommendation = generateRecommendation(currentPrice, zScore, boundaries, confluence, compression, isVi);
    const historicalStats = analyzeHistoricalCycle(d1Candles, d1EMA);

    return {
        success: true,
        asset,
        currentPrice,
        ema200: {
            d1: currentD1EMA,
            w1: currentW1EMA,
            h4: h4EMA.length > 0 ? h4EMA[h4EMA.length - 1] : null,
            h1: h1EMA.length > 0 ? h1EMA[h1EMA.length - 1] : null
        },
        trends: { overall: overallTrend, d1: d1Trend, w1: w1Trend, h4: h4Trend, h1: h1Trend },
        boundaries,
        pricePosition,
        dcaBuyZones,
        dcaSellZones,
        recommendation,
        historicalStats
    };
}

export default { calculateEMA, analyzeSpotDCA };
