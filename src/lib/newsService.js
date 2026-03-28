/**
 * newsService.js - Real-time Economic Calendar Fetcher
 * Fetches high-impact news events from Forex Factory.
 */

// v21.0: Using a more reliable mirror feed to avoid ERR_NAME_NOT_RESOLVED
const NEWS_FEED_URL = 'https://nfs.faireconomy.media/ff_calendar_thisweek.json';

export const newsService = {
    /**
     * Fetch news and filter for high-impact USD events affecting XAU/BTC
     */
    fetchHighImpactNews: async () => {
        try {
            // v24.0: Use Electron bridge to bypass CORS and implement caching
            const events = window.electronAPI ? await window.electronAPI.fetchNews() : [];
            if (!events || !Array.isArray(events)) throw new Error('News data unavailable');

            const now = new Date();
            const todayStr = now.toISOString().split('T')[0];

            // Filter: High impact, Current/Next 24h, USD related
            const highImpactUSD = events.filter(e => {
                const isHigh = e.impact === 'High';
                const isUSD = e.currency === 'USD';
                const eventDate = new Date(e.date);
                const diffHours = (eventDate - now) / (1000 * 60 * 60);

                // Keep if it's today or within next 24 hours
                return isHigh && isUSD && diffHours > -2 && diffHours < 24;
            });

            return highImpactUSD.map(e => ({
                title: e.title,
                time: new Date(e.date).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
                date: e.date,
                impact: '🔴 HIGH'
            }));
        } catch (error) {
            console.warn('Real-time news fetch failed, using localized fallback:', error);
            return null;
        }
    }
};

export default newsService;
