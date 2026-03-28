/**
 * Telegram Bot Service for notifications
 */

const TELEGRAM_API = 'https://api.telegram.org/bot';

export const telegramService = {
    /**
     * Send a message via Telegram Bot
     */
    async sendMessage(botToken, chatId, text, parseMode = 'HTML') {
        if (!botToken || !chatId) {
            return { success: false, message: 'Chưa cấu hình Bot Token hoặc Chat ID' };
        }

        try {
            const response = await fetch(`${TELEGRAM_API}${botToken}/sendMessage`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    chat_id: chatId,
                    text,
                    parse_mode: parseMode
                })
            });

            const data = await response.json();

            if (data.ok) {
                return { success: true, message: 'Đã gửi thông báo!' };
            } else {
                return { success: false, message: data.description || 'Lỗi không xác định' };
            }
        } catch (error) {
            console.error('Telegram send error:', error);
            return { success: false, message: error.message };
        }
    },

    /**
     * Send test connection message
     */
    async testConnection(botToken, chatId) {
        const text = `🔔 <b>Trading Journal</b>\n\n✅ Kết nối thành công!\n\n<i>Thiết bị của bạn đã được liên kết với bot.</i>`;
        return this.sendMessage(botToken, chatId, text);
    },

    /**
     * Send daily report
     */
    async sendDailyReport(botToken, chatId, stats) {
        const {
            totalPnl = 0,
            winRate = 0,
            totalTrades = 0,
            winTrades = 0,
            lossTrades = 0,
            date = new Date().toLocaleDateString('vi-VN')
        } = stats;

        const pnlEmoji = totalPnl >= 0 ? '🟢' : '🔴';
        const pnlSign = totalPnl >= 0 ? '+' : '';

        const text = `
📊 <b>Báo cáo ngày ${date}</b>

${pnlEmoji} <b>PnL:</b> ${pnlSign}$${totalPnl.toFixed(2)}
📈 <b>Win Rate:</b> ${winRate.toFixed(1)}%
🎯 <b>Số lệnh:</b> ${totalTrades} (${winTrades}W / ${lossTrades}L)

<i>— Trading Journal</i>
        `.trim();

        return this.sendMessage(botToken, chatId, text);
    },

    /**
     * Send drawdown alert
     */
    async sendDrawdownAlert(botToken, chatId, drawdown, threshold) {
        const text = `
⚠️ <b>CẢNH BÁO DRAWDOWN</b>

🔻 Drawdown hiện tại: <b>${drawdown.toFixed(1)}%</b>
📉 Vượt ngưỡng cảnh báo: ${threshold}%

💡 <i>Hãy xem xét giảm size hoặc nghỉ ngơi.</i>

<i>— Trading Journal</i>
        `.trim();

        return this.sendMessage(botToken, chatId, text);
    },

    /**
     * Send trade notification
     */
    async sendTradeNotification(botToken, chatId, trade) {
        const { symbol, side, pnl, type } = trade;
        const pnlEmoji = pnl >= 0 ? '🟢' : '🔴';
        const sideEmoji = side === 'buy' ? '📗' : '📕';
        const pnlSign = pnl >= 0 ? '+' : '';

        const text = `
${pnlEmoji} <b>Trade Closed</b>

${sideEmoji} <b>${symbol}</b> (${type})
💰 <b>PnL:</b> ${pnlSign}$${parseFloat(pnl).toFixed(2)}

<i>— Trading Journal</i>
        `.trim();

        return this.sendMessage(botToken, chatId, text);
    },

    /**
     * Detect current trading session
     */
    _getSession() {
        const now = new Date();
        const utcHour = now.getUTCHours();
        if (utcHour >= 0 && utcHour < 7) return 'Á';       // Asia
        if (utcHour >= 7 && utcHour < 13) return 'Âu';      // Europe
        if (utcHour >= 13 && utcHour < 21) return 'Mỹ';     // US
        return 'Á';                                           // Late night = Asia
    },

    /**
     * Format price for display
     */
    _fmtPrice(price) {
        if (price == null || isNaN(price)) return 'N/A';
        return price.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 8 });
    },

    /**
     * Format the AI Plan text for Telegram
     */
    _formatPlanText(plan) {
        const {
            asset, tradeBias, entryPrice, slPrice, tpPrice,
            planStyle, alignmentScore, action, conviction,
            psychology, steps, marketContext
        } = plan;

        const isBull = tradeBias === 'BULLISH';
        const biasEmoji = isBull ? '🟢' : (tradeBias === 'BEARISH' ? '🔴' : '⏳');
        const biasLabel = isBull ? 'LONG' : (tradeBias === 'BEARISH' ? 'SHORT' : 'NEUTRAL');
        const styleText = planStyle === 'SCALP' ? 'SCALP' : 'SWING';
        const session = this._getSession();

        // Prices
        const entry = action?.price || entryPrice;
        const sl1 = action?.sl1 || slPrice;
        const sl2 = action?.sl2;
        const tp1 = action?.tp || tpPrice;
        const tp2 = action?.tp2;
        const projections = plan.projections || action?.projections;

        // R:R
        const slDist = Math.abs(entry - sl1);
        const tpDist = Math.abs(tp1 - entry);
        const rr = slDist > 0 ? (tpDist / slDist).toFixed(1) : 'N/A';

        // Volume & Leverage
        const leverage = action?.smartSettings?.leverage || action?.leverage || 20;
        let volumeText = '';
        if (action?.fixedLot) {
            volumeText = `${action.fixedLot} Lot`;
        } else if (action?.marginUSDT) {
            volumeText = `${action.marginUSDT} USDT`;
        } else if (action?.riskPercent) {
            volumeText = `${(action.riskPercent * 100).toFixed(1)}% Risk`;
        } else {
            volumeText = 'N/A';
        }

        // Conviction / Score
        const convictionLabel = conviction?.action?.type || '';
        const score = alignmentScore ?? 0;
        const scoreLevel = score > 70 ? 'STRONG' : (score > 50 ? 'MODERATE' : (score > 30 ? 'UNCLEAR' : 'WEAK'));

        // Strategy from conviction or steps
        const strategies = [];
        if (conviction?.topFactors) {
            conviction.topFactors.slice(0, 2).forEach(f => strategies.push(f));
        } else if (steps && steps.length > 1) {
            strategies.push(steps[1]?.title || '');
        }
        const strategyText = strategies.length > 0 ? strategies.join(', ') : (isBull ? 'OB + FVG' : 'Supply + BOS');

        // PnL projections
        const fmtPnl = (val) => {
            if (val == null || isNaN(val)) return 'N/A';
            const sign = val >= 0 ? '+' : '';
            return `${sign}$${val.toFixed(2)}`;
        };
        const tp1Pnl = projections?.tp1?.pnlTP;
        const tp2Pnl = projections?.tp2?.pnlTP;
        const sl1Pnl = projections?.sl1?.pnlSL;

        // SL/TP percentage from entry
        const pctFromEntry = (target) => {
            if (!target || !entry || entry === 0) return '0.00';
            return ((Math.abs(target - entry) / entry) * 100).toFixed(2);
        };

        // Build message
        let t = '';
        t += `🔮 <b>Tín Hiệu ${asset} (${styleText})</b> [Phiên ${session}]\n`;
        t += `${biasEmoji} <b>${biasLabel}</b>\n\n`;

        t += `💪 Sức mạnh: <b>${score.toFixed(0)}</b> (${scoreLevel})\n`;
        t += `Chiến lược: <b>${strategyText}</b>\n`;
        if (convictionLabel) t += `🧠 Quyết định: <b>${convictionLabel}</b>\n\n`;

        t += `📍 <b>Entry:</b> $${this._fmtPrice(entry)}\n`;
        t += `🛑 <b>SL (Cấu trúc):</b> $${this._fmtPrice(sl1)} (${pctFromEntry(sl1)}%)`;
        if (sl1Pnl != null) t += ` Lỗ: ${fmtPnl(sl1Pnl)}`;
        t += `\n`;

        t += `✅ <b>TP1 (Mục tiêu):</b> $${this._fmtPrice(tp1)} (${pctFromEntry(tp1)}%)`;
        if (tp1Pnl != null) t += ` Lãi: ${fmtPnl(tp1Pnl)}`;
        t += `\n`;

        if (tp2 && tp2 !== tp1) {
            t += `✅ <b>TP2 (Kỳ vọng):</b> $${this._fmtPrice(tp2)} (${pctFromEntry(tp2)}%)`;
            if (tp2Pnl != null) t += ` Lãi: ${fmtPnl(tp2Pnl)}`;
            t += `\n`;
        }
        t += `⚖️ <b>R:R:</b> 1:${rr}\n`;
        t += `💰 <b>Vốn:</b> ${volumeText} | <b>Đòn bẩy:</b> ${leverage}x\n\n`;

        // Warnings (trimmed if needed)
        const warnings = [];
        if (psychology?.warnings?.length > 0) {
            warnings.push(psychology.warnings[0].message?.vi || psychology.warnings[0].message || '');
        }
        if (marketContext?.isInBadZone) {
            warnings.push(`⚠️ Vùng ${isBull ? 'PREMIUM (đắt)' : 'DISCOUNT (rẻ)'}.`);
        }
        if (warnings.length > 0) {
            t += `<i>⚠ ${warnings.join(' ')}</i>\n\n`;
        }

        // Single Link
        t += `🔗 <a href="https://trading-journal-9fa47.web.app">Trade Web</a> | <i>Trading Journal AI v28.0</i>`;

        return t;
    },

    /**
     * Send AI Trading Plan
     */
    async sendAIPlan(botToken, chatId, plan) {
        const text = this._formatPlanText(plan);
        return this.sendMessage(botToken, chatId, text);
    },

    /**
     * Send Photo via Telegram Bot
     */
    async sendPhoto(botToken, chatId, photoUrl, caption = '') {
        if (!botToken || !chatId) {
            return { success: false, message: 'Chưa cấu hình Bot Token hoặc Chat ID' };
        }

        // Handle Long Caption (Telegram Limit: 1024 chars)
        if (caption.length > 1000) {
            console.warn('[Telegram] Caption too long, splitting image and text...');
            // 1. Send Photo Only
            await this.sendPhoto(botToken, chatId, photoUrl, '');
            // 2. Send Text Separately
            return await this.sendMessage(botToken, chatId, caption);
        }

        try {
            const response = await fetch(`${TELEGRAM_API}${botToken}/sendPhoto`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    chat_id: chatId,
                    photo: photoUrl,
                    caption: caption,
                    parse_mode: 'HTML'
                })
            });

            const data = await response.json();

            if (data.ok) {
                return { success: true, message: 'Đã gửi kèo!' };
            } else {
                return { success: false, message: data.description || 'Lỗi không xác định' };
            }
        } catch (error) {
            console.error('Telegram sendPhoto error:', error);
            return { success: false, message: error.message };
        }
    },

    /**
     * Get TradingView Chart Image URL
     */
    getTradingViewChartImage(asset) {
        const symbol = asset.replace('USDT', '').replace('USD', '');
        return `https://s3-symbol-logo.tradingview.com/crypto/XTVC${symbol.toUpperCase()}.png`;
    },

    /**
     * Get TradingView Chart Link
     */
    getTradingViewChartLink(asset) {
        return `https://www.tradingview.com/chart/?symbol=BINANCE:${asset}`;
    },

    /**
     * Send Photo Buffer via Telegram Bot (Multipart)
     */
    async sendPhotoBuffer(botToken, chatId, photoBlob, caption = '') {
        if (!botToken || !chatId) return { success: false, message: 'Missing Token/ID' };

        // Handle Long Caption
        if (caption.length > 1000) {
            console.warn('[Telegram] Caption too long for snapshot, splitting...');
            await this.sendPhotoBuffer(botToken, chatId, photoBlob, '');
            return await this.sendMessage(botToken, chatId, caption);
        }

        try {
            const formData = new FormData();
            formData.append('chat_id', chatId);
            formData.append('photo', photoBlob, 'chart.png');
            formData.append('caption', caption);
            formData.append('parse_mode', 'HTML');

            const response = await fetch(`${TELEGRAM_API}${botToken}/sendPhoto`, {
                method: 'POST',
                body: formData
            });

            const data = await response.json();
            if (data.ok) return { success: true, message: 'Đã gửi snapshot chart!' };
            return { success: false, message: data.description || 'Lỗi gửi ảnh' };
        } catch (error) {
            console.error('Telegram sendPhotoBuffer error:', error);
            return { success: false, message: error.message };
        }
    },

    /**
     * Send AI Trading Plan with Chart Image
     */
    async sendAIPlanWithChart(botToken, chatId, plan) {
        // v28.8: User requested to disable chart images due to black screen issues.
        // Directly sending text-only plan.
        return this.sendAIPlan(botToken, chatId, plan);
    }
};

export default telegramService;
