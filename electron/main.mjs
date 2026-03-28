/**
 * main.mjs - Electron Main Process
 * THE WISE PROPHET v23.0 [MODULAR]
 */
import electron from 'electron';
const { app, BrowserWindow, ipcMain, session } = electron;
import path from 'path';
import { fileURLToPath } from 'url';
import Store from 'electron-store';

import { setupStorageHandlers } from './ipc/storage.mjs';
import { setupSyncHandlers } from './ipc/sync.mjs';
import { setupNewsHandlers } from './ipc/news.mjs';
import { setupUtilHandlers } from './ipc/utils.mjs';
import updaterPkg from 'electron-updater';
const { autoUpdater } = updaterPkg;

// Configure Auto Updater
autoUpdater.autoDownload = false;
autoUpdater.autoInstallOnAppQuit = true;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const store = new Store({ projectName: 'okx-trade-plan-config' });
let mainWindow;

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1400,
        height: 900,
        minWidth: 1200,
        minHeight: 700,
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            sandbox: true,
            preload: path.join(__dirname, 'preload.js')
        },
        backgroundColor: '#0f172a',
        title: 'Trading Journal',
        icon: path.join(__dirname, '../public/icon.png'),
        autoHideMenuBar: true
    });

    mainWindow.setMenu(null);

    if (process.env.NODE_ENV === 'development') {
        mainWindow.loadURL('http://localhost:4000');
        mainWindow.webContents.openDevTools();
    } else {
        mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
    }

    // Handle new window creation (for Google Auth popups)
    mainWindow.webContents.setWindowOpenHandler(({ url }) => {
        if (url.startsWith('https://accounts.google.com') || url.startsWith('https://www.google.com')) {
            return {
                action: 'allow',
                overrideBrowserWindowOptions: {
                    autoHideMenuBar: true,
                    width: 600,
                    height: 700,
                    center: true,
                    webPreferences: {
                        nodeIntegration: false,
                        contextIsolation: true,
                        sandbox: true
                    }
                }
            };
        }
        // Deny other popups by default for security, or open in external browser
        if (url.startsWith('http')) {
            electron.shell.openExternal(url);
            return { action: 'deny' };
        }
        return { action: 'deny' };
    });

    mainWindow.on('closed', () => {
        mainWindow = null;
    });
}

// App lifecycle
app.whenReady().then(() => {
    // Initialize IPC Handlers
    setupStorageHandlers(ipcMain, store);
    setupSyncHandlers(ipcMain);
    setupNewsHandlers(ipcMain);
    setupUtilHandlers(ipcMain, store);

    // Auto-Updater IPC
    ipcMain.handle('check-for-update', async () => {
        try {
            const result = await autoUpdater.checkForUpdates();
            return result;
        } catch (error) {
            console.error('Update check failed:', error);
            return { error: error.message };
        }
    });

    ipcMain.handle('download-update', async () => {
        return await autoUpdater.downloadUpdate();
    });

    ipcMain.handle('quit-and-install', () => {
        autoUpdater.quitAndInstall();
    });

    // Chart Snapshot IPC
    ipcMain.handle('capture-chart', async (event, symbol, timeframe) => {
        let captureWindow = null;
        try {
            console.log(`[Snapshot] Capturing chart for ${symbol} (${timeframe})...`);

            // 1. Create high-resolution window with higher DPI for crystal-clear quality
            captureWindow = new BrowserWindow({
                width: 1920,
                height: 1080,
                show: false,
                webPreferences: {
                    offscreen: false, // WebGL needs real window
                    nodeIntegration: false,
                    contextIsolation: true,
                    deviceScaleFactor: 2 // High DPI for better quality
                }
            });

            // 2. Load TradingView Chart
            const cleanSymbol = symbol.replace('USDT', '').replace('USD', '');
            const interval = timeframe === '1H' ? '60' : (timeframe === '4H' ? '240' : (timeframe === '15m' ? '15' : 'D'));
            const url = `https://www.tradingview.com/chart/?symbol=BINANCE:${cleanSymbol}USDT&interval=${interval}&theme=dark`;

            await captureWindow.loadURL(url);

            // 3. Wait for initial page load
            await new Promise(resolve => setTimeout(resolve, 5000));

            // 4. Wait for chart canvas to actually render using executeJavaScript
            await captureWindow.webContents.executeJavaScript(`
                new Promise((resolve) => {
                    let attempts = 0;
                    const checkCanvas = setInterval(() => {
                        const canvas = document.querySelector('canvas');
                        if (canvas && canvas.width > 0) {
                            clearInterval(checkCanvas);
                            resolve(true);
                        }
                        if (++attempts > 20) {
                            clearInterval(checkCanvas);
                            resolve(false);
                        }
                    }, 500);
                });
            `);

            // 5. Clean UI - hide only sidebars and top bar, keep chart intact
            await captureWindow.webContents.insertCSS(`
                div[class*="layout__area--top"],
                div[class*="layout__area--left"],
                header, .tv-header, .tv-side-toolbar, .chart-widget-header { display: none !important; }
            `);

            // 6. Final stabilization wait for high-quality snapshot
            await new Promise(resolve => setTimeout(resolve, 5000));

            // 7. Capture high-quality screenshot
            const image = await captureWindow.capturePage();

            console.log(`[Snapshot] Success! Resolution: ${image.getSize().width}x${image.getSize().height}`);

            return image.toDataURL();

        } catch (error) {
            console.error('[Snapshot] Error:', error);
            return null;
        } finally {
            if (captureWindow) {
                captureWindow.close();
                captureWindow = null;
            }
        }
    });

    // Updater Events
    autoUpdater.on('update-available', (info) => {
        if (mainWindow) mainWindow.webContents.send('update-available', info);
    });

    autoUpdater.on('update-not-available', (info) => {
        if (mainWindow) mainWindow.webContents.send('update-not-available', info);
    });

    autoUpdater.on('update-downloaded', (info) => {
        if (mainWindow) mainWindow.webContents.send('update-downloaded', info);
    });

    autoUpdater.on('download-progress', (progressObj) => {
        if (mainWindow) mainWindow.webContents.send('download-progress', progressObj);
    });

    // Set Content Security Policy (CSP)
    session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
        const isDev = process.env.NODE_ENV === 'development';
        const csp = [
            "default-src 'self'",
            `script-src 'self' ${isDev ? "'unsafe-inline' 'unsafe-eval'" : ""} https://*.tradingview.com https://*.tradingview-widget.com https://*.googletagmanager.com https://apis.google.com https://www.gstatic.com https://*.firebase.com https://*.firebaseapp.com`,
            "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
            "font-src 'self' https://fonts.gstatic.com",
            "img-src 'self' data: https://*.tradingview.com https://www.tradingview.com https://*.google-analytics.com https://*.googletagmanager.com https://lh3.googleusercontent.com https://www.transparenttextures.com https://img.vietqr.io",
            "connect-src 'self' ws://localhost:4000 ws://127.0.0.1:4000 http://localhost:4000 https://www.okx.com https://api.coingecko.com https://*.tradingview.com https://*.tradingview-widget.com wss://*.tradingview.com wss://widgetdata.tradingview.com https://*.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://huggingface.co https://cdn-lfs.huggingface.co https://raw.githubusercontent.com https://*.hf.co https://static.forexfactory.com https://nfs.faireconomy.media https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://api.telegram.org",
            "frame-src 'self' https://*.tradingview.com https://*.tradingview-widget.com https://sslecal2.investing.com https://*.firebaseapp.com https://*.firebase.com https://accounts.google.com",
            "object-src 'none'"
        ].join('; ');

        callback({
            responseHeaders: {
                ...details.responseHeaders,
                'Content-Security-Policy': [csp]
            }
        });
    });

    createWindow();
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
