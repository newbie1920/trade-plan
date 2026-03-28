/**
 * sessionManager.js - Trading Session Intelligence
 * Part of THE WISE PROPHET ENGINE v25.0
 * 
 * Manages the lifecycle of a trading session.
 * Tracks performance, psychology, and enforces risk limits.
 */

import { store } from '../store';
import { notificationStore } from '../notificationStore';

const SESSION_KEY = 'ai_current_session';
const SESSION_HISTORY_KEY = 'ai_session_history';

const DEFAULT_SESSION = {
    id: null,
    startTime: null,
    endTime: null,
    status: 'INACTIVE',
    trades: [],
    pnl: 0,
    winRate: 0,
    maxDrawdown: 0,
    consecutiveLosses: 0,
    mood: 'NEUTRAL',
    stopRecommended: false,
    reason: null,
    // v25.0 Additions
    profitTarget: 100, // Default $100
    lossLimit: -50,    // Default -$50
    sessionFocus: 'DISCIPLINE'
};

const SESSION_MANAGER = {
    /** Get current session from store or memory */
    getCurrent: async () => {
        return await store.get(SESSION_KEY, { ...DEFAULT_SESSION });
    },

    /** Start a new session with optional targets */
    start: async (targets = {}) => {
        const current = await SESSION_MANAGER.getCurrent();
        if (current.status === 'ACTIVE') return current;

        const newSession = {
            ...DEFAULT_SESSION,
            ...targets,
            id: Date.now(),
            startTime: new Date().toISOString(),
            status: 'ACTIVE'
        };

        await store.set(SESSION_KEY, newSession);
        notificationStore.add({
            title: 'AI Trading Session Active',
            message: `Goals: Target +$${newSession.profitTarget}, Limit $${newSession.lossLimit}. Stay disciplined!`,
            category: 'system'
        });
        return newSession;
    },

    /** End the current session and archive it */
    stop: async () => {
        const current = await SESSION_MANAGER.getCurrent();
        if (current.status !== 'ACTIVE') return null;

        current.status = 'COMPLETED';
        current.endTime = new Date().toISOString();

        // Archive
        const history = await store.get(SESSION_HISTORY_KEY, []);
        history.unshift(current);
        await store.set(SESSION_HISTORY_KEY, history.slice(0, 50));

        // Reset current
        await store.set(SESSION_KEY, { ...DEFAULT_SESSION });

        notificationStore.add({
            title: 'Session Archived',
            message: `Outcome: ${current.pnl >= 0 ? 'PROFIT' : 'LOSS'} of $${current.pnl.toFixed(2)}. ${current.trades.length} trades recorded.`,
            category: 'report'
        });

        return current;
    },

    /** Update session with new trade data */
    updateWithTrade: async (trade) => {
        const current = await SESSION_MANAGER.getCurrent();
        if (current.status !== 'ACTIVE') return null;

        current.trades.push(trade);

        // Calculate stats
        const pnls = current.trades.map(t => parseFloat(t.pnl) || 0);
        current.pnl = pnls.reduce((s, p) => s + p, 0);

        const wins = pnls.filter(p => p > 0).length;
        current.winRate = (wins / current.trades.length) * 100;

        // Consecutive losses
        if ((parseFloat(trade.pnl) || 0) < 0) {
            current.consecutiveLosses++;
        } else {
            current.consecutiveLosses = 0;
        }

        // --- ENHANCED RISK LOGIC v25.0 ---

        // 1. Profit Target Check
        if (current.pnl >= current.profitTarget) {
            current.stopRecommended = true;
            current.reason = `TARGET REACHED: You hit your goal of +$${current.profitTarget}. Consider locking in gains and ending the session.`;
        }
        // 2. Max Loss Limit Check
        else if (current.pnl <= current.lossLimit) {
            current.stopRecommended = true;
            current.reason = `STOP LIMIT HIT: Session loss of $${current.pnl.toFixed(2)} exceeds your -$${Math.abs(current.lossLimit)} limit. STOP IMMEDIATELY.`;
        }
        // 3. Streak Protection
        else if (current.consecutiveLosses >= 3) {
            current.stopRecommended = true;
            current.reason = '3 CONSECUTIVE LOSSES: Psychological fatigue detected. Take a 30-minute break.';
        }
        // 4. Overtrading Fatigue
        else if (current.trades.length >= 10) {
            current.stopRecommended = true;
            current.reason = 'VOLUME ALERT: 10+ trades in one session. Focus is likely dropping. Review your A+ setups only.';
        }

        if (current.stopRecommended) {
            notificationStore.addAlert({
                title: 'AI RISK INTERVENTION',
                message: current.reason,
                severity: current.pnl <= current.lossLimit ? 'critical' : 'warning'
            });
        }

        await store.set(SESSION_KEY, current);
        return current;
    }
};

export default SESSION_MANAGER;
