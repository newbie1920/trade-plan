import React, { useEffect, useRef, memo, useState } from 'react';

function TradingViewChart({
    symbol = 'BINANCE:BTCUSDT',
    isVisible = true,
    watchlist = []
}) {
    const containerRef = useRef();
    const [initialized, setInitialized] = useState(false);

    useEffect(() => {
        // Only initialize when visible and not already initialized
        if (!isVisible || initialized) return;

        const container = containerRef.current;
        if (!container) return;

        // Small delay to ensure DOM is ready
        const timeoutId = setTimeout(() => {
            // Clear previous content
            container.innerHTML = '';

            // Create widget container
            const widgetContainer = document.createElement('div');
            widgetContainer.className = 'tradingview-widget-container__widget';
            widgetContainer.style.height = '100%';
            widgetContainer.style.width = '100%';
            container.appendChild(widgetContainer);

            // Create script element
            const script = document.createElement('script');
            script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js';
            script.type = 'text/javascript';
            script.async = true;

            const theme = document.documentElement.classList.contains('light-mode') ? 'light' : 'dark';

            // Widget configuration with full features
            const config = {
                "autosize": true,
                "symbol": symbol,
                "interval": "D",
                "timezone": "Etc/UTC",
                "theme": theme,
                "style": "1",
                "locale": "en",
                "enable_publishing": false,
                "allow_symbol_change": true,
                "calendar": false,
                "support_host": "https://www.tradingview.com",
                "hide_side_toolbar": false,
                "withdateranges": true,
                "details": true,
                "hotlist": true,
                "watchlist": watchlist.length > 0 ? watchlist : [
                    "OKX:XAUTUSDT",
                    "BINANCE:BTCUSDT",
                    "BINANCE:ETHUSDT",
                    "SP:SPX",
                    "NASDAQ:NDX",
                    "DJ:DJI",
                    "CRYPTOCAP:BTC.D"
                ],
                "studies": ["STD;SMA"],
                "show_popup_button": true,
                "popup_width": "1000",
                "popup_height": "650",
                "time_frames": [
                    { "text": "1w", "resolution": "W" },
                    { "text": "1d", "resolution": "D" },
                    { "text": "4h", "resolution": "240" },
                    { "text": "1h", "resolution": "60" },
                    { "text": "15m", "resolution": "15" },
                    { "text": "5m", "resolution": "5" }
                ]
            };

            script.innerHTML = JSON.stringify(config);
            container.appendChild(script);
            setInitialized(true);
        }, 200);

        return () => {
            clearTimeout(timeoutId);
        };
    }, [isVisible, initialized, symbol, watchlist]);

    return (
        <div
            ref={containerRef}
            className="tradingview-widget-container"
            style={{
                width: '100%',
                height: '100%',
                minHeight: '500px',
                position: 'relative',
                backgroundColor: 'var(--bg-surface)'
            }}
        />
    );
}

export default memo(TradingViewChart);
