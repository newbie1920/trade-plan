import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
    Activity,
    ShieldAlert,
    Crosshair,
    TrendingUp,
    TrendingDown,
    Brain,
    Wifi,
    Lock,
    Zap
} from 'lucide-react';
import { tradeBrain } from '../../lib/tradeBrain';

const TacticalHUD = ({ marketData, trades = [], isVi = false, userState = 'STABLE', title = 'TACTICAL HUD' }) => {
    // 1. Analyze Market Regime & Confluence
    const analysis = useMemo(() => {
        if (!marketData || !marketData['4H']) return null;

        // Run AI Analysis
        const aiReport = tradeBrain.omnipotentLocalAI(trades, 'plan', { mtfData: marketData }).reportData;
        const h4 = aiReport?.steps[0];
        const detailedSteps = aiReport?.steps || [];

        // Calculate Confluence Score (Real-time Confidence)
        let passCount = 0;
        detailedSteps.forEach(s => {
            if (s.status === 'PASS') passCount++;
        });
        const confluenceScore = (passCount / detailedSteps.length) * 100;

        // Calculate Recent WinRate (Personalization)
        const recentTrades = trades.slice(-10);
        const winCount = recentTrades.filter(t => parseFloat(t.pnl) > 0).length;
        const recentWinRate = recentTrades.length > 0 ? (winCount / recentTrades.length) * 100 : 50;

        // Final AI Confidence: Mix of Market Confluence (70%) + Trader Form (30%)
        const confidence = Math.round((confluenceScore * 0.7) + (recentWinRate * 0.3));

        return {
            trend: h4?.detail.includes('BULLISH') ? 'BULLISH' : (h4?.detail.includes('BEARISH') ? 'BEARISH' : 'SIDEWAYS'),
            confidence,
            isChop: h4?.detail.includes('SIDEWAYS'),
            ticker: marketData.instId || title // Use generic title if instId missing
        };
    }, [marketData, trades, title]);

    const getDefconLevel = () => {
        if (!marketData) return 5;

        // 1. Psychology Override (Highest Priority)
        if (userState === 'TILTED') return 1; // DEFCON 1: MAXIMUM ALERT (STOP TRADING)
        if (userState === 'CAUTION') return 2; // DEFCON 2: HIGH RISK

        // 2. Market State
        if (analysis?.isChop) return 4; // DEFCON 4: UNCERTAIN / CHOPPY

        return 3; // DEFCON 3: WAR READY (TRENDING)
    };

    const defcon = getDefconLevel();

    const getDirective = () => {
        if (userState === 'TILTED') return { title: isVi ? 'HẠ NHIỆT NGAY' : 'LOCKDOWN PROTOCOL', color: 'text-rose-500', sub: isVi ? 'DỪNG GIAO DỊCH' : 'STOP TRADING' };
        if (!analysis) return { title: 'SCANNING...', color: 'text-blue-500', sub: 'WAIT' };
        if (analysis.isChop) return { title: isVi ? 'THỊ TRƯỜNG SIDEWAY' : 'CHOP PROTOCOL', color: 'text-slate-400', sub: isVi ? 'ĐỨNG NGOÀI' : 'STAY NEUTRAL' };

        if (analysis.trend === 'BULLISH') return { title: isVi ? 'PHE MUA CHIẾM ƯU' : 'ACCUMULATION PROTOCOL', color: 'text-[var(--success)]', sub: isVi ? 'TÌM LỆNH LONG' : 'LOOK FOR LONGS' };
        if (analysis.trend === 'BEARISH') return { title: isVi ? 'PHE BÁN CHIẾM ƯU' : 'DISTRIBUTION PROTOCOL', color: 'text-[var(--danger)]', sub: isVi ? 'TÌM LỆNH SHORT' : 'LOOK FOR SHORTS' };

        return { title: 'WAIT', color: 'text-[var(--text-muted)]', sub: 'STANDBY' };
    };

    const directive = getDirective();

    return (
        <div className="w-full bg-[var(--bg-card)] border-y md:border border-[var(--glass-border)] md:rounded-xl p-4 md:p-6 relative overflow-hidden group">
            {/* Background Grid & Effects */}
            <div className="absolute inset-0 bg-[linear-gradient(to_right,var(--glass-border)_1px,transparent_1px),linear-gradient(to_bottom,var(--glass-border)_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-20" />
            <div className={`absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-${directive.color.includes('[var') ? 'blue-500' : directive.color.split('-')[1] + '-500'} to-transparent opacity-50`} />

            <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-6">

                {/* 1. Radar / Identity */}
                <div className="flex items-center gap-5 w-full md:w-auto">
                    <div className="relative">
                        <div className={`w-16 h-16 rounded-full border-2 ${directive.color.replace('text', 'border')} flex items-center justify-center bg-[var(--bg-surface)] shadow-[0_0_30px_-5px_rgba(0,0,0,0.1)]`}>
                            <Crosshair size={32} className={`${directive.color} animate-[spin_10s_linear_infinite]`} />
                        </div>
                        <div className="absolute -bottom-2 -right-2 bg-[var(--bg-card)] border border-[var(--glass-border)] rounded px-1.5 py-0.5 text-[10px] font-mono text-[var(--text-muted)]">
                            v24.0
                        </div>
                    </div>
                    <div>
                        <div className="flex items-center gap-2 mb-1">
                            <h2 className={`text-2xl font-black italic tracking-tighter uppercase ${directive.color} drop-shadow-md`}>
                                {directive.title}
                            </h2>
                            <span className="hidden md:flex h-2 w-2 rounded-full bg-current animate-ping" />
                        </div>
                        <div className="flex items-center gap-3 text-xs font-mono text-[var(--text-muted)]">
                            <span className="flex items-center gap-1.5">
                                <Activity size={12} />
                                {analysis ? `${analysis.ticker.replace('-USDT-SWAP', '').replace('USDT', '')} H4: ${analysis.trend}` : 'NO DATAFEED'}
                            </span>
                            <span className="w-px h-3 bg-[var(--glass-border)]" />
                            <span className="flex items-center gap-1.5">
                                <Brain size={12} />
                                PSYCH: <span className={userState === 'TILTED' ? 'text-[var(--danger)] font-bold' : (userState === 'CAUTION' ? 'text-[var(--warning)]' : 'text-[var(--success)]')}>{userState}</span>
                            </span>
                        </div>
                    </div>
                </div>

                {/* 2. DEFCON Status */}
                <div className="flex items-center justify-center gap-1 bg-black/40 border border-white/5 rounded-lg p-2 w-full md:w-auto">
                    {[5, 4, 3, 2, 1].map(level => (
                        <div
                            key={level}
                            className={`h-8 w-2 rounded-sm transition-all duration-500 ${defcon <= level
                                ? (defcon === 1 ? 'bg-rose-500 shadow-[0_0_10px_#f43f5e]' : (defcon <= 3 ? 'bg-amber-500' : 'bg-emerald-500'))
                                : 'bg-slate-800'
                                } ${defcon === level ? 'scale-y-125' : 'scale-y-75'}`}
                        />
                    ))}
                    <div className="ml-3 text-right">
                        <div className="text-[10px] text-slate-500 font-black uppercase tracking-widest">THREAT LVL</div>
                        <div className={`text-xl font-black leading-none ${defcon === 1 ? 'text-rose-500 animate-pulse' : (defcon <= 3 ? 'text-amber-500' : 'text-emerald-500')}`}>
                            DEFCON {defcon}
                        </div>
                    </div>
                </div>

                {/* 3. Primary Directive */}
                <div className="w-full md:w-auto text-right md:text-right border-t md:border-t-0 border-slate-800 pt-4 md:pt-0 mt-2 md:mt-0 flex flex-row md:flex-col justify-between items-center md:items-end">
                    <div className="text-[10px] text-slate-500 font-bold uppercase tracking-[0.2em] mb-1">
                        PRIMARY OBJECTIVE
                    </div>
                    <div className={`text-xl md:text-2xl font-black uppercase tracking-tight ${directive.color}`}>
                        {directive.sub}
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                        <span className="text-[9px] text-emerald-500 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">
                            AI CONFIDENCE: {analysis ? `${analysis.confidence}%` : '0%'}
                        </span>
                        <Wifi size={10} className="text-slate-600" />
                    </div>
                </div>
            </div>
        </div>
    );
};

export default TacticalHUD;
