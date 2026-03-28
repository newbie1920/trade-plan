import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { store } from '../lib/store';
import { DEFAULT_CONFIG, STORAGE_KEYS } from '../lib/constants';
import { useAuth } from './AuthContext';
import { cloudSync } from '../lib/cloudSync';

const AppContext = createContext();

const UI_DEFAULT_CONFIG = {
    language: DEFAULT_CONFIG.LANGUAGE,
    vndRate: DEFAULT_CONFIG.VND_RATE,
    currency: DEFAULT_CONFIG.CURRENCY,
    theme: DEFAULT_CONFIG.THEME,
    activeProvider: DEFAULT_CONFIG.ACTIVE_PROVIDER,
    dashboardLayout: DEFAULT_CONFIG.DASHBOARD_LAYOUT
};

export function AppProvider({ children }) {
    const [config, setConfig] = useState(UI_DEFAULT_CONFIG);
    const [isLoading, setIsLoading] = useState(true);
    const { currentUser } = useAuth(); // Monitor auth state

    const loadConfig = useCallback(async () => {
        try {
            const storedConfig = await store.get(STORAGE_KEYS.APP_CONFIG, {});
            const mergedConfig = { ...UI_DEFAULT_CONFIG, ...storedConfig };
            setConfig(mergedConfig);
            return mergedConfig;
        } catch (error) {
            console.error('Failed to load app config:', error);
            return UI_DEFAULT_CONFIG;
        } finally {
            setIsLoading(false);
        }
    }, []);

    // Effect: When user logs in, sync down data
    useEffect(() => {
        if (currentUser) {
            console.log("User logged in, syncing data...");
            cloudSync.syncDownAll(currentUser.uid, store).then(() => {
                // Reload config/ui after sync
                loadConfig();
                // We might need to reload TradeContext too, but TradeContext generally reads from store on mount or specific triggers.
                // A full window reload might be safer for a robust "Switch User" experience, 
                // but let's try to be seamless first.
                // Actually, TradeContext keeps state in memory. We need to tell it to refresh.
                // For now, let's just reload the page if it's a fresh login to ensure all contexts re-hydrate.
                // But we don't want infinite reloads.
            });
        }
    }, [currentUser, loadConfig]);

    const updateConfig = useCallback(async (updates) => {
        const currentIsLight = document.documentElement.classList.contains('light-mode');
        const currentTheme = currentIsLight ? 'light' : 'dark';

        const newConfig = {
            ...config,
            ...updates,
            theme: updates.theme ?? currentTheme
        };

        setConfig(newConfig);
        await store.set(STORAGE_KEYS.APP_CONFIG, newConfig);
        return newConfig;
    }, [config]);

    useEffect(() => {
        loadConfig();
    }, [loadConfig]);

    useEffect(() => {
        const handleFocus = () => loadConfig();
        window.addEventListener('focus', handleFocus);
        return () => window.removeEventListener('focus', handleFocus);
    }, [loadConfig]);

    const value = {
        config,
        updateConfig,
        isLoading,
        language: config.language,
        currency: config.currency,
        vndRate: config.vndRate,
        theme: config.theme, // ensure this is passed
        activeProvider: config.activeProvider
    };

    return (
        <AppContext.Provider value={value}>
            {children}
        </AppContext.Provider>
    );
}

export const useApp = () => {
    const context = useContext(AppContext);
    if (!context) throw new Error('useApp must be used within an AppProvider');
    return context;
};
