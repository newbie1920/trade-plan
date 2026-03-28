/**
 * Global application constants
 */

export const APP_NAME = "Trading Journal";

export const PROVIDERS = {
    OKX: 'okx',
    BINANCE: 'binance',
    BITFINEX: 'bitfinex'
};

export const DEFAULT_CONFIG = {
    LANGUAGE: 'vi',
    VND_RATE: 25450,
    CURRENCY: 'USDT',
    THEME: 'dark',
    ACTIVE_PROVIDER: PROVIDERS.OKX,
    DASHBOARD_LAYOUT: ['stats_cards', 'charts_row', 'insights', 'calendar', 'equity_chart', 'news']
};

export const TIME_INTERVALS = {
    SYNC_MODAL: 120000,     // 2 minutes
    AUTO_SYNC: 300000,      // 5 minutes
    RATE_LIMIT_WAIT: 2000,  // 2 seconds
    CANDLE_COOLING: 800     // 800ms
};

export const STORAGE_KEYS = {
    APP_CONFIG: 'appConfig',
    TRADES_PREFIX: 'trades_',
    API_CONFIG: 'apiConfig',
    API_CONFIGS: 'apiConfigs',
    LAST_SYNC: 'lastSyncTime'
};

export const MARKET_DATA = {
    DEFAULT_BAR: '1H',
    TIME_FRAMES: ['1W', '1D', '4H', '1H', '15m'],
    OKX_CANDLES_API: 'https://www.okx.com/api/v5/market/candles',
    OKX_HISTORY_API: 'https://www.okx.com/api/v5/market/history-candles'
};
