import React, { useEffect, useState } from 'react';
import { store } from '../../lib/store';
import { LunarCalendar } from '@dqcai/vn-lunar';

const SeasonDecorator = () => {
    const [seasonInfo, setSeasonInfo] = useState({ theme: '', particles: [] });
    const [showParticles, setShowParticles] = useState(true);

    const getThemeParticles = (theme) => {
        switch (theme) {
            case 'theme-tet': return ['🧨', '🧧', '🌸', '🍊', '🪙', '✨'];
            case 'theme-hungking': return ['🏔️', '🇻🇳', '🏺', '🐎', '🏹', '✨'];
            case 'theme-buddha': return ['🪷', '☸️', '🕯️', '✨', '📿', '📜'];
            case 'theme-doanno': return ['🍃', '🍒', '🍑', '🌿', '🌾', '🧺'];
            case 'theme-vulan': return ['🌸', '💐', '🙏', '✨', '💝', '🕯️'];
            case 'theme-midautumn': return ['🌕', '🏮', '🥮', '🐰', '✨'];
            case 'theme-senior': return ['🍂', '🧓', '🌺', '✨', '🍁', '🍵'];
            case 'theme-newyear': return ['🎆', '✨', '🥂', '❄️', '🎊', '🕓'];
            case 'theme-woman83': return ['💐', '🌹', '✨', '💃', '🌷', '🎀'];
            case 'theme-victory': return ['🇻🇳', '⭐', '🎖️', '✨', '🎈', '🎺'];
            case 'theme-family': return ['👨‍👩‍👧‍👦', '💕', '🏠', '✨', '❤️', '🍼'];
            case 'theme-martyr': return ['🇻🇳', '🌺', '⭐', '✨', '🕯️', '🕊️'];
            case 'theme-businessman': return ['💼', '📈', '🏆', '✨', '💰', '🤝'];
            case 'theme-woman2010': return ['💐', '🌹', '✨', '👩', '🌷', '👗'];
            case 'theme-men': return ['👔', '🎩', '💪', '✨', '🏆', '👞'];
            case 'theme-halloween': return ['🎃', '👻', '蝙', '🕯️', '🍬', '🕸️'];
            case 'theme-christmas': return ['🎄', '🎁', '❄️', '🔔', '🎅', '🦌'];
            case 'theme-national': return ['⭐', '🇻🇳', '🎈', '✨', '🎖️', '🏅'];
            case 'theme-teacher': return ['📚', '🎓', '💐', '✨', '🖋️', '🏫'];
            case 'theme-children': return ['🎈', '🍭', '🧸', '✨', '🎨', '🎠'];
            case 'theme-winter': return ['❄️', '☃️', '✨', '🌍'];
            case 'theme-spring': return ['🌸', '🦋', '🌱', '✨'];
            case 'theme-summer': return ['☀️', '🌊', '🍦', '🌴'];
            case 'theme-autumn': return ['🍂', '🍁', '🍄', '☁️'];
            default: return ['✨'];
        }
    };

    const updateSeason = (config = {}) => {
        const now = new Date();
        const month = now.getMonth() + 1;
        const day = now.getDate();
        const year = now.getFullYear();

        const lunar = LunarCalendar.fromSolar(day, month, year);
        const ld = lunar.lunarDate.day;
        const lm = lunar.lunarDate.month;

        let theme = 'theme-spring';
        let particles = ['🌸', '🍃', '✨'];

        // Check for forced season first
        if (config.forcedSeason && config.forcedSeason !== 'auto') {
            theme = config.forcedSeason;
            particles = getThemeParticles(theme);
        } else {
            // 1. Check for specific holidays first (Highest Priority)

            // LUNAR HOLIDAYS (Vietnamese Calendar - Lịch âm)
            if ((lm === 12 && ld >= 23) || (lm === 1 && ld <= 10)) {
                theme = 'theme-tet';
                particles = getThemeParticles(theme);
            }
            else if (lm === 3 && ld >= 9 && ld <= 11) {
                theme = 'theme-hungking';
                particles = getThemeParticles(theme);
            }
            else if (lm === 4 && ld >= 14 && ld <= 16) {
                theme = 'theme-buddha';
                particles = getThemeParticles(theme);
            }
            else if (lm === 5 && ld >= 4 && ld <= 6) {
                theme = 'theme-doanno';
                particles = getThemeParticles(theme);
            }
            else if (lm === 7 && ld >= 13 && ld <= 16) {
                theme = 'theme-vulan';
                particles = getThemeParticles(theme);
            }
            else if (lm === 8 && ld >= 14 && ld <= 16) {
                theme = 'theme-midautumn';
                particles = getThemeParticles(theme);
            }
            else if (lm === 9 && ld >= 8 && ld <= 10) {
                theme = 'theme-senior';
                particles = getThemeParticles(theme);
            }

            // SOLAR HOLIDAYS (Lịch dương)
            else if (month === 1 && day <= 3) {
                theme = 'theme-newyear';
                particles = getThemeParticles(theme);
            }
            else if (month === 2 && day >= 13 && day <= 15) {
                theme = 'theme-valentine'; // Keep Valentine for 14/2
                particles = getThemeParticles(theme);
            }
            else if (month === 3 && day >= 7 && day <= 9) {
                theme = 'theme-woman83';
                particles = getThemeParticles(theme);
            }
            else if (month === 4 && day === 1) {
                theme = 'theme-spring';
                particles = ['🤡', '🃏', '✨', '🎭'];
            }
            else if (month === 4 && day >= 29 && day <= 30) {
                theme = 'theme-victory';
                particles = getThemeParticles(theme);
            }
            else if (month === 5 && day === 1) {
                theme = 'theme-national'; // Labor Day uses national theme
                particles = getThemeParticles(theme);
            }
            else if (month === 6 && day === 1) {
                theme = 'theme-children';
                particles = getThemeParticles(theme);
            }
            else if (month === 6 && day >= 27 && day <= 29) {
                theme = 'theme-family';
                particles = getThemeParticles(theme);
            }
            else if (month === 7 && day >= 26 && day <= 28) {
                theme = 'theme-martyr';
                particles = getThemeParticles(theme);
            }
            else if (month === 9 && day >= 1 && day <= 3) {
                theme = 'theme-national';
                particles = getThemeParticles(theme);
            }
            else if (month === 10 && day >= 12 && day <= 14) {
                theme = 'theme-businessman';
                particles = getThemeParticles(theme);
            }
            else if (month === 10 && day >= 19 && day <= 21) {
                theme = 'theme-woman2010';
                particles = getThemeParticles(theme);
            }
            else if (month === 10 && day >= 30) {
                theme = 'theme-halloween';
                particles = getThemeParticles(theme);
            }
            else if (month === 11 && day >= 18 && day <= 20) {
                theme = 'theme-men';
                particles = getThemeParticles(theme);
            }
            else if (month === 11 && day === 20) {
                theme = 'theme-teacher';
                particles = getThemeParticles(theme);
            }
            else if (month === 12 && day >= 20 && day <= 26) {
                theme = 'theme-christmas';
                particles = getThemeParticles(theme);
            }
            else {
                // SEASONS
                if (month === 12 || month <= 2) {
                    theme = 'theme-winter';
                    particles = ['❄️', '☃️', '✨'];
                } else if (month >= 3 && month <= 5) {
                    theme = 'theme-spring';
                    particles = ['🌸', '🦋', '🌱', '✨'];
                } else if (month >= 6 && month <= 8) {
                    theme = 'theme-summer';
                    particles = ['☀️', '🌊', '🍦', '🌴'];
                } else if (month >= 9 && month <= 11) {
                    theme = 'theme-autumn';
                    particles = ['🍂', '🍁', '🍄', '☁️'];
                }
            }
        }

        // Apply theme class to document
        const classesToRemove = [
            'theme-spring', 'theme-summer', 'theme-autumn', 'theme-winter',
            'theme-tet', 'theme-halloween', 'theme-midautumn', 'theme-christmas',
            'theme-valentine', 'theme-national', 'theme-teacher', 'theme-children',
            'theme-hungking', 'theme-buddha', 'theme-doanno', 'theme-vulan', 'theme-senior',
            'theme-newyear', 'theme-woman83', 'theme-victory', 'theme-family', 'theme-martyr',
            'theme-businessman', 'theme-woman2010', 'theme-men'
        ];
        document.documentElement.classList.remove(...classesToRemove);
        document.documentElement.classList.add(theme);

        // Generate particles
        const newParticles = Array.from({ length: 20 }).map((_, i) => ({
            id: i,
            char: particles[Math.floor(Math.random() * particles.length)],
            left: Math.random() * 100,
            duration: 6 + Math.random() * 12,
            delay: Math.random() * 5,
            size: 0.8 + Math.random() * 1.5
        }));

        setSeasonInfo({ theme, particles: newParticles });
    };

    useEffect(() => {
        const loadConfig = async () => {
            const config = await store.get('appConfig', {});
            setShowParticles(config.showParticles !== false);
            updateSeason(config);
        };

        const handleConfigChange = (e) => {
            const newConfig = e.detail;
            setShowParticles(newConfig.showParticles !== false);
            updateSeason(newConfig);
        };

        loadConfig();
        window.addEventListener('appConfigChanged', handleConfigChange);
        return () => window.removeEventListener('appConfigChanged', handleConfigChange);
    }, []);

    return (
        <>
            {/* Premium Ambient Aura */}
            <div className="seasonal-aura-container">
                <div className="seasonal-aura-blob blob-1"></div>
                <div className="seasonal-aura-blob blob-2"></div>
            </div>

            {showParticles && (
                <>
                    <div className="decoration-layer">
                        {seasonInfo.particles.map(p => (
                            <div
                                key={p.id}
                                className="season-particle animate-fall"
                                style={{
                                    left: `${p.left}%`,
                                    animationDuration: `${p.duration}s`,
                                    animationDelay: `${p.delay}s`,
                                    fontSize: `${p.size}rem`,
                                    opacity: 0.4
                                }}
                            >
                                {p.char}
                            </div>
                        ))}
                    </div>

                    {/* Static Holiday Decorations */}
                    {seasonInfo.theme === 'theme-tet' && (
                        <>
                            <div className="holiday-decor decor-top-left blossom-branch">🌸</div>
                            <div className="holiday-decor decor-top-right blossom-branch">🏮</div>
                            <div className="holiday-decor decor-bottom-left lantern">🏮</div>
                            <div className="holiday-decor decor-bottom-right blossom-branch">🌸</div>
                        </>
                    )}

                    {seasonInfo.theme === 'theme-midautumn' && (
                        <>
                            <div className="holiday-decor decor-top-right moon">🌕</div>
                            <div className="holiday-decor decor-bottom-left lantern">🏮</div>
                            <div className="holiday-decor decor-top-left lantern">🏮</div>
                        </>
                    )}

                    {seasonInfo.theme === 'theme-halloween' && (
                        <>
                            <div className="holiday-decor decor-top-left spider-web">🕸️</div>
                            <div className="holiday-decor decor-bottom-right blossom-branch" style={{ fontSize: '5rem' }}>🎃</div>
                        </>
                    )}

                    {seasonInfo.theme === 'theme-christmas' && (
                        <>
                            <div className="holiday-decor decor-top-left blossom-branch">🎄</div>
                            <div className="holiday-decor decor-top-right blossom-branch">🎁</div>
                        </>
                    )}
                </>
            )}
        </>
    );
};

export default SeasonDecorator;
