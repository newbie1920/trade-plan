/**
 * Risk Analysis Engine - Phân tích rủi ro offline không cần API
 * Sử dụng phân tích thống kê và quy tắc để đưa ra lời khuyên
 */

// ============== CORE STATISTICS ==============

/**
 * Tính toán các chỉ số thống kê cơ bản
 */
export function calculateCoreStats(trades, config = {}) {
    if (!trades || trades.length === 0) {
        return null;
    }

    const { commissionPercent = 0.04, slippagePercent = 0.02 } = config;
    const totalCostPercent = commissionPercent + slippagePercent;

    const futuresTrades = trades.filter(t => t.type === 'FUTURES' || t.type === 'SWAP');
    if (futuresTrades.length === 0) return null;

    // Calculate Net PnL for each trade
    const processedTrades = futuresTrades.map(t => {
        const rawPnl = parseFloat(t.pnl || 0);
        const qty = parseFloat(t.qty || 0);
        const price = parseFloat(t.price || 0);
        const volume = qty * price; // Approximate volume if not explicit
        const cost = volume * (totalCostPercent / 100);
        return {
            ...t,
            netPnl: rawPnl - (cost || 0)
        };
    });

    const wins = processedTrades.filter(t => t.netPnl > 0);
    const losses = processedTrades.filter(t => t.netPnl <= 0); // <= 0 counts as loss/breakeven

    const totalPnl = processedTrades.reduce((sum, t) => sum + t.netPnl, 0);
    const winningPnl = wins.reduce((sum, t) => sum + t.netPnl, 0);
    const losingPnl = Math.abs(losses.reduce((sum, t) => sum + t.netPnl, 0));

    const avgWin = wins.length > 0 ? winningPnl / wins.length : 0;
    const avgLoss = losses.length > 0 ? losingPnl / losses.length : 0;

    return {
        totalTrades: futuresTrades.length,
        winCount: wins.length,
        lossCount: losses.length,
        winRate: (wins.length / futuresTrades.length) * 100,
        totalPnl,
        avgWin,
        avgLoss,
        profitFactor: losingPnl > 0 ? winningPnl / losingPnl : (winningPnl > 0 ? Infinity : 0),
        expectancy: (avgWin * (wins.length / futuresTrades.length)) - (avgLoss * (losses.length / futuresTrades.length))
    };
}

/**
 * Tính Max Drawdown
 */
export function calculateDrawdown(trades, initialBalance = 1000, config = {}) {
    if (!trades || trades.length === 0) return { maxDrawdown: 0, maxDrawdownPercent: 0 };

    const { commissionPercent = 0.04, slippagePercent = 0.02 } = config;
    const totalCostPercent = commissionPercent + slippagePercent;

    const sorted = [...trades].sort((a, b) => new Date(a.date) - new Date(b.date));
    let equity = initialBalance;
    let peak = initialBalance;
    let maxDrawdown = 0;

    for (const trade of sorted) {
        const rawPnl = parseFloat(trade.pnl || 0);
        const qty = parseFloat(trade.qty || 0);
        const price = parseFloat(trade.price || 0);
        const volume = qty * price;
        const cost = volume * (totalCostPercent / 100);
        const netPnl = rawPnl - (cost || 0);

        equity += netPnl;
        if (equity > peak) peak = equity;
        const drawdown = peak - equity;
        if (drawdown > maxDrawdown) maxDrawdown = drawdown;
    }

    return {
        maxDrawdown,
        maxDrawdownPercent: peak > 0 ? (maxDrawdown / peak) * 100 : 0,
        currentEquity: equity
    };
}

/**
 * Tính Loss Streak (chuỗi thua liên tiếp)
 */
export function calculateLossStreaks(trades) {
    if (!trades || trades.length === 0) return { maxLossStreak: 0, currentLossStreak: 0 };

    const sorted = [...trades].sort((a, b) => new Date(a.date) - new Date(b.date));
    let maxStreak = 0;
    let currentStreak = 0;

    for (const trade of sorted) {
        if (parseFloat(trade.pnl) < 0) {
            currentStreak++;
            maxStreak = Math.max(maxStreak, currentStreak);
        } else {
            currentStreak = 0;
        }
    }

    // Current streak (from most recent trades)
    let recentStreak = 0;
    for (let i = sorted.length - 1; i >= 0; i--) {
        if (parseFloat(sorted[i].pnl) < 0) {
            recentStreak++;
        } else {
            break;
        }
    }

    return {
        maxLossStreak: maxStreak,
        currentLossStreak: recentStreak
    };
}

// ============== PATTERN DETECTION ==============

/**
 * Phát hiện các bẫy tâm lý (Behavioral Detection)
 */
export function detectPsychologicalTraps(trades, config = {}) {
    const { accountBalance = 1000, language = 'vi' } = config;
    const isVi = language === 'vi';
    const sorted = [...trades].sort((a, b) => new Date(b.date) - new Date(a.date));
    const recent = sorted.slice(0, 5);

    const traps = [];

    // 1. REVENGE TRADING: 3+ losses in < 4 hours
    const losses = recent.filter(t => parseFloat(t.pnl) < 0);
    if (losses.length >= 3) {
        const timeDiff = new Date(losses[0].date) - new Date(losses[losses.length - 1].date);
        if (timeDiff < 4 * 60 * 60 * 1000) {
            traps.push({ type: 'REVENGE', severity: 'high', message: isVi ? 'PHÁT HIỆN REVENGE TRADING: Bạn đang cố gỡ gạc sau 3 lệnh thua liên tiếp trong thời gian ngắn.' : 'REVENGE TRADING DETECTED: You are trying to recover after 3 consecutive losses in a short time.' });
        }
    }

    // 2. OVERCONFIDENCE: Consecutive wins leading to larger lot size
    const wins = recent.filter(t => parseFloat(t.pnl) > 0);
    if (wins.length >= 3 && recent[0].type === 'FUTURES') {
        const avgSize = recent.slice(1, 4).reduce((s, t) => s + (parseFloat(t.qty || 0) * parseFloat(t.price || 0)), 0) / 3;
        const currentSize = parseFloat(recent[0].qty || 0) * parseFloat(recent[0].price || 0);
        if (currentSize > avgSize * 1.5) {
            traps.push({ type: 'OVERCONFIDENCE', severity: 'medium', message: isVi ? 'PHÁT HIỆN QUÁ TỰ TIN: Bạn đang tăng size lệnh đột ngột sau chuỗi thắng. Cẩn thận bẫy tâm lý.' : 'OVERCONFIDENCE DETECTED: You have suddenly increased position size after a win streak. Beware of psychological traps.' });
        }
    }

    // 3. GAMBLER'S FALLACY: No TP/SL set on recent trades
    const noStop = recent.some(t => !t.sl && !t.tp && t.type === 'FUTURES');
    if (noStop) {
        traps.push({ type: 'GAMBLING', severity: 'high', message: isVi ? 'CẢNH BÁO CỜ BẠC: Bạn đang vào lệnh không có SL/TP. Đây là hành vi tự sát tài khoản.' : 'GAMBLING WARNING: You are entering trades without SL/TP. This is account suicide.' });
    }

    return traps;
}

/**
 * Mô phỏng xác suất cháy túi (Ruin Probability) - Monte Carlo mini
 */
export function calculateRuinProbability(stats, drawdown, riskPerTrade = 0.01) {
    if (!stats || stats.totalTrades < 5) return 0;

    const winRate = stats.winRate / 100;
    const avgRR = stats.avgWin / (stats.avgLoss || 1);

    // Simple formula for Ruin Probability
    // P = ((1 - (A-1)/(A+1)) ^ capital_units) where A is advantage
    // Alternatively, a simplified local simulation
    let ruinCount = 0;
    const SIMULATIONS = 500;
    const STEPS = 50;

    for (let i = 0; i < SIMULATIONS; i++) {
        let balance = 1.0; // 100%
        for (let j = 0; j < STEPS; j++) {
            const isWin = Math.random() < winRate;
            if (isWin) balance += riskPerTrade * avgRR;
            else balance -= riskPerTrade;

            if (balance <= 0.5) { // Ruin defined as 50% drawdown
                ruinCount++;
                break;
            }
        }
    }

    return (ruinCount / SIMULATIONS) * 100;
}

/**
 * KELLY CRITERION - Tối ưu hóa size lệnh
 */
export function calculateKelly(stats) {
    if (!stats || stats.winRate === 0) return 0;
    const b = stats.avgWin / (stats.avgLoss || 1); // Odds
    const p = stats.winRate / 100;
    const q = 1 - p;

    // K = (bp - q) / b
    const kelly = (b * p - q) / b;
    return Math.max(0, kelly * 0.2); // Conservative 1/5 Kelly
}

/**
 * Phát hiện Overtrading (giao dịch quá nhiều)
 */
export function detectOvertrading(trades, config = {}) {
    const { maxTradesPerDay = 10, maxDailyLossPercent = 5, accountBalance = 1000, language = 'vi' } = config;
    const isVi = language === 'vi';

    const today = new Date().toDateString();
    const todayTrades = trades.filter(t => new Date(t.date).toDateString() === today);
    const todayPnl = todayTrades.reduce((sum, t) => sum + parseFloat(t.pnl || 0), 0);
    const dailyLossPercent = Math.abs(Math.min(0, todayPnl) / accountBalance * 100);

    const warnings = [];
    let level = 'low';

    if (todayTrades.length >= maxTradesPerDay) {
        warnings.push({ type: 'OVERTRADING', message: isVi ? `Đã vào ${todayTrades.length} lệnh hôm nay (giới hạn: ${maxTradesPerDay})` : `Entered ${todayTrades.length} trades today (limit: ${maxTradesPerDay})` });
        level = 'medium';
    }

    if (dailyLossPercent >= maxDailyLossPercent) {
        warnings.push({ type: 'MAX_LOSS', message: isVi ? `Đã lỗ ${dailyLossPercent.toFixed(1)}% tài khoản hôm nay` : `Lost ${dailyLossPercent.toFixed(1)}% of account today` });
        level = 'high';
    }

    return {
        level,
        warnings,
        todayStats: {
            trades: todayTrades.length,
            pnl: todayPnl,
            lossPercent: dailyLossPercent
        }
    };
}

/**
 * Phân tích theo khung giờ
 */
export function analyzeByHour(trades) {
    const hourStats = {};

    for (const trade of trades) {
        const hour = new Date(trade.date).getHours();
        if (!hourStats[hour]) {
            hourStats[hour] = { wins: 0, losses: 0, total: 0, pnl: 0 };
        }
        hourStats[hour].total++;
        hourStats[hour].pnl += parseFloat(trade.pnl || 0);
        if (parseFloat(trade.pnl) > 0) hourStats[hour].wins++;
        else if (parseFloat(trade.pnl) < 0) hourStats[hour].losses++;
    }

    const hourlyData = Object.entries(hourStats).map(([hour, stat]) => ({
        hour: parseInt(hour),
        winRate: stat.total > 0 ? (stat.wins / stat.total) * 100 : 0,
        trades: stat.total,
        pnl: stat.pnl
    }));

    const bestHours = hourlyData.filter(h => h.winRate >= 60 && h.trades >= 3).sort((a, b) => b.winRate - a.winRate).slice(0, 3);
    const worstHours = hourlyData.filter(h => h.winRate <= 40 && h.trades >= 3).sort((a, b) => a.winRate - b.winRate).slice(0, 3);

    return { hourlyData, bestHours, worstHours };
}

/**
 * Phân tích theo ngày trong tuần
 */
export function analyzeByDayOfWeek(trades) {
    const DAYS_VI = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
    const dayStats = Array(7).fill(null).map(() => ({ wins: 0, losses: 0, total: 0, pnl: 0 }));

    for (const trade of trades) {
        const day = new Date(trade.date).getDay();
        dayStats[day].total++;
        dayStats[day].pnl += parseFloat(trade.pnl || 0);
        if (parseFloat(trade.pnl) > 0) dayStats[day].wins++;
        else if (parseFloat(trade.pnl) < 0) dayStats[day].losses++;
    }

    return dayStats.map((stat, idx) => ({
        day: idx,
        dayName: DAYS_VI[idx],
        winRate: stat.total > 0 ? (stat.wins / stat.total) * 100 : 0,
        trades: stat.total,
        pnl: stat.pnl
    }));
}

/**
 * Phân tích theo đòn bẩy
 */
export function analyzeByLeverage(trades) {
    const ranges = [
        { name: '1-5x', min: 1, max: 5 },
        { name: '6-10x', min: 6, max: 10 },
        { name: '11-20x', min: 11, max: 20 },
        { name: '21-50x', min: 21, max: 50 },
        { name: '50x+', min: 51, max: 1000 }
    ];

    const stats = ranges.map(range => {
        const rTrades = trades.filter(t => t.leverage >= range.min && t.leverage <= range.max);
        const wins = rTrades.filter(t => parseFloat(t.pnl) > 0);
        return {
            range: range.name,
            total: rTrades.length,
            winRate: rTrades.length > 0 ? (wins.length / rTrades.length) * 100 : 0,
            pnl: rTrades.reduce((s, t) => s + parseFloat(t.pnl || 0), 0)
        };
    }).filter(s => s.total > 0);

    return stats;
}

/**
 * Phân tích theo khối lượng (Volume)
 */
export function analyzeByVolume(trades) {
    if (trades.length < 5) return [];

    // Sort volumes to find quartiles or ranges
    const volumes = trades.map(t => Math.abs(parseFloat(t.volume || 0))).sort((a, b) => a - b);
    const min = volumes[0];
    const max = volumes[volumes.length - 1];
    const mid = volumes[Math.floor(volumes.length / 2)];

    const stats = [
        { name: 'Low Vol', filter: (v) => v <= mid },
        { name: 'High Vol', filter: (v) => v > mid }
    ].map(range => {
        const rTrades = trades.filter(t => range.filter(Math.abs(parseFloat(t.volume || 0))));
        const wins = rTrades.filter(t => parseFloat(t.pnl) > 0);
        return {
            range: range.name,
            total: rTrades.length,
            winRate: rTrades.length > 0 ? (wins.length / rTrades.length) * 100 : 0,
            pnl: rTrades.reduce((s, t) => s + parseFloat(t.pnl || 0), 0)
        };
    });

    return stats;
}

/**
 * Phân tích theo cảm xúc (Emotion)
 */
export function analyzeByEmotion(trades) {
    const emotions = {};

    for (const trade of trades) {
        const emotion = trade.emotion || 'unlabeled';
        if (!emotions[emotion]) {
            emotions[emotion] = { wins: 0, total: 0, pnl: 0 };
        }
        emotions[emotion].total++;
        emotions[emotion].pnl += parseFloat(trade.pnl || 0);
        if (parseFloat(trade.pnl) > 0) emotions[emotion].wins++;
    }

    return Object.entries(emotions).map(([name, stat]) => ({
        emotion: name,
        winRate: (stat.wins / stat.total) * 100,
        total: stat.total,
        pnl: stat.pnl
    })).sort((a, b) => b.winRate - a.winRate);
}

/**
 * Phân tích tương quan hình ảnh (Images)
 */
export function analyzeByImages(trades) {
    const withImages = trades.filter(t => t.images && t.images.length > 0);
    const withoutImages = trades.filter(t => !t.images || t.images.length === 0);

    const getStats = (group) => {
        const wins = group.filter(t => parseFloat(t.pnl) > 0);
        return {
            total: group.length,
            winRate: group.length > 0 ? (wins.length / group.length) * 100 : 0,
            pnl: group.reduce((s, t) => s + parseFloat(t.pnl || 0), 0)
        };
    };

    return {
        withImages: getStats(withImages),
        withoutImages: getStats(withoutImages)
    };
}

// ============== ADVICE GENERATION ==============

/**
 * Sinh lời khuyên dựa trên phân tích
 */
export function generateAdvice(analysis, language = 'vi') {
    const advice = [];
    const isVi = language === 'vi';

    // Win Rate Advice
    if (analysis.coreStats) {
        const wr = analysis.coreStats.winRate;
        if (wr < 40) {
            advice.push({
                type: 'critical',
                title: isVi ? 'Win Rate quá thấp' : 'Win Rate too low',
                message: isVi
                    ? `Win Rate chỉ ${wr.toFixed(1)}%. Cần xem lại chiến lược entry và quản lý vị thế.`
                    : `Win Rate is only ${wr.toFixed(1)}%. Review your entry strategy and position management.`
            });
        } else if (wr >= 60) {
            advice.push({
                type: 'success',
                title: isVi ? 'Win Rate tốt' : 'Good Win Rate',
                message: isVi
                    ? `Win Rate ${wr.toFixed(1)}% là rất tốt. Hãy duy trì kỷ luật!`
                    : `Win Rate of ${wr.toFixed(1)}% is excellent. Maintain your discipline!`
            });
        }
    }

    // Drawdown Advice
    if (analysis.drawdown && analysis.drawdown.maxDrawdownPercent > 20) {
        advice.push({
            type: 'warning',
            title: isVi ? 'Drawdown cao' : 'High Drawdown',
            message: isVi
                ? `Max Drawdown ${analysis.drawdown.maxDrawdownPercent.toFixed(1)}% là đáng lo ngại. Giảm size hoặc nghỉ ngơi.`
                : `Max Drawdown of ${analysis.drawdown.maxDrawdownPercent.toFixed(1)}% is concerning. Reduce size or take a break.`
        });
    }

    // Loss Streak Advice
    if (analysis.lossStreaks && analysis.lossStreaks.currentLossStreak >= 3) {
        advice.push({
            type: 'critical',
            title: isVi ? 'Đang thua liên tiếp' : 'On a Losing Streak',
            message: isVi
                ? `Bạn đang thua ${analysis.lossStreaks.currentLossStreak} lệnh liên tiếp. Nên dừng lại và phân tích lại.`
                : `You are on a ${analysis.lossStreaks.currentLossStreak}-trade losing streak. Stop and re-analyze.`
        });
    }

    // Best/Worst Hours Advice
    if (analysis.hourlyAnalysis) {
        if (analysis.hourlyAnalysis.bestHours.length > 0) {
            const best = analysis.hourlyAnalysis.bestHours[0];
            advice.push({
                type: 'info',
                title: isVi ? 'Khung giờ tốt nhất' : 'Best Trading Hours',
                message: isVi
                    ? `Bạn trade tốt nhất lúc ${best.hour}:00 (WR: ${best.winRate.toFixed(0)}%). Tập trung vào khung giờ này.`
                    : `You trade best at ${best.hour}:00 (WR: ${best.winRate.toFixed(0)}%). Focus on this time.`
            });
        }
        if (analysis.hourlyAnalysis.worstHours.length > 0) {
            const worst = analysis.hourlyAnalysis.worstHours[0];
            advice.push({
                type: 'warning',
                title: isVi ? 'Khung giờ nên tránh' : 'Hours to Avoid',
                message: isVi
                    ? `Tránh trade lúc ${worst.hour}:00 (WR: ${worst.winRate.toFixed(0)}%).`
                    : `Avoid trading at ${worst.hour}:00 (WR: ${worst.winRate.toFixed(0)}%).`
            });
        }
    }

    // Overtrading Advice
    if (analysis.overtrading && analysis.overtrading.level !== 'low') {
        for (const w of analysis.overtrading.warnings) {
            advice.push({
                type: analysis.overtrading.level === 'high' ? 'critical' : 'warning',
                title: isVi ? 'Cảnh báo Overtrading' : 'Overtrading Warning',
                message: w.message
            });
        }
    }

    // Emotion Advice
    if (analysis.emotionAnalysis && analysis.emotionAnalysis.length > 0) {
        const best = analysis.emotionAnalysis[0];
        if (best.total >= 3 && best.winRate >= 60 && best.emotion !== 'unlabeled') {
            advice.push({
                type: 'success',
                title: isVi ? 'Sức mạnh tinh thần' : 'Psychological Edge',
                message: isVi
                    ? `Khi bạn cảm thấy "${best.emotion}", tỷ lệ thắng lên tới ${best.winRate.toFixed(0)}%. Hãy giữ vững tâm thế này!`
                    : `When feeling "${best.emotion}", your win rate is ${best.winRate.toFixed(0)}%. Maintain this mindset!`
            });
        }

        const worst = [...analysis.emotionAnalysis].sort((a, b) => a.winRate - b.winRate)[0];
        if (worst.total >= 3 && worst.winRate <= 40 && worst.emotion !== 'unlabeled') {
            advice.push({
                type: 'critical',
                title: isVi ? 'Cảnh báo cảm xúc' : 'Emotional Risk',
                message: isVi
                    ? `Thận trọng khi thấy "${worst.emotion}" (WR: ${worst.winRate.toFixed(0)}%). Nên tạm nghỉ để lấy lại cân bằng.`
                    : `Be careful when feeling "${worst.emotion}" (WR: ${worst.winRate.toFixed(0)}%). Consider a break.`
            });
        }
    }

    // Leverage Advice
    if (analysis.leverageAnalysis && analysis.leverageAnalysis.length > 0) {
        const highLev = analysis.leverageAnalysis.find(l => parseInt(l.range) > 20);
        if (highLev && highLev.winRate < 40 && highLev.total >= 3) {
            advice.push({
                type: 'warning',
                title: isVi ? 'Rủi ro đòn bẩy' : 'Leverage Risk',
                message: isVi
                    ? `Đòn bẩy cao (>20x) đang làm giảm hiệu suất (WR: ${highLev.winRate.toFixed(0)}%). Hãy hạ đòn bẩy để sống sót lâu hơn.`
                    : `High leverage (>20x) is hurting performance (WR: ${highLev.winRate.toFixed(0)}%). Lower leverage to survive.`
            });
        }
    }

    // Image Correlation Advice
    if (analysis.imageAnalysis && analysis.imageAnalysis.withImages.total >= 3) {
        const imgWr = analysis.imageAnalysis.withImages.winRate;
        const noImgWr = analysis.imageAnalysis.withoutImages.winRate;
        if (imgWr > noImgWr + 10) {
            advice.push({
                type: 'info',
                title: isVi ? 'Giá trị của Nhật ký hình ảnh' : 'Value of Visual Journaling',
                message: isVi
                    ? `Các lệnh có ảnh minh họa có WR cao hơn ${(imgWr - noImgWr).toFixed(0)}%. Việc chụp ảnh giúp bạn phân tích kỹ hơn.`
                    : `Trades with images have ${(imgWr - noImgWr).toFixed(0)}% higher WR. Visual journaling improves analysis.`
            });
        }
    }

    return advice;
}

// ============== MAIN ANALYSIS FUNCTION ==============

/**
 * Phân tích toàn diện - Entry point chính
 */
export function analyzeRisk(trades, config = {}) {
    const { language = 'vi', accountBalance = 1000 } = config;

    if (!trades || trades.length === 0) {
        return {
            success: false,
            message: language === 'vi' ? 'Chưa có dữ liệu giao dịch' : 'No trade data available'
        };
    }

    const futuresTrades = trades.filter(t => t.type === 'FUTURES' || t.type === 'SWAP');

    const analysis = {
        coreStats: calculateCoreStats(futuresTrades, config),
        drawdown: calculateDrawdown(futuresTrades, accountBalance, config),
        lossStreaks: calculateLossStreaks(futuresTrades), // Streak logic relies on raw P/L direction usually, but could be refined. For now keeping raw.
        overtrading: detectOvertrading(futuresTrades, { accountBalance, language }),
        hourlyAnalysis: analyzeByHour(futuresTrades),
        dayOfWeekAnalysis: analyzeByDayOfWeek(futuresTrades),
        leverageAnalysis: analyzeByLeverage(futuresTrades),
        volumeAnalysis: analyzeByVolume(futuresTrades),
        emotionAnalysis: analyzeByEmotion(futuresTrades),
        imageAnalysis: analyzeByImages(futuresTrades),
        psychology: detectPsychologicalTraps(futuresTrades, { accountBalance, language })
    };

    // Calculate advanced metrics
    analysis.ruinProb = calculateRuinProbability(analysis.coreStats, analysis.drawdown);
    analysis.kelly = calculateKelly(analysis.coreStats);

    const advice = generateAdvice(analysis, language);

    return {
        success: true,
        analysis,
        advice,
        summary: formatSummary(analysis, language)
    };
}

/**
 * Format summary text
 */
function formatSummary(analysis, language) {
    const isVi = language === 'vi';
    const stats = analysis.coreStats;

    if (!stats) return isVi ? 'Không đủ dữ liệu để phân tích.' : 'Insufficient data for analysis.';

    const lines = [];

    lines.push(isVi
        ? `📊 Tổng quan: ${stats.totalTrades} lệnh | Win Rate: ${stats.winRate.toFixed(1)}% | PnL: $${stats.totalPnl.toFixed(2)}`
        : `📊 Overview: ${stats.totalTrades} trades | Win Rate: ${stats.winRate.toFixed(1)}% | PnL: $${stats.totalPnl.toFixed(2)}`
    );

    if (stats.profitFactor !== Infinity) {
        lines.push(isVi
            ? `💰 Profit Factor: ${stats.profitFactor.toFixed(2)} | Expectancy: $${stats.expectancy.toFixed(2)}/lệnh`
            : `💰 Profit Factor: ${stats.profitFactor.toFixed(2)} | Expectancy: $${stats.expectancy.toFixed(2)}/trade`
        );
    }

    if (analysis.drawdown) {
        lines.push(isVi
            ? `📉 Max Drawdown: ${analysis.drawdown.maxDrawdownPercent.toFixed(1)}%`
            : `📉 Max Drawdown: ${analysis.drawdown.maxDrawdownPercent.toFixed(1)}%`
        );
    }

    if (analysis.lossStreaks && analysis.lossStreaks.maxLossStreak > 0) {
        lines.push(isVi
            ? `🔥 Chuỗi thua dài nhất: ${analysis.lossStreaks.maxLossStreak} lệnh`
            : `🔥 Longest Loss Streak: ${analysis.lossStreaks.maxLossStreak} trades`
        );
    }

    return lines.join('\n');
}

export default {
    analyzeRisk,
    calculateCoreStats,
    calculateDrawdown,
    calculateLossStreaks,
    detectPsychologicalTraps,
    detectOvertrading,
    analyzeByHour,
    analyzeByDayOfWeek,
    generateAdvice
};
