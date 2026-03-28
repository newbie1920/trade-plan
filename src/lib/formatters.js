/**
 * formatters.js - Centralized formatting utilities
 * Extracted from HistoryPage.jsx and DashboardPage.jsx to eliminate duplication
 */

/**
 * Format a value as currency (USDT or VND)
 * @param {number} value - The numeric value to format
 * @param {string} currency - 'USDT' or 'VND'
 * @param {number} vndRate - Exchange rate for VND conversion
 * @returns {string} Formatted currency string
 */
export const formatCurrency = (value, currency = 'USDT', vndRate = 25450) => {
    if (value === null || value === undefined || isNaN(value)) {
        return currency === 'VND' ? '₫0' : '$0.00';
    }

    if (currency === 'VND') {
        return new Intl.NumberFormat('vi-VN', {
            style: 'currency',
            currency: 'VND'
        }).format(value * vndRate);
    }

    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD'
    }).format(value);
};

/**
 * Format a timestamp to date/time string
 * @param {number|string} timestamp - Unix timestamp in milliseconds or ISO date string
 * @param {string} locale - Locale for formatting (default: 'vi-VN')
 * @param {object} options - Additional formatting options
 * @returns {string} Formatted date/time string
 */
export const formatDateTime = (timestamp, locale = 'vi-VN', options = {}) => {
    if (!timestamp || isNaN(parseInt(timestamp))) return '-';

    const date = new Date(parseInt(timestamp));
    if (date.toString() === 'Invalid Date') return '-';

    const defaultOptions = {
        showTime: true,
        showDate: true,
        hour12: false
    };

    const opts = { ...defaultOptions, ...options };

    let result = '';

    if (opts.showTime) {
        result += date.toLocaleTimeString(locale, { hour12: opts.hour12 });
    }

    if (opts.showDate) {
        if (result) result += ' ';
        result += date.toLocaleDateString(locale);
    }

    return result || '-';
};

/**
 * Format a price with appropriate decimal places
 * @param {number} price - The price value
 * @param {number} maxDecimals - Maximum decimal places (default: 8)
 * @returns {string} Formatted price string
 */
export const formatPrice = (price, maxDecimals = 8) => {
    if (!price || price === 0) return '-';

    return new Intl.NumberFormat('en-US', {
        maximumFractionDigits: maxDecimals
    }).format(price);
};

/**
 * Format a number with locale-specific separators
 * @param {number} num - The number to format
 * @param {object} options - Intl.NumberFormat options
 * @returns {string} Formatted number string
 */
export const formatNumber = (num, options = {}) => {
    if (num === null || num === undefined || isNaN(num)) return '0';

    const defaultOptions = {
        maximumFractionDigits: 2,
        minimumFractionDigits: 0
    };

    return new Intl.NumberFormat('en-US', { ...defaultOptions, ...options }).format(num);
};

/**
 * Format percentage value
 * @param {number} value - The percentage value
 * @param {number} decimals - Decimal places (default: 1)
 * @returns {string} Formatted percentage string
 */
export const formatPercent = (value, decimals = 1) => {
    if (value === null || value === undefined || isNaN(value)) return '0%';
    return `${value.toFixed(decimals)}%`;
};

/**
 * Format PnL with sign indicator
 * @param {number} pnl - The PnL value
 * @param {string} currency - 'USDT' or 'VND'
 * @param {number} vndRate - Exchange rate for VND
 * @returns {string} Formatted PnL with +/- sign
 */
export const formatPnL = (pnl, currency = 'USDT', vndRate = 25450) => {
    const formatted = formatCurrency(Math.abs(pnl), currency, vndRate);
    if (pnl > 0) return `+${formatted}`;
    if (pnl < 0) return `-${formatted}`;
    return formatted;
};

export default {
    formatCurrency,
    formatDateTime,
    formatPrice,
    formatNumber,
    formatPercent,
    formatPnL
};
