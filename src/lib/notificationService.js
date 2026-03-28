import { notificationStore } from './notificationStore';
import { store } from './store';

/**
 * notificationService.js
 * Intelligence layer for generating meaningful trading reports and alerts.
 */
class NotificationService {
    constructor() {
        this.isInitialized = false;
    }

    init() {
        if (this.isInitialized) return;
        this.isInitialized = true;

        // Listen for trade updates to potentially trigger reports/alerts
        window.addEventListener('tradesUpdated', (e) => {
            this.handleTradeUpdate(e.detail);
        });

        // Periodic Check for reports (Once per day)
        this.schedulePeriodicChecks();

        console.log('🔔 Notification Service Intelligence initialized');
    }

    async handleTradeUpdate(detail) {
        const { count, provider } = detail;
        // Don't spam for every sync, but maybe alert if many new trades
        if (count > 5) {
            // Trigger a quick scan of today's performance
            await this.generateDailyPnLFeedback(false);
        }
    }

    async schedulePeriodicChecks() {
        // Run daily check at startup or periodically
        this.generateDailyPnLFeedback(true);

        // Every 4 hours check for overtrading if active
        setInterval(() => {
            this.generateDailyPnLFeedback(true);
        }, 1000 * 60 * 60 * 4);
    }

    /**
     * Generate a notification feedback for today's PnL
     * @param {boolean} silent If true, only adds to store if significant change
     */
    async generateDailyPnLFeedback(silent = false) {
        const appConfig = await store.get('appConfig', { activeProvider: 'okx', language: 'vi' });
        const isVi = appConfig.language === 'vi';
        const provider = appConfig.activeProvider || 'okx';
        const trades = await store.get(`trades_${provider}`, []);

        const today = new Date().toDateString();
        const todayTrades = trades.filter(t => new Date(t.date || t.timestamp).toDateString() === today);

        if (todayTrades.length === 0) return;

        const totalPnl = todayTrades.reduce((sum, t) => sum + parseFloat(t.pnl || 0), 0);
        const wins = todayTrades.filter(t => parseFloat(t.pnl) > 0).length;
        const losses = todayTrades.length - wins;

        const lastHash = await store.get('last_daily_report_hash');
        const currentHash = `${today}_${todayTrades.length}_${totalPnl.toFixed(2)}`;

        if (lastHash === currentHash && silent) return;

        const title = isVi ? `Báo cáo PnL Hôm nay` : `Daily PnL Report`;
        const summary = isVi
            ? `Tổng kết: ${totalPnl >= 0 ? '+' : ''}${totalPnl.toFixed(2)} USDT. Bạn đã thực hiện ${todayTrades.length} lệnh (${wins} Thắng, ${losses} Thua).`
            : `Total: ${totalPnl >= 0 ? '+' : ''}${totalPnl.toFixed(2)} USDT. You made ${todayTrades.length} trades (${wins} Win, ${losses} Loss).`;

        await notificationStore.addReport({
            title,
            summary,
            type: totalPnl >= 0 ? 'success' : 'warning',
            stats: { pnl: totalPnl, count: todayTrades.length }
        });

        await store.set('last_daily_report_hash', currentHash);
    }

    async sendOvertradingAlert(level, warnings, stats, isVi = true) {
        if (level === 'none') return;

        const title = isVi ? 'CẢNH BÁO OVERTRADING!' : 'OVERTRADING ALERT!';
        const message = isVi
            ? `Bạn đang ở trạng thái rủi ro ${level.toUpperCase()}. Lý do: ${warnings.join(', ')}. Hôm nay: ${stats.trades} lệnh, lỗ ${stats.lossPercent.toFixed(1)}%.`
            : `You are in ${level.toUpperCase()} risk state. Reasons: ${warnings.join(', ')}. Today: ${stats.trades} trades, loss ${stats.lossPercent.toFixed(1)}%.`;

        await notificationStore.addAlert({
            title,
            message,
            severity: level === 'high' ? 'critical' : 'warning'
        });
    }
}

export const notificationService = new NotificationService();
export default notificationService;
