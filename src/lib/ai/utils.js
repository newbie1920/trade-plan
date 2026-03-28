/**
 * utils.js - Helper functions for the AI engine
 */

export const formatNumber = (num, decimals = 2) => {
    if (num === null || num === undefined) return '0.00';
    return Number(num).toLocaleString(undefined, {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals
    });
};

const AI_UTILS = {
    formatNumber
};

export default AI_UTILS;
