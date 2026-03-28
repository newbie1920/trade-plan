import { useApp } from '../contexts/AppContext';

/**
 * useAppConfig - Shared hook for app configuration management
 * 
 * Now a wrapper around AppContext for backward compatibility.
 * 
 * @returns {object} { config, updateConfig, isLoading, ...accessors }
 */
export function useAppConfig() {
    const { config, updateConfig, isLoading, language, currency, vndRate, theme, activeProvider } = useApp();

    return {
        config,
        updateConfig,
        isLoading,
        language,
        currency,
        vndRate,
        theme,
        activeProvider
    };
}

export default useAppConfig;
