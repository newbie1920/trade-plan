/**
 * copilot.js - Interactive Co-Pilot: Critique User's Plan
 * Part of THE WISE PROPHET ENGINE
 */
import SMC from './smc';

export const critiqueUserPlan = (step, userInputs, marketData) => {
    const critique = { score: 0, feedback: [], correct: false };
    const { klines } = marketData; // Assuming klines contains correct TF data for the step

    // SMC Logic to validate
    const structure = SMC.detectStructure(klines);

    switch (step) {
        case 1: // H4 Context
            // User Input: { trend: 'UP'/'DOWN', hasOB: true/false }
            const realTrend = structure.trend;
            const isTrendCorrect = userInputs.trend === (realTrend === 'BULLISH' ? 'UP' : 'DOWN');

            if (isTrendCorrect) {
                critique.score += 50;
                critique.feedback.push("✅ Xác định xu hướng H4 chính xác.");
            } else {
                critique.feedback.push(`❌ Xu hướng thực tế là **${realTrend}**. Bạn đang ngược sóng.`);
            }

            // OB Detection (Basic)
            const lastClose = klines[klines.length - 1].close;
            // Structure in v23.0 has bos/maxHigh/minLow
            const nearestSwingPrice = realTrend === 'BULLISH' ? structure.minLow : structure.maxHigh;
            const dist = Math.abs(nearestSwingPrice - lastClose) / lastClose;
            const isNearLevel = dist < 0.005; // 0.5% proximity

            if (userInputs.isNearLevel === isNearLevel) {
                critique.score += 50;
                critique.feedback.push(isNearLevel
                    ? "✅ Đồng ý. Giá đang tiếp cận vùng quan trọng (Swing Point/OB)."
                    : "✅ Đồng ý. Giá đang ở vùng lưng chừng, chưa có cản cứng.");
            } else {
                critique.feedback.push(isNearLevel
                    ? "⚠️ Giá thực tế đang RẤT GẦN vùng cản. Cẩn thận!"
                    : "⚠️ Giá đang trôi nổi giữa xu hướng, chưa chạm cản nào.");
            }
            break;

        case 2: // H1 Alignment
            // User Input: { alignment: 'MATCH'/'CONFLICT' }
            const h1Trend = structure.trend;
            critique.feedback.push(`ℹ️ Cấu trúc H1 hiện tại: **${h1Trend}**.`);

            const userTrend = userInputs.trend === 'UP' ? 'BULLISH' : 'BEARISH';
            if (userTrend === h1Trend) {
                critique.score += 100;
                critique.feedback.push("✅ Bạn đọc H1 chuẩn. Market Structure đồng pha.");
            } else {
                critique.feedback.push("❌ Bạn đọc sai cấu trúc H1. Hãy nhìn lại các đỉnh/đáy gần nhất.");
            }
            break;

        case 3: // M15 Trigger
            // User Input: { setup: 'CHOCH'/'BOS'/'REJECTION' }
            const last3 = klines.slice(-3);
            const isRejection = last3.some(c =>
                (c.high - Math.max(c.open, c.close)) > (Math.abs(c.open - c.close) * 2) || // Long upper wick
                (Math.min(c.open, c.close) - c.low) > (Math.abs(c.open - c.close) * 2)     // Long lower wick
            );

            if (userInputs.setup === 'REJECTION') {
                if (isRejection) {
                    critique.score += 100;
                    critique.feedback.push("✅ Chính xác! Có nến rút chân (Rejection) rõ ràng.");
                } else {
                    critique.feedback.push("⚠️ Tôi chưa thấy nến rút chân nào đáng kể.");
                }
            } else {
                critique.score += 100; // Assume logical for other setups for now
                critique.feedback.push(`ℹ️ Setup bạn chọn: ${userInputs.setup}. Hãy chờ nến đóng cửa xác nhận.`);
            }
            break;
    }

    critique.correct = critique.score >= 50;
    return critique;
};

export default critiqueUserPlan;
