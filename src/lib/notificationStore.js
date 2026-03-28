import { store } from './store';

class NotificationStore {
    constructor() {
        this.listeners = [];
        this.state = {
            notifications: [],
            unreadCount: 0,
            hasCritical: false,
            advice: null // { type, title, message, tips, actionLabel }
        };
        this.MAX_NOTIFICATIONS = 50;
    }

    // Subscribe to changes
    subscribe(listener) {
        this.listeners.push(listener);
        listener(this.state);
        return () => {
            this.listeners = this.listeners.filter(l => l !== listener);
        };
    }

    notify() {
        this.listeners.forEach(l => l(this.state));
    }

    async init() {
        const saved = await store.get('notifications', []);
        this.state.notifications = saved;
        this.updateStats();
        this.notify();
    }

    async add(notification) {
        const newNotif = {
            id: Date.now(),
            timestamp: new Date().toISOString(),
            read: false,
            category: 'system', // default category
            ...notification
        };

        this.state.notifications = [newNotif, ...this.state.notifications].slice(0, this.MAX_NOTIFICATIONS);
        this.updateStats();
        this.notify();

        await this.persist();

        // Dispatch event for toast container (UI only)
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('show-toast', { detail: newNotif }));
        }
    }

    async addReport(report) {
        const { title, summary, stats, type = 'info' } = report;
        await this.add({
            type,
            category: 'report',
            message: title,
            description: summary,
            stats,
            persistent: true
        });
    }

    async addAlert(alert) {
        const { title, message, severity = 'warning' } = alert;
        await this.add({
            type: severity === 'critical' ? 'critical' : severity,
            category: 'alert',
            message: title,
            description: message,
            persistent: true
        });
    }

    async markAsRead(id) {
        if (id === 'all') {
            this.state.notifications = this.state.notifications.map(n => ({ ...n, read: true }));
        } else {
            this.state.notifications = this.state.notifications.map(n =>
                n.id === id ? { ...n, read: true } : n
            );
        }
        this.updateStats();
        this.notify();
        await this.persist();
    }

    async remove(id) {
        if (id === 'all') {
            this.state.notifications = [];
        } else {
            this.state.notifications = this.state.notifications.filter(n => n.id !== id);
        }
        this.updateStats();
        this.notify();
        await this.persist();
    }

    updateStats() {
        this.state.unreadCount = this.state.notifications.filter(n => !n.read).length;
        this.state.hasCritical = this.state.notifications.some(n => n.type === 'critical' && !n.read);
    }

    showAdvice(advice) {
        this.state.advice = advice;
        this.notify();

        // Dispatch event for components listening outside the store subscription
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('show-advice', { detail: advice }));
        }
    }

    clearAdvice() {
        this.state.advice = null;
        this.notify();
    }

    async persist() {
        await store.set('notifications', this.state.notifications);
    }
}

export const notificationStore = new NotificationStore();
