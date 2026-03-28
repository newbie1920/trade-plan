/**
 * storage.mjs - IPC handlers for Electron Store
 * THE WISE PROPHET v23.5 [SECURITY HARDENED]
 */

const ALLOWED_KEYS = [
    'appConfig',
    'apiConfigs',
    'apiConfig',
    'lastSyncTime',
    'persistent_device_id',
    'archived_ai_plans',
    'trades',
    'setups',
    'plans',
    'notifications',
    'widget_layout',
    'assassin_evolution_config',
    'assassin_evolution_population',
    'pattern_memory',
    'session_stats',
    'smart_journal_notes',
    'license_key',
    'ai_smart_journal'
];

const isAllowedKey = (key) => {
    if (ALLOWED_KEYS.includes(key)) return true;
    if (key.startsWith('trades_')) return true;
    if (key.startsWith('trade_comments_')) return true;
    return false;
};

export function setupStorageHandlers(ipcMain, store) {
    ipcMain.handle('store-get', (event, key) => {
        if (!isAllowedKey(key)) {
            console.warn(`[Security] Blocked unauthorized store-get for key: ${key}`);
            return null;
        }
        return store.get(key);
    });

    ipcMain.handle('store-set', (event, key, value) => {
        if (!isAllowedKey(key)) {
            console.warn(`[Security] Blocked unauthorized store-set for key: ${key}`);
            return false;
        }



        store.set(key, value);
        return true;
    });

    ipcMain.handle('store-delete', (event, key) => {
        if (!isAllowedKey(key)) return false;

        if (key === 'license_key') return false;

        store.delete(key);
        return true;
    });

    ipcMain.handle('store-clear', () => {
        // Clear everything except sensitive keys
        const licenseKey = store.get('license_key');
        const deviceId = store.get('persistent_device_id');

        store.clear();

        if (licenseKey) store.set('license_key', licenseKey);
        if (deviceId) store.set('persistent_device_id', deviceId);

        return true;
    });
}
