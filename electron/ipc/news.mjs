/**
 * news.mjs - IPC handlers for News and Exchange Rates
 */

let newsCache = {
    data: null,
    timestamp: 0
};
const NEWS_CACHE_DURATION = 60 * 60 * 1000; // 1 hour

export function setupNewsHandlers(ipcMain) {
    ipcMain.handle('get-usdt-vnd-rate', async () => {
        try {
            const response = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=tether&vs_currencies=vnd');
            const data = await response.json();
            if (data && data.tether && data.tether.vnd) {
                return data.tether.vnd;
            }
            throw new Error('Invalid data from CoinGecko');
        } catch (error) {
            console.error('Failed to fetch USDT/VND rate:', error);
            return 25450;
        }
    });

    ipcMain.handle('get-news', async () => {
        const now = Date.now();
        if (newsCache.data && (now - newsCache.timestamp < NEWS_CACHE_DURATION)) {
            return newsCache.data;
        }

        try {
            const response = await fetch('https://nfs.faireconomy.media/ff_calendar_thisweek.json');
            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
            const data = await response.json();

            newsCache = {
                data,
                timestamp: now
            };
            return data;
        } catch (error) {
            console.error('Failed to fetch news:', error);
            return newsCache.data || [];
        }
    });
}
