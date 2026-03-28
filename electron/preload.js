const { contextBridge, ipcRenderer } = require('electron');
console.log('--- PRELOAD SCRIPT LOADED (BITGET SUPPORT ACTIVE) ---');

// Safe IPC wrapper
const safeInvoke = async (channel, ...args) => {
    try {
        return await ipcRenderer.invoke(channel, ...args);
    } catch (error) {
        console.error(`IPC Error [${channel}]:`, error);
        throw error;
    }
};

contextBridge.exposeInMainWorld('electronAPI', {
    store: {
        get: (key) => safeInvoke('store-get', key),
        set: (key, value) => safeInvoke('store-set', key, value),
        delete: (key) => safeInvoke('store-delete', key),
        clear: () => safeInvoke('store-clear')
    },
    fetchOKXHistory: (config) => safeInvoke('okx-get-history', config),
    fetchOKXSpotHistory: (config) => safeInvoke('okx-get-spot-history', config),
    fetchOKXCandles: (config) => safeInvoke('okx-get-candles', config),
    fetchBitgetCandles: (config) => safeInvoke('bitget-get-candles', config),
    fetchBinanceHistory: (config) => safeInvoke('binance-get-history', config),
    fetchBinanceSpotHistory: (config) => safeInvoke('binance-get-spot-history', config),
    fetchBitgetHistory: (config) => safeInvoke('bitget-get-history', config),
    fetchBitfinexHistory: (config) => safeInvoke('bitfinex-get-history', config),
    fetchExchangeRate: () => safeInvoke('get-usdt-vnd-rate'),
    onSyncProgress: (callback) => {
        const subscription = (event, ...args) => callback(...args);
        ipcRenderer.on('sync-progress', subscription);
        return () => ipcRenderer.removeListener('sync-progress', subscription);
    },
    getMachineId: () => safeInvoke('get-machine-id'),
    fetchNews: () => safeInvoke('get-news'),

    // Updater
    checkForUpdate: () => safeInvoke('check-for-update'),
    downloadUpdate: () => safeInvoke('download-update'),
    quitAndInstall: () => safeInvoke('quit-and-install'),
    onUpdateAvailable: (callback) => {
        const subscription = (event, ...args) => callback(...args);
        ipcRenderer.on('update-available', subscription);
        return () => ipcRenderer.removeListener('update-available', subscription);
    },
    onUpdateDownloaded: (callback) => {
        const subscription = (event, ...args) => callback(...args);
        ipcRenderer.on('update-downloaded', subscription);
        return () => ipcRenderer.removeListener('update-downloaded', subscription);
    },
    onDownloadProgress: (callback) => {
        const subscription = (event, ...args) => callback(...args);
        ipcRenderer.on('download-progress', subscription);
        return () => ipcRenderer.removeListener('download-progress', subscription);
    },
    onUpdateNotAvailable: (callback) => {
        const subscription = (event, ...args) => callback(...args);
        ipcRenderer.on('update-not-available', subscription);
        return () => ipcRenderer.removeListener('update-not-available', subscription);
    },

    getLicense: () => safeInvoke('store-get', 'license_key'),
    setLicense: (key) => safeInvoke('store-set', 'license_key', key),
    deleteLicense: () => safeInvoke('store-delete', 'license_key'),

    // Chart Snapshot
    captureChart: (symbol, timeframe) => safeInvoke('capture-chart', symbol, timeframe)
});
