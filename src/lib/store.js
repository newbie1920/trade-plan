// Store utility for Electron
const isElectron = () => {
    const available = window.electronAPI !== undefined;
    // console.log('isElectron check:', available, window.electronAPI);
    return available;
};

import { auth } from './firebase';
import { cloudSync } from './cloudSync';

export const store = {
    async get(key, defaultValue = null) {
        if (isElectron()) {
            const value = await window.electronAPI.store.get(key);
            return (value !== undefined && value !== null) ? value : defaultValue;
        } else {
            // Fallback to localStorage for web development
            const value = localStorage.getItem(key);
            return value ? JSON.parse(value) : defaultValue;
        }
    },

    async set(key, value) {
        // 1. Save locally first
        if (isElectron()) {
            await window.electronAPI.store.set(key, value);
        } else {
            localStorage.setItem(key, JSON.stringify(value));
        }

        // 2. Sync to cloud if logged in
        // keys to sync: trades, setups, plans, config
        // Exclude ephemeral UI state if any
        const SYNC_KEYS = ['trades', 'setups', 'plans', 'archived_ai_plans', 'assassin_evolution_config', 'assassin_evolution_population'];

        if (auth.currentUser && SYNC_KEYS.includes(key)) {
            // Fire and forget - don't await to keep UI snappy
            cloudSync.uploadData(auth.currentUser.uid, key, value).catch(err => {
                console.warn('Background cloud sync failed:', err);
            });
        }
    },

    async delete(key) {
        if (isElectron()) {
            await window.electronAPI.store.delete(key);
        } else {
            localStorage.removeItem(key);
        }
    },

    async clear() {
        if (isElectron()) {
            await window.electronAPI.store.clear();
        } else {
            localStorage.clear();
        }
    }
};

// Initialize default data structure
export const initializeStore = async () => {
    const apiConfig = await store.get('apiConfig');
    if (!apiConfig) {
        await store.set('apiConfig', {
            apiKey: '',
            secretKey: '',
            passphrase: ''
        });
    }

    const trades = await store.get('trades');
    if (!trades) {
        await store.set('trades', []);
    }

    const setups = await store.get('setups');
    if (!setups) {
        await store.set('setups', []);
    }

    const plans = await store.get('plans');
    if (!plans) {
        await store.set('plans', {
            futures: '',
            spot: ''
        });
    }
    const archivedPlans = await store.get('archived_ai_plans');
    if (!archivedPlans) {
        await store.set('archived_ai_plans', []);
    }
};
