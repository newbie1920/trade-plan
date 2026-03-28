import React, { useState, useEffect } from 'react';
import {
    Brain,
    Zap,
    ShieldCheck,
    AlertTriangle,
    BarChart3,
    Crosshair,
    History,
    TrendingUp,
    Copy,
    CheckCircle2,
    Save,
    Check,
    RefreshCw,
    Send,
    Activity
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import planService from '../../lib/planService';
import { telegramService } from '../../lib/telegramService';
import { store } from '../../lib/store';
import { toast } from '../../lib/toast.jsx';
import { formatPnL, formatCurrency, formatNumber } from '../../lib/formatters';


const SectionHeader = ({ icon: Icon, title, color = "text-[var(--primary)]" }) => (
    <div className={`flex items-center gap-2 mb-4 mt-8 first:mt-0 ${color}`}>
        <Icon size={22} />
        <h3 className="text-base font-black tracking-tight uppercase">{title}</h3>
    </div>
);

const AICompanionReport = ({ data, isVi = true, initialTab = 'futures' }) => {
    const [isSaving, setIsSaving] = useState(false);
    const [isSending, setIsSending] = useState(false);
    const [saved, setSaved] = useState(false);
    const [reportTab, setReportTab] = useState(initialTab);
    const hasSpot = data?.reportData?.spotAnalysis?.success;

    // Sync reportTab when initialTab changes from parent
    useEffect(() => {
        if (initialTab) {
            setReportTab(initialTab);
        }
    }, [initialTab]);

    if (!data || !data.reportData) return null;
    const { reportData } = data;

    const handleSendTelegram = async () => {
        console.log('[Telegram] Starting send with chart...');
        setIsSending(true);
        try {
            // Telegram config is in appConfig, not apiConfigs
            const appConfig = await store.get('appConfig', {});
            console.log('[Telegram] App Config:', {
                hasToken: !!appConfig.telegramBotToken,
                hasChatId: !!appConfig.telegramChatId
            });

            if (!appConfig.telegramBotToken || !appConfig.telegramChatId) {
                toast.error(isVi ? 'Chưa cấu hình Telegram! Vào trang API để cài đặt.' : 'Telegram not configured! Go to API page to set up.');
                return;
            }

            console.log('[Telegram] Sending plan with chart...', { asset: reportData.asset, bias: reportData.tradeBias });
            const res = await telegramService.sendAIPlanWithChart(
                appConfig.telegramBotToken,
                appConfig.telegramChatId,
                reportData
            );
            console.log('[Telegram] Response:', res);
            if (res.success) {
                toast.success(isVi ? '🚀 Đã bắn kèo + chart lên Telegram!' : '🚀 Plan + chart sent to Telegram!');
            } else {
                toast.error(res.message);
            }
        } catch (err) {
            console.error('[Telegram] Error:', err);
            toast.error(err.message);
        } finally {
            setIsSending(false);
        }
    };
    const { steps, psychology, action, asset, marketContext, tradeBias, projections: topProjections } = reportData;
    const projections = topProjections || action?.projections;

    const activeRR = action ? (Math.abs(action.tp - action.price) / Math.abs(action.price - action.sl)).toFixed(1) : '0.0';

    const { premiumDiscount, mtfLevels, compression, sweeps } = marketContext || {};

    const biasText = isVi
        ? (tradeBias === 'BULLISH' ? '🚀 CHỜ MUA' : (tradeBias === 'BEARISH' ? '📉 CHỜ BÁN' : '⏳ TRUNG LẬP (ĐỢI TREND)'))
        : (tradeBias === 'BULLISH' ? 'WAIT BUY' : (tradeBias === 'BEARISH' ? 'WAIT SELL' : 'NEUTRAL (WAITING)'));

    const copyToClipboard = (text) => {
        navigator.clipboard.writeText(text);
        // Simple visual feedback could be added here
    };

    const evolutionData = JSON.stringify({
        Date: new Date().toISOString().split('T')[0],
        Pair: asset,
        Setup_Type: "SMC_Institutional",
        Score: psychology?.score,
        Status: psychology?.status,
        Entry: action?.price,
        SL: action?.sl,
        TP: action?.tp
    });

    return (
        <div className="bg-[var(--bg-card)] border border-[var(--glass-border)] rounded-xl p-6 text-[var(--text-secondary)] font-mono text-sm overflow-y-auto max-h-[800px] custom-scrollbar shadow-xl">
            <div className="flex justify-between items-center mb-6 border-b border-[var(--glass-border)] pb-4">
                <div>
                    <h1 className="text-xl font-black text-[var(--text-primary)] flex items-center gap-2">
                        <span className="text-2xl">🦁</span> {isVi ? 'TRỢ LÝ GIAO DỊCH' : 'TRADING COMPANION'} v28.0
                    </h1>
                    <div className="flex items-center gap-2 mt-2">
                        <div className="text-[11px] text-[var(--text-muted)] uppercase tracking-widest">{isVi ? 'Chế độ Chuyên Sâu' : 'Deep Insight Mode'} | {isVi ? 'IQ Tổ chức' : 'Inst. IQ'}</div>
                        <div className="h-1 w-1 bg-[var(--text-muted)] rounded-full" />
                        <div className="text-[11px] text-blue-400 font-black uppercase tracking-widest">{reportData.traderDNA}</div>
                        <div className="h-1 w-1 bg-[var(--text-muted)] rounded-full" />
                        <div className={`text-[11px] font-black px-2 py-0.5 rounded border ${reportData.planStyle === 'SCALP' ? 'bg-fuchsia-500/10 text-fuchsia-500 border-fuchsia-500/30' : 'bg-indigo-500/10 text-indigo-500 border-indigo-500/30'}`}>
                            {reportData.planStyle === 'SCALP' ? (isVi ? 'ĐÁNH NGẮN' : 'SCALP') : (isVi ? 'ĐÁNH DÀI' : 'SWING')}
                        </div>
                        <div className="h-1 w-1 bg-[var(--text-muted)] rounded-full" />
                        <div className="flex items-center bg-blue-500/10 text-blue-500 px-2 py-0.5 rounded border border-blue-500/20 text-[10px] font-bold">
                            {reportData.asset} | {isVi ? 'Lịch sử' : 'Hist'}: {reportData.assetStats?.winRate || '0'}% WR
                        </div>
                        <div className="h-1 w-1 bg-[var(--text-muted)] rounded-full" />
                        <div className={`text-[12px] font-black px-2.5 py-1 rounded shadow-sm ${tradeBias === 'BULLISH' ? 'bg-emerald-600 text-white' : (tradeBias === 'BEARISH' ? 'bg-rose-600 text-white' : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--glass-border)]')}`}>
                            {biasText}
                        </div>
                    </div>
                </div>
                <div className="text-right flex flex-col items-end gap-2">
                    <button
                        onClick={handleSendTelegram}
                        disabled={isSending}
                        className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-tighter transition-all ${isSending
                            ? 'bg-blue-500/10 text-blue-400 cursor-not-allowed'
                            : 'bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-500/20'
                            }`}
                    >
                        {isSending ? <RefreshCw className="animate-spin" size={12} /> : <Send size={12} />}
                        {isSending ? (isVi ? 'ĐANG GỬI...' : 'SENDING...') : (isVi ? 'BẮN TELEGRAM' : 'SEND TELEGRAM')}
                    </button>
                    <div className="text-xs text-[var(--text-secondary)]">{isVi ? 'Cặp tiền' : 'Asset'}: <span className="text-[var(--text-primary)] font-bold">{asset}</span></div>
                    <div className="flex items-center justify-end gap-2 mt-1">
                        <div className="text-[10px] text-[var(--text-muted)]">{isVi ? 'Tương thích' : 'Alignment'}:</div>
                        <div className={`text-xs font-black ${reportData.alignmentScore > 60 ? 'text-[var(--success)]' : (reportData.alignmentScore > 40 ? 'text-[var(--warning)]' : 'text-[var(--danger)]')}`}>
                            {reportData.alignmentScore}%
                        </div>
                    </div>
                    {premiumDiscount && (
                        <div className="flex items-center justify-end gap-2 mt-1">
                            <div className="text-[10px] text-[var(--text-muted)]">{isVi ? 'Vùng giá:' : 'Zone:'}</div>
                            <div className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${premiumDiscount.zone === 'Premium' ? 'bg-rose-500/10 text-rose-500' : (premiumDiscount.zone === 'Discount' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-blue-500/10 text-blue-500')}`}>
                                {isVi ? (premiumDiscount.zone === 'Premium' ? 'ĐẮT (PREMIUM)' : (premiumDiscount.zone === 'Discount' ? 'RẺ (DISCOUNT)' : 'TRUNG BÌNH')) : premiumDiscount.zone.toUpperCase()}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* TAB TOGGLE: FUTURES / SPOT */}
            {hasSpot && (
                <div className="flex items-center gap-2 mb-6 p-1.5 bg-[var(--bg-darker)] rounded-2xl border border-[var(--glass-border)] shadow-inner">
                    <button
                        onClick={() => setReportTab('futures')}
                        className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all duration-300 ${reportTab === 'futures'
                            ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-lg shadow-violet-500/25'
                            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)]'
                            }`}
                    >
                        <Crosshair size={14} />
                        {isVi ? '⚡ FUTURES' : '⚡ FUTURES'}
                    </button>
                    <button
                        onClick={() => setReportTab('spot')}
                        className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all duration-300 ${reportTab === 'spot'
                            ? 'bg-gradient-to-r from-teal-600 to-cyan-600 text-white shadow-lg shadow-teal-500/25'
                            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)]'
                            }`}
                    >
                        <Activity size={14} />
                        {isVi ? '📊 SPOT DCA' : '📊 SPOT DCA'}
                    </button>
                </div>
            )}

            {/* === FUTURES TAB CONTENT === */}
            {(reportTab === 'futures' || !hasSpot) && (<>

                {/* SECTION 1: TECHNICAL ANALYSIS — Premium Card Design */}
                <SectionHeader icon={TrendingUp} title={isVi ? "1️⃣ GIẢI PHẪU KẾ HOẠCH" : "1️⃣ PLAN ANATOMY"} color="text-blue-500" />
                <div className="grid grid-cols-1 gap-3 mt-2">
                    {steps.map((step, index) => {
                        const statusConfig = {
                            PASS: { border: 'border-emerald-500/40', glow: 'bg-emerald-500/5', badge: 'bg-emerald-600', chip: isVi ? '✓ ĐẠT' : '✓ PASS', chipBg: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30', dot: 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.4)]', accent: 'from-emerald-500 to-emerald-600' },
                            SUCCESS: { border: 'border-emerald-500/40', glow: 'bg-emerald-500/5', badge: 'bg-emerald-600', chip: isVi ? '✓ XÁC NHẬN' : '✓ CONFIRMED', chipBg: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30', dot: 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.4)]', accent: 'from-emerald-500 to-emerald-600' },
                            WARNING: { border: 'border-amber-500/40', glow: 'bg-amber-500/5', badge: 'bg-amber-600', chip: isVi ? '⚠ CẢNH BÁO' : '⚠ WARNING', chipBg: 'bg-amber-500/15 text-amber-400 border-amber-500/30', dot: 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.4)]', accent: 'from-amber-500 to-amber-600' },
                            ALERT: { border: 'border-rose-500/40', glow: 'bg-rose-500/8', badge: 'bg-rose-600', chip: isVi ? '🔴 NGUY HIỂM' : '🔴 ALERT', chipBg: 'bg-rose-500/15 text-rose-400 border-rose-500/30', dot: 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.4)]', accent: 'from-rose-500 to-rose-600' },
                            WAIT: { border: 'border-blue-500/40', glow: 'bg-blue-500/5', badge: 'bg-blue-600', chip: isVi ? '⏳ CHỜ' : '⏳ WAIT', chipBg: 'bg-blue-500/15 text-blue-400 border-blue-500/30', dot: 'bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.4)]', accent: 'from-blue-500 to-blue-600' },
                            FAIL: { border: 'border-rose-500/40', glow: 'bg-rose-500/5', badge: 'bg-rose-600', chip: isVi ? '✗ KHÔNG ĐẠT' : '✗ FAIL', chipBg: 'bg-rose-500/15 text-rose-400 border-rose-500/30', dot: 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.4)]', accent: 'from-rose-500 to-rose-600' },
                            INFO: { border: 'border-indigo-500/40', glow: 'bg-indigo-500/5', badge: 'bg-indigo-600', chip: isVi ? 'ℹ THÔNG TIN' : 'ℹ INFO', chipBg: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30', dot: 'bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.4)]', accent: 'from-indigo-500 to-indigo-600' },
                        };
                        const s = statusConfig[step.status] || statusConfig.INFO;

                        // Helper: render formatted text with **bold**, keyword highlighting, and line breaks
                        const renderFormattedText = (text) => {
                            if (!text) return null;
                            return text.split('\n').map((line, lineIdx) => {
                                if (!line.trim()) return <br key={lineIdx} />;
                                // Split by **bold** markers
                                const parts = line.split(/(\*\*[^*]+\*\*)/g);
                                const rendered = parts.map((part, partIdx) => {
                                    if (part.startsWith('**') && part.endsWith('**')) {
                                        const inner = part.slice(2, -2);
                                        // Keyword-based coloring
                                        const kwColors = {
                                            'BULLISH': 'text-emerald-400', 'TĂNG': 'text-emerald-400', 'BUY': 'text-emerald-400', 'MUA': 'text-emerald-400',
                                            'BEARISH': 'text-rose-400', 'GIẢM': 'text-rose-400', 'SELL': 'text-rose-400', 'BÁN': 'text-rose-400',
                                            'VÀO LỆNH': 'text-emerald-400', 'EXECUTE': 'text-emerald-400',
                                            'TỪ CHỐI': 'text-rose-400', 'AVOID': 'text-rose-400',
                                            'CHỜ': 'text-blue-400', 'WAIT': 'text-blue-400',
                                            'GIẢM SIZE': 'text-amber-400', 'REDUCE_SIZE': 'text-amber-400',
                                        };
                                        const kwColor = Object.entries(kwColors).find(([kw]) => inner.toUpperCase().includes(kw));
                                        return (
                                            <span key={partIdx} className={`font-black ${kwColor ? kwColor[1] : 'text-[var(--text-primary)]'}`}>
                                                {inner}
                                            </span>
                                        );
                                    }
                                    return <span key={partIdx}>{part}</span>;
                                });
                                // Style specific line prefixes
                                const isConfirmLine = line.startsWith('**Xác nhận') || line.startsWith('**Confirmations');
                                const isContraLine = line.startsWith('**⚠️');
                                const isBrainLine = line.startsWith('🧠') || line.startsWith('📊');
                                const isSizeLine = line.startsWith('💰');
                                const isEmoji = line.match(/^[🔴🟠🟡✅⚠️🚫⏸️🟡]/);
                                return (
                                    <div key={lineIdx} className={`${isConfirmLine || isContraLine ? 'mt-2 pt-2 border-t border-[var(--glass-border)]' : ''} ${isBrainLine ? 'text-[12px] font-semibold' : ''} ${isSizeLine ? 'mt-1 text-amber-400 font-bold text-[11px]' : ''} ${isEmoji && !isBrainLine ? 'pl-2' : ''}`}>
                                        {rendered}
                                    </div>
                                );
                            });
                        };

                        return (
                            <motion.div
                                key={step.id}
                                initial={{ opacity: 0, x: -12 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: index * 0.08, duration: 0.3 }}
                                className={`group relative flex items-stretch gap-0 rounded-xl border ${s.border} ${s.glow} backdrop-blur-sm transition-all duration-200 hover:scale-[1.01] hover:shadow-lg cursor-default overflow-hidden`}
                            >
                                {/* Gradient Accent Bar */}
                                <div className={`w-1.5 flex-shrink-0 bg-gradient-to-b ${s.accent} rounded-l-xl`} />

                                {/* Step Number Badge */}
                                <div className="flex items-start gap-3 p-4 flex-1 min-w-0">
                                    <div className={`flex-shrink-0 w-9 h-9 ${s.badge} rounded-lg flex items-center justify-center text-white font-black text-sm shadow-lg`}>
                                        {step.id}
                                    </div>

                                    {/* Content */}
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 mb-2 flex-wrap">
                                            <span className="text-[13px] font-black text-[var(--text-primary)] uppercase tracking-tight leading-tight">{step.title}</span>
                                            <span className={`text-[9px] font-black px-2 py-0.5 rounded-full border ${s.chipBg} uppercase tracking-wider`}>
                                                {s.chip}
                                            </span>
                                        </div>
                                        <div className="border-t border-[var(--glass-border)] pt-2 mt-1">
                                            <div className="text-[13px] text-[var(--text-secondary)] leading-relaxed font-medium space-y-0.5">
                                                {renderFormattedText(step.detail)}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Glow dot */}
                                <div className={`absolute top-4 right-4 w-2 h-2 rounded-full ${s.dot} transition-all group-hover:scale-150`} />
                            </motion.div>
                        );
                    })}
                </div>

                {/* SECTION 1.5: MARKET GEOMETRY (LUXALGO STYLE) */}
                {(premiumDiscount || mtfLevels || compression) && (
                    <>
                        <SectionHeader icon={Brain} title={isVi ? "1.5 HÌNH HỌC THỊ TRƯỜNG (INSTITUTIONAL)" : "1.5 MARKET GEOMETRY"} color="text-amber-500" />
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 ml-4">
                            {premiumDiscount && (
                                <div className="bg-[var(--bg-surface)] p-4 rounded-xl border border-[var(--glass-border)] relative overflow-hidden shadow-sm">
                                    <div className="text-xs font-black text-[var(--text-muted)] uppercase mb-3">{isVi ? 'ĐỊNH GIÁ (PREMIUM/DISCOUNT)' : 'Premium/Discount'}</div>
                                    <div className="space-y-2">
                                        <div className="h-3 w-full bg-gradient-to-r from-emerald-500 via-blue-500 to-rose-500 rounded relative shadow-inner border border-white/10">
                                            <div className="absolute left-1/2 -translate-x-1/2 top-0 bottom-0 w-px bg-white/30 z-0" title="Equilibrium" />
                                            <div
                                                className="absolute top-1/2 -translate-y-1/2 w-4 h-4 bg-white rounded-full border-2 border-[var(--bg-dark)] shadow-[0_0_10px_rgba(255,255,255,0.3)] z-10 transition-all"
                                                style={{ left: `${Math.min(100, Math.max(0, ((data.reportData.entryPrice - premiumDiscount.low) / (premiumDiscount.high - premiumDiscount.low)) * 100))}%` }}
                                            />
                                        </div>
                                        <div className="flex justify-between items-start text-[9px] font-black uppercase tracking-tighter">
                                            <div className="text-emerald-500 flex flex-col">
                                                <span>{isVi ? 'VÙNG RẺ' : 'DISCOUNT'}</span>
                                                <span className="text-[var(--text-primary)] font-mono opacity-70">${premiumDiscount.low.toLocaleString()}</span>
                                            </div>
                                            <div className="text-blue-400 self-center opacity-50">{isVi ? 'CÂN BẰNG' : 'EQ'}</div>
                                            <div className="text-rose-500 flex flex-col text-right">
                                                <span>{isVi ? 'VÙNG ĐẮT' : 'PREMIUM'}</span>
                                                <span className="text-[var(--text-primary)] font-mono opacity-70">${premiumDiscount.high.toLocaleString()}</span>
                                            </div>
                                        </div>
                                        <div className="mt-2 text-[10px] italic text-[var(--text-muted)] border-t border-[var(--glass-border)] pt-2 font-medium">
                                            {isVi ? (
                                                <>🎯 Điểm vào nằm ở vùng <span className={premiumDiscount.zone === 'Premium' ? 'text-rose-500' : (premiumDiscount.zone === 'Discount' ? 'text-emerald-500' : 'text-blue-400')}>
                                                    {premiumDiscount.zone === 'Premium' ? 'CỰC ĐẮT' : (premiumDiscount.zone === 'Discount' ? 'CỰC RẺ' : 'CÂN BẰNG')}
                                                </span>.</>
                                            ) : `Target entry is in ${premiumDiscount.zone} zone.`}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {mtfLevels && (
                                <div className="bg-[var(--bg-surface)] p-4 rounded-xl border border-[var(--glass-border)] shadow-sm">
                                    <div className="text-xs font-black text-[var(--text-muted)] uppercase mb-3">{isVi ? 'Mức Đa Khung (MTF)' : 'MTF Levels'}</div>
                                    <div className="space-y-2">
                                        <div className="flex justify-between text-xs">
                                            <span className="text-blue-400 font-black uppercase">{isVi ? 'Đỉnh Ngày' : 'DAILY HIGH'}</span>
                                            <span className="text-[var(--text-primary)] font-mono font-bold">${mtfLevels.daily.high.toLocaleString()}</span>
                                        </div>
                                        <div className="flex justify-between text-xs">
                                            <span className="text-blue-400 font-black uppercase">{isVi ? 'Đáy Ngày' : 'DAILY LOW'}</span>
                                            <span className="text-[var(--text-primary)] font-mono font-bold">${mtfLevels.daily.low.toLocaleString()}</span>
                                        </div>
                                        <div className="flex justify-between text-xs border-t border-[var(--glass-border)] pt-2 mt-2">
                                            <span className="text-amber-500 font-black uppercase">{isVi ? 'Giá Cân Bằng' : 'AVG EQUILIBRIUM'}</span>
                                            <span className="text-[var(--text-primary)] font-mono font-bold">${premiumDiscount?.equilibrium.toLocaleString()}</span>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {compression && (
                                <div className="col-span-full bg-amber-500/10 border-2 border-amber-500/40 p-4 rounded-xl flex items-center gap-4 shadow-sm">
                                    <Zap className="text-amber-500 animate-pulse" size={24} />
                                    <div>
                                        <div className="text-xs font-black text-amber-600 uppercase mb-1">{isVi ? '⚠️ HÀNH ĐỘNG GIÁ NÉN (COMPRESSION)' : '⚠️ PRICE COMPRESSION'}</div>
                                        <div className="text-sm text-amber-900 font-bold">{compression.description}</div>
                                    </div>
                                </div>
                            )}

                            {sweeps && sweeps.length > 0 && (
                                <div className="col-span-full bg-indigo-500/10 border border-indigo-500/30 p-4 rounded-xl shadow-sm">
                                    <div className="text-xs font-black text-indigo-600 uppercase mb-3">{isVi ? 'QUÉT THANH KHOẢN GẦN ĐÂY' : 'RECENT LIQUIDITY SWEEPS'}</div>
                                    <div className="flex flex-wrap gap-2">
                                        {sweeps.slice(0, 3).map((s, i) => (
                                            <div key={i} className={`text-[10px] font-black px-3 py-1.5 rounded-lg border shadow-sm ${s.type === 'BULLISH_SWEEP' ? 'bg-emerald-600 text-white border-emerald-500' : 'bg-rose-600 text-white border-rose-500'}`}>
                                                {isVi ? (s.type === 'BULLISH_SWEEP' ? 'QUÉT ĐÁY 🚀' : 'QUÉT ĐỈNH 📉') : s.type} @ ${s.price.toLocaleString()}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </>
                )}

                {/* SECTION 2: BEHAVIOR CHECK */}
                <SectionHeader icon={History} title={isVi ? "2️⃣ SOI GƯƠNG LỊCH SỬ" : "2️⃣ BEHAVIOR REFLECTION"} color="text-purple-600" />
                <div className="bg-purple-500/5 border border-purple-500/20 rounded-lg p-4 space-y-3">
                    <div className="flex items-start gap-3">
                        <div className="p-2 bg-purple-500/10 rounded-lg text-purple-600">
                            <BarChart3 size={16} />
                        </div>
                        <div>
                            <div className="text-[var(--text-primary)] font-bold text-xs">{isVi ? 'Tâm lý thị trường phối hợp:' : 'Psychology Alignment:'}</div>
                            <div className="text-[var(--text-muted)] text-[11px] mt-1">
                                {isVi ? 'Dựa trên trạng thái lệnh gần đây của bạn:' : 'Based on your recent trading state:'}
                                <span className={`ml-1 font-bold ${psychology?.score > 80 ? 'text-[var(--success)]' : (psychology?.score > 60 ? 'text-[var(--warning)]' : 'text-[var(--danger)]')}`}>
                                    {psychology?.status} ({psychology?.score}/100)
                                </span>
                            </div>
                        </div>
                    </div>

                    {psychology?.warnings.map((warn, i) => (
                        <div key={i} className="flex items-start gap-3 bg-[var(--bg-surface)] p-2 rounded border border-[var(--glass-border)]">
                            <AlertTriangle size={16} className={warn.severity === 'HIGH' || warn.severity === 'CRITICAL' ? 'text-rose-500' : 'text-yellow-500'} />
                            <div className="text-[11px] text-[var(--text-secondary)] italic">
                                {isVi ? warn.message.vi : warn.message.en}
                            </div>
                        </div>
                    ))}
                </div>

                {/* SECTION 3: EXECUTION PLAN */}
                <div className="flex items-center justify-between mt-6 mb-4">
                    <SectionHeader icon={Crosshair} title={isVi ? "3️⃣ KẾ HOẠCH HÀNH ĐỘNG" : "3️⃣ EXECUTION PLAN"} color="text-emerald-600" />
                    <div className="flex items-center gap-2">
                        <div className={`text-xs font-black px-2.5 py-1 rounded border ${reportData.planStyle === 'SCALP' ? 'text-fuchsia-500 border-fuchsia-500/30' : 'text-indigo-500 border-indigo-500/30'}`}>
                            {reportData.planStyle === 'SCALP' ? (isVi ? 'ĐÁNH NGẮN' : 'SCALP') : (isVi ? 'ĐÁNH DÀI' : 'SWING')}
                        </div>
                        <div className={`text-xs font-black px-4 py-1.5 rounded-full border shadow-lg ${reportData.tradeBias === 'BULLISH' ? 'bg-emerald-600 text-white border-emerald-500/50' : (reportData.tradeBias === 'BEARISH' ? 'bg-rose-600 text-white border-rose-500/50' : 'bg-amber-600 text-white border-amber-500/50 animate-pulse')}`}>
                            {reportData.tradeBias === 'BULLISH' ? (isVi ? '🚀 CHỜ MUA' : '🚀 WAIT BUY') : (reportData.tradeBias === 'BEARISH' ? (isVi ? '📉 CHỜ BÁN' : '📉 WAIT SELL') : (isVi ? '⏳ ĐỢI TÍN HIỆU RÕ RÀNG' : '⏳ WAITING FOR TREND'))}
                        </div>
                    </div>
                </div>
                <div className="grid grid-cols-2 gap-4 mb-6">
                    {/* Entry - Full Width */}
                    <div className={`col-span-2 relative overflow-hidden p-5 rounded-2xl border-2 ${reportData.tradeBias === 'BULLISH' ? 'bg-emerald-600/10 border-emerald-500/50 shadow-[0_0_15px_rgba(16,185,129,0.1)]' : 'bg-rose-600/10 border-rose-500/50 shadow-[0_0_15px_rgba(244,63,94,0.1)]'}`}>
                        <div className={`absolute -top-px -right-px px-3 py-1 text-[11px] font-black text-white shadow-xl rounded-bl-xl ${reportData.tradeBias === 'BULLISH' ? 'bg-emerald-600' : reportData.tradeBias === 'BEARISH' ? 'bg-rose-600' : 'bg-amber-600'}`}>
                            {reportData.tradeBias === 'BULLISH' ? (isVi ? 'CHỜ MUA' : 'WAIT BUY') : reportData.tradeBias === 'BEARISH' ? (isVi ? 'CHỜ BÁN' : 'WAIT SELL') : (isVi ? 'CHỜ' : 'WAIT')}
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)] uppercase font-black mb-1 tracking-widest">{isVi ? 'ĐIỂM VÀO (ENTRY)' : 'ENTRY'}</div>
                        <div className={`${reportData.tradeBias === 'BULLISH' ? 'text-emerald-500' : 'text-rose-500'} font-black text-3xl font-mono`}>
                            ${action?.price?.toLocaleString()}
                        </div>
                    </div>

                    {/* Stop Loss Options - Grouped */}
                    <div className="col-span-2 relative overflow-hidden p-5 rounded-2xl border-2 bg-gradient-to-br from-rose-600/10 to-orange-600/10 border-rose-500/40">
                        <div className="absolute top-0 right-0 px-2 py-1 text-[10px] font-black bg-rose-600 text-white uppercase tracking-tighter rounded-bl-xl shadow-lg">
                            {isVi ? 'DỪNG LỖ (2 LỰA CHỌN)' : 'STOP LOSS (2 OPTIONS)'}
                        </div>
                        <div className="text-[11px] text-rose-400 uppercase font-black mb-3 tracking-widest">{isVi ? 'CHỌN MỘT TRONG HAI' : 'CHOOSE ONE'}</div>
                        <div className="grid grid-cols-2 gap-3">
                            <div className="bg-rose-600/20 p-3 rounded-xl border border-rose-500/30">
                                <div className="text-[10px] text-rose-300 uppercase font-bold mb-1">{isVi ? 'SL1: Cấu trúc' : 'SL1: Structure'}</div>
                                <div className="text-rose-400 font-black text-2xl font-mono">${action?.sl1?.toLocaleString()}</div>
                                {projections?.sl1 && <div className="text-[11px] font-black text-rose-500/80 mt-1">{formatPnL(projections.sl1.pnlSL)}</div>}
                                <div className="text-[9px] text-rose-300/60 mt-1">{isVi ? 'Theo OB/Swing' : 'Based on OB/Swing'}</div>

                            </div>
                            <div className="bg-orange-600/20 p-3 rounded-xl border border-orange-500/30">
                                <div className="text-[10px] text-orange-300 uppercase font-bold mb-1">{isVi ? 'SL2: R:R' : 'SL2: Fixed R:R'}</div>
                                <div className="text-orange-400 font-black text-2xl font-mono">${action?.sl2?.toLocaleString()}</div>
                                {projections?.sl2 && <div className="text-[11px] font-black text-orange-500/80 mt-1">{formatPnL(projections.sl2.pnlSL)}</div>}
                                <div className="text-[9px] text-orange-300/60 mt-1">{isVi ? 'Cố định 1-1.5%' : 'Fixed 1-1.5%'}</div>

                            </div>
                        </div>
                    </div>

                    {/* TP1 */}
                    <div className="relative overflow-hidden bg-blue-600/5 p-5 rounded-2xl border-2 border-blue-500/30 shadow-[0_0_15px_rgba(59,130,246,0.1)]">
                        <div className="absolute top-0 right-0 px-2 py-1 text-[10px] font-black bg-blue-600 text-white uppercase tracking-tighter rounded-bl-xl shadow-lg">
                            {isVi ? 'MỤC TIÊU 1 (R:R)' : 'TARGET 1 (R:R)'}
                        </div>
                        <div className="text-[11px] text-blue-400 uppercase font-black mb-1 tracking-widest">{isVi ? 'CHỐT LỜI TP1' : 'TAKE PROFIT 1'}</div>
                        <div className="text-blue-500 font-black text-3xl font-mono">${action?.tp?.toLocaleString()}</div>
                        {projections?.tp1 && <div className="text-sm font-black text-emerald-400 mt-1">{formatPnL(projections.tp1.pnlTP)}</div>}
                        <div className="text-[10px] text-blue-400/60 mt-2">R:R 1:{(() => { const slDist = Math.abs(action?.price - action?.sl1); return slDist > 0 ? (Math.abs(action?.tp - action?.price) / slDist).toFixed(1) : 'N/A'; })()}</div>

                    </div>

                    {/* TP2 */}
                    <div className="relative overflow-hidden bg-cyan-600/5 p-5 rounded-2xl border-2 border-cyan-500/30 shadow-[0_0_15px_rgba(6,182,212,0.1)]">
                        <div className="absolute top-0 right-0 px-2 py-1 text-[10px] font-black bg-cyan-600 text-white uppercase tracking-tighter rounded-bl-xl shadow-lg">
                            {isVi ? 'MỤC TIÊU 2 (CẤU TRÚC)' : 'TARGET 2 (STRUCTURE)'}
                        </div>
                        <div className="text-[11px] text-cyan-400 uppercase font-black mb-1 tracking-widest">{isVi ? 'CHỐT LỜI TP2' : 'TAKE PROFIT 2'}</div>
                        <div className="text-cyan-500 font-black text-3xl font-mono">${action?.tp2?.toLocaleString()}</div>
                        {projections?.tp2 && <div className="text-sm font-black text-emerald-400 mt-1">{formatPnL(projections.tp2.pnlTP)}</div>}
                        <div className="text-[10px] text-cyan-400/60 mt-2">R:R 1:{(() => { const slDist = Math.abs(action?.price - action?.sl1); return slDist > 0 ? (Math.abs(action?.tp2 - action?.price) / slDist).toFixed(1) : 'N/A'; })()}</div>

                    </div>

                    {/* v26.0: Projected Outcomes Section */}
                    {projections && (
                        <div className="col-span-2 mt-4 bg-gradient-to-br from-indigo-500/5 to-cyan-500/5 border border-indigo-500/20 rounded-2xl p-6 shadow-sm overflow-hidden relative">
                            <div className="absolute top-0 right-0 px-3 py-1 bg-indigo-600 text-white text-[9px] font-black uppercase tracking-widest rounded-bl-xl">
                                {isVi ? 'DỰ TÍNH KẾT QUẢ' : 'ESTIMATED OUTCOMES'}
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div className="space-y-4">
                                    <div className="text-[10px] font-black text-indigo-400 uppercase tracking-widest border-b border-indigo-500/20 pb-2">
                                        {isVi ? 'KỊCH BẢN CHỐT LỜI (PnL)' : 'PROFIT SCENARIOS'}
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-xs text-[var(--text-secondary)] font-bold">{isVi ? 'Lợi nhuận tại TP1:' : 'Profit at TP1:'}</span>
                                        <span className="text-emerald-400 font-black font-mono text-base">{formatPnL(projections.tp1.pnlTP)}</span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-xs text-[var(--text-secondary)] font-bold">{isVi ? 'Lợi nhuận tại TP2:' : 'Profit at TP2:'}</span>
                                        <span className="text-emerald-400 font-black font-mono text-base">{formatPnL(projections.tp2.pnlTP)}</span>
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <div className="text-[10px] font-black text-rose-400 uppercase tracking-widest border-b border-rose-500/20 pb-2">
                                        {isVi ? 'RỦI RO & PHÍ (FEES)' : 'RISK & FEES'}
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-xs text-[var(--text-secondary)] font-bold">{isVi ? 'Rủi ro tại SL1:' : 'Risk at SL1:'}</span>
                                        <span className="text-rose-400 font-black font-mono text-base">{formatPnL(projections.sl1.pnlSL)}</span>
                                    </div>
                                    <div className="flex justify-between items-center bg-indigo-500/10 p-2 rounded-lg border border-indigo-500/20">
                                        <span className="text-[10px] text-indigo-300 font-black uppercase tracking-widest">{isVi ? 'Phí giao dịch (Entry+Exit):' : 'Trading Fees (Total):'}</span>
                                        <span className="text-indigo-400 font-black font-mono text-xs">{formatCurrency(projections.tp1.totalFees)}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="mt-6 pt-4 border-t border-[var(--glass-border)] flex justify-between items-center">
                                <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
                                    <span className="text-[9px] text-[var(--text-muted)] font-black uppercase tracking-[0.2em]">
                                        {isVi ? 'GIÁ TRỊ VỊ THẾ DỰ KIẾN:' : 'ESTIMATED NOTIONAL VALUE:'}
                                    </span>
                                </div>
                                <span className="text-xs font-black text-[var(--text-primary)] font-mono">
                                    {formatCurrency(projections.tp1.notional)}
                                </span>
                            </div>
                        </div>
                    )}
                </div>


                {/* SECTION 3.5: SMART SETTINGS */}
                <div className="grid grid-cols-2 gap-3 mb-6">
                    <div className="bg-indigo-500/5 border border-indigo-500/20 rounded-lg p-3">
                        <div className="flex justify-between items-center text-xs mb-2">
                            <span className="text-[var(--text-muted)] font-bold text-[10px] uppercase">{isVi ? 'ĐÒN BẨY' : 'LEVERAGE'}</span>
                            <div className="flex items-center gap-1.5">
                                <span className="text-indigo-400 font-black text-sm">{action?.smartSettings?.leverage || action?.leverage || 20}x</span>
                                <span className={`text-[9px] px-1 py-0.5 rounded border ${action?.smartSettings?.levReason === 'MANUAL' ? 'bg-amber-500/20 text-amber-500 border-amber-500/30' : 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30'}`}>
                                    {action?.smartSettings?.levReason || 'AI'}
                                </span>
                            </div>
                        </div>
                        {reportData.personalization && (
                            <div className="text-[10px] text-[var(--text-muted)] flex justify-between border-t border-[var(--glass-border)] pt-1.5 mt-1.5">
                                <span>{isVi ? 'Thói quen:' : 'Avg Habit:'}</span>
                                <span className="text-[var(--text-secondary)] font-mono">{reportData.personalization.avgLeverage}x</span>
                            </div>
                        )}
                    </div>

                    <div className="bg-fuchsia-500/5 border border-fuchsia-500/20 rounded-lg p-3">
                        <div className="flex justify-between items-center text-xs mb-2">
                            <span className="text-[var(--text-muted)] font-bold text-[10px] uppercase">{isVi ? 'KHỐI LƯỢNG' : 'VOLUME'}</span>
                            <div className="flex items-center gap-1.5">
                                <span className="text-fuchsia-400 font-black text-sm">
                                    {action?.smartSettings?.volume || action?.fixedLot || (isVi ? `${(action?.riskPercent * 100).toFixed(1)}%` : `${(action?.riskPercent * 100).toFixed(1)}%`)}
                                </span>
                                <span className={`text-[9px] px-1 py-0.5 rounded border ${action?.smartSettings?.volReason === 'MANUAL' ? 'bg-amber-500/20 text-amber-500 border-amber-500/30' : 'bg-fuchsia-500/20 text-fuchsia-300 border-fuchsia-500/30'}`}>
                                    {action?.smartSettings?.volReason || 'AI'}
                                </span>
                            </div>
                        </div>
                        {reportData.personalization && (
                            <div className="text-[10px] text-[var(--text-muted)] flex justify-between border-t border-[var(--glass-border)] pt-1.5 mt-1.5">
                                <span>{isVi ? 'Thói quen:' : 'Avg Habit:'}</span>
                                <span className="text-[var(--text-secondary)] font-mono">{reportData.personalization.avgLot}</span>
                            </div>
                        )}
                    </div>
                </div>

                {/* AUTO-ARCHIVE STATUS INDICATOR */}
                <div className="w-full mb-6 p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 flex items-center justify-center gap-2">
                    <CheckCircle2 size={16} className="text-emerald-400" />
                    <span className="text-emerald-400 font-bold text-xs uppercase tracking-widest">
                        {isVi ? 'ĐÃ TỰ ĐỘNG ĐỐI SOÁT & LƯU TRỮ' : 'AUTO-ARCHIVED & AUDITED'}
                    </span>
                </div>

                {/* SECTION 4: RISK MANAGEMENT */}
                <SectionHeader icon={ShieldCheck} title={isVi ? "4️⃣ QUẢN TRỊ RỦI RO ĐỘNG" : "4️⃣ DYNAMIC RISK MANAGEMENT"} color="text-amber-600" />
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-amber-500/5 border border-amber-500/20 rounded-xl p-4 shadow-sm">
                        <div className="flex justify-between items-center text-sm">
                            <span className="text-[var(--text-muted)] font-black">{isVi ? '👉 KHỐI LƯỢNG (LOT):' : '👉 RECOMMENDED LOT:'}</span>
                            <span className="text-amber-600 font-extrabold text-lg">
                                {action?.smartSettings?.volume
                                    ? `${action.smartSettings.volume} Lot`
                                    : action?.fixedLot
                                        ? `${action.fixedLot} Lot`
                                        : action?.marginUSDT
                                            ? `$${action.marginUSDT} USDT`
                                            : `${(action?.riskPercent * 100).toFixed(1)}% ${isVi ? 'Vốn' : 'Risk'}`}
                            </span>
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)] mt-2 font-medium italic text-center">
                            {isVi ? `* ${action?.smartSettings?.volReason === 'MANUAL' ? 'Đã áp dụng cấu hình thủ công.' : 'AI đã tự động tối ưu volume dựa trên tâm lý.'}` : `* ${action?.smartSettings?.volReason === 'MANUAL' ? 'Applied manual configuration.' : 'Volume optimized based on IQ.'}`}
                        </div>
                    </div>

                    <div className="bg-orange-500/5 border border-orange-500/20 rounded-xl p-4 shadow-sm">
                        <div className="flex justify-between items-center text-sm">
                            <span className="text-[var(--text-muted)] font-black">{isVi ? '⚡ ĐÒN BẨY (LEVERAGE):' : '⚡ LEVERAGE:'}</span>
                            <span className="text-orange-600 font-extrabold text-lg">
                                x{action?.smartSettings?.leverage || action?.leverage || 20}
                            </span>
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)] mt-2 font-medium italic text-center">
                            {isVi ? `* ${action?.smartSettings?.levReason === 'MANUAL' ? 'Đã áp dụng đòn bẩy thủ công.' : 'Tự động khớp với cài đặt hoặc tài sản.'}` : `* ${action?.smartSettings?.levReason === 'MANUAL' ? 'Applied manual leverage.' : 'Auto-matched with settings or asset.'}`}
                        </div>
                    </div>

                    <div className="bg-cyan-500/5 border border-cyan-500/20 rounded-xl p-4 shadow-sm">
                        <div className="text-xs text-cyan-600 font-black uppercase mb-3 flex items-center gap-2">
                            <Brain size={14} /> {isVi ? 'CHỈ SỐ TIẾN HÓA:' : 'EVOLUTION STATUS:'}
                        </div>
                        <div className="flex justify-between items-center text-xs mb-1.5">
                            <span className="text-[var(--text-muted)] font-bold">{isVi ? 'Độ dãn SL (Buffer):' : 'SL Buffer:'}</span>
                            <span className="text-cyan-600 font-black text-sm">x{reportData.evolvedParams?.slBuffer.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between items-center text-xs">
                            <span className="text-[var(--text-muted)] font-bold">{isVi ? 'Tỷ lệ RR tối ưu:' : 'Optimal R:R:'}</span>
                            <span className="text-cyan-600 font-black text-sm">1:{activeRR}</span>
                        </div>
                    </div>
                </div>

                {/* SECTION 5: LIQUIDITY TARGETS (LuxAlgo Style) */}
                {(reportData.liquidityTargets?.highs.length > 0 || reportData.liquidityTargets?.lows.length > 0) && (
                    <>
                        <SectionHeader icon={AlertTriangle} title={isVi ? "5️⃣ MỤC TIÊU THANH KHOẢN" : "5️⃣ LIQUIDITY TARGETS"} color="text-rose-600" />
                        <div className="space-y-2 mb-6">
                            {reportData.liquidityTargets.highs.map((eq, i) => (
                                <div key={`eqh-${i}`} className="flex items-center justify-between bg-rose-500/10 border border-rose-500/20 p-2 rounded text-[10px]">
                                    <span className="text-rose-600 font-bold">EQH (Equal Highs) - Sell Side Liquidity</span>
                                    <span className="text-[var(--text-primary)] font-mono">${eq.price.toLocaleString()}</span>
                                </div>
                            ))}
                            {reportData.liquidityTargets.lows.map((eq, i) => (
                                <div key={`eql-${i}`} className="flex items-center justify-between bg-emerald-500/10 border border-emerald-500/20 p-2 rounded text-[10px]">
                                    <span className="text-emerald-600 font-bold">EQL (Equal Lows) - Buy Side Liquidity</span>
                                    <span className="text-[var(--text-primary)] font-mono">${eq.price.toLocaleString()}</span>
                                </div>
                            ))}
                        </div>
                    </>
                )}

            </>)}{/* END FUTURES TAB */}

            {/* === SPOT TAB CONTENT === */}
            {reportTab === 'spot' && reportData.spotAnalysis && reportData.spotAnalysis.success && (() => {
                const spot = reportData.spotAnalysis;
                const trendColors = {
                    'STRONG_UPTREND': { bg: 'bg-emerald-600', text: 'text-emerald-400', border: 'border-emerald-500/40', label: isVi ? '🚀 TĂNG MẠNH' : '🚀 STRONG UP' },
                    'UPTREND': { bg: 'bg-emerald-500', text: 'text-emerald-400', border: 'border-emerald-500/30', label: isVi ? '📈 TĂNG' : '📈 UPTREND' },
                    'SIDEWAYS': { bg: 'bg-amber-500', text: 'text-amber-400', border: 'border-amber-500/30', label: isVi ? '➡️ ĐI NGANG' : '➡️ SIDEWAYS' },
                    'DOWNTREND': { bg: 'bg-rose-500', text: 'text-rose-400', border: 'border-rose-500/30', label: isVi ? '📉 GIẢM' : '📉 DOWNTREND' },
                    'STRONG_DOWNTREND': { bg: 'bg-rose-600', text: 'text-rose-400', border: 'border-rose-500/40', label: isVi ? '💥 GIẢM MẠNH' : '💥 STRONG DOWN' },
                    'MIXED': { bg: 'bg-amber-500', text: 'text-amber-400', border: 'border-amber-500/30', label: isVi ? '🔀 HỖN HỢP' : '🔀 MIXED' },
                    'UNKNOWN': { bg: 'bg-gray-500', text: 'text-gray-400', border: 'border-gray-500/30', label: '❓' }
                };
                const overallTC = trendColors[spot.trends.overall] || trendColors['UNKNOWN'];
                const d1TC = trendColors[spot.trends.d1?.trend] || trendColors['UNKNOWN'];

                return (
                    <>
                        <SectionHeader icon={Activity} title={isVi ? "📊 PHÂN TÍCH SPOT (ĐẦU TƯ DÀI HẠN)" : "📊 SPOT ANALYSIS (LONG-TERM)"} color="text-teal-500" />

                        {/* Spot Header: Trend + EMA 200 Overview */}
                        <div className="bg-gradient-to-br from-teal-500/5 to-cyan-500/5 border-2 border-teal-500/30 rounded-2xl p-6 mb-4 relative overflow-hidden">
                            <div className="absolute top-0 right-0 px-3 py-1 bg-teal-600 text-white text-[9px] font-black uppercase tracking-widest rounded-bl-xl shadow-lg">
                                EMA 200 • DCA STRATEGY
                            </div>

                            {/* Overall Trend Badge */}
                            <div className="flex items-center gap-4 mb-5">
                                <div className={`px-4 py-2 rounded-xl ${overallTC.bg} text-white font-black text-sm shadow-lg`}>
                                    {overallTC.label}
                                </div>
                                {/* Price Position Badge v2.0 */}
                                {spot.pricePosition && (() => {
                                    const posColors = {
                                        'W1_ELITE_BOTTOM': 'bg-emerald-600 border-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.4)]',
                                        'D1_PULLBACK_VALUE': 'bg-emerald-500 border-emerald-400',
                                        'CAPITULATION': 'bg-emerald-700 border-emerald-400',
                                        'ACCUMULATION': 'bg-emerald-500 border-emerald-400',
                                        'FAIR_VALUE': 'bg-blue-500 border-blue-400',
                                        'DISTRIBUTION': 'bg-amber-500 border-amber-400',
                                        'EUPHORIA': 'bg-rose-600 border-rose-400 shadow-[0_0_15px_rgba(225,29,72,0.4)]',
                                        'PREMIUM': 'bg-amber-500 border-amber-400',
                                        'DISCOUNT': 'bg-emerald-500 border-emerald-400',
                                    };
                                    const pc = posColors[spot.pricePosition.zone] || 'bg-gray-500 border-gray-400';
                                    return (
                                        <div className={`px-4 py-2 rounded-xl ${pc} text-white font-black text-sm shadow-lg border`}>
                                            {isVi ? spot.pricePosition.zoneLabel.vi : spot.pricePosition.zoneLabel.en}
                                        </div>
                                    );
                                })()}
                                <div className="text-[var(--text-muted)] text-xs">
                                    {isVi ? 'Vị trí giá so với EMA 200' : 'Price position vs EMA 200'}
                                </div>
                            </div>

                            {/* EMA 200 Dashboard */}
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                                {[
                                    { label: 'W1', ema: spot.ema200.w1, trend: spot.trends.w1 },
                                    { label: 'D1', ema: spot.ema200.d1, trend: spot.trends.d1 },
                                    { label: '4H', ema: spot.ema200.h4, trend: spot.trends.h4 },
                                    { label: '1H', ema: spot.ema200.h1, trend: spot.trends.h1 }
                                ].map(tf => {
                                    const tc = tf.trend ? (trendColors[tf.trend.trend] || trendColors['UNKNOWN']) : trendColors['UNKNOWN'];
                                    const isAbove = tf.ema ? spot.currentPrice > tf.ema : null;
                                    return (
                                        <div key={tf.label} className={`bg-[var(--bg-surface)] p-3 rounded-xl border ${tc.border} shadow-sm`}>
                                            <div className="flex justify-between items-center mb-2">
                                                <span className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-widest">{tf.label}</span>
                                                {tf.trend && (
                                                    <span className={`text-[9px] font-black px-1.5 py-0.5 rounded ${tc.bg} text-white`}>
                                                        {tf.trend.trend.replace('STRONG_', '').replace('_', ' ')}
                                                    </span>
                                                )}
                                            </div>
                                            <div className="text-[var(--text-primary)] font-mono font-bold text-sm">
                                                {tf.ema ? `$${tf.ema.toLocaleString()}` : 'N/A'}
                                            </div>
                                            {isAbove !== null && (
                                                <div className={`text-[9px] mt-1 font-bold ${isAbove ? 'text-emerald-400' : 'text-rose-400'}`}>
                                                    {isAbove
                                                        ? (isVi ? '▲ Giá trên EMA' : '▲ Price above EMA')
                                                        : (isVi ? '▼ Giá dưới EMA' : '▼ Price below EMA')}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Current Price vs EMA 200 Cycle Bar */}
                            <div className="bg-[var(--bg-surface)] p-3 rounded-xl border border-[var(--glass-border)]">
                                <div className="flex justify-between items-center text-xs mb-2">
                                    <span className="text-[var(--text-muted)] font-black uppercase tracking-tighter">
                                        {isVi ? 'PHÂN TÍCH CHU KỲ (Statistical Z-Score)' : 'CYCLE ANALYSIS (Statistical Z-Score)'}
                                    </span>
                                    <span className={`font-black font-mono ${spot.recommendation.zScore >= 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
                                        Z: {spot.recommendation.zScore > 0 ? '+' : ''}{spot.recommendation.zScore}
                                    </span>
                                </div>
                                <div className="h-3 w-full bg-gradient-to-r from-rose-500 via-blue-500 to-rose-500 rounded relative overflow-hidden">
                                    {/* Emerald center zone for fair value */}
                                    <div className="absolute left-1/3 right-1/3 top-0 bottom-0 bg-emerald-500/20 z-0" />
                                    <div className="absolute left-1/2 -translate-x-1/2 top-0 bottom-0 w-px bg-white/40 z-0" title="EMA 200" />
                                    <div
                                        className="absolute top-1/2 -translate-y-1/2 w-4 h-4 bg-white rounded-full border-2 border-[var(--bg-dark)] shadow-[0_0_10px_rgba(255,255,255,0.6)] z-10 transition-all duration-700"
                                        style={{ left: `${Math.min(95, Math.max(5, 50 + spot.recommendation.zScore * 15))}%` }}
                                    />
                                </div>
                                <div className="flex justify-between text-[9px] text-[var(--text-muted)] mt-1 font-black uppercase tracking-tighter">
                                    <div className="flex flex-col items-start translate-y-[-2px]">
                                        <span className="text-rose-400">{isVi ? '💀 CẬP ĐÁY' : '💀 CYC BOTTOM'}</span>
                                        <span className="text-[8px] font-mono text-white/40">${spot.boundaries?.cycleLow?.toLocaleString()}</span>
                                    </div>
                                    <span className="text-white/40">{isVi ? 'TRUNG TÂM (EMA)' : 'CENTER (EMA)'}</span>
                                    <div className="flex flex-col items-end translate-y-[-2px]">
                                        <span className="text-rose-400">{isVi ? '🚨 CHẠM ĐỈNH' : '🚨 CYC TOP'}</span>
                                        <span className="text-[8px] font-mono text-white/40">${spot.boundaries?.cycleHigh?.toLocaleString()}</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* AI Recommendation Card - Cycle Aware */}
                        <motion.div
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            className={`mb-4 p-5 rounded-2xl border-2 ${spot.recommendation.urgency === 'HIGH'
                                ? 'bg-gradient-to-r from-amber-500/10 to-orange-500/10 border-amber-500/40'
                                : 'bg-gradient-to-r from-teal-500/5 to-cyan-500/5 border-teal-500/30'
                                } shadow-lg relative overflow-hidden`}
                        >
                            <div className={`absolute top-0 right-0 px-3 py-1 text-[10px] font-black text-white rounded-bl-xl shadow-lg ${spot.recommendation.urgency === 'HIGH' ? 'bg-amber-600' : (spot.recommendation.urgency === 'MEDIUM' ? 'bg-teal-600' : 'bg-blue-600')
                                }`}>
                                {spot.recommendation.urgency === 'HIGH' ? '🔥 ' : ''}
                                {isVi ? 'CHIẾN LƯỢC CHU KỲ' : 'CYCLE STRATEGY'}
                            </div>
                            <div className="flex items-center gap-3 mb-3 mt-2">
                                <div className={`text-lg font-black ${spot.recommendation.action.includes('MUA') || spot.recommendation.action.includes('BUY') || spot.recommendation.action.includes('TÍCH')
                                    ? 'text-emerald-400'
                                    : spot.recommendation.action.includes('BÁN') || spot.recommendation.action.includes('SELL')
                                        ? 'text-rose-400'
                                        : 'text-blue-400'
                                    }`}>
                                    {spot.recommendation.action}
                                </div>
                                <div className="px-2 py-0.5 rounded-full bg-blue-500/20 border border-blue-500/30 text-[9px] text-blue-400 font-bold">
                                    Z-Score: {spot.recommendation.zScore}
                                </div>
                                {spot.recommendation.compression?.isCompressed && (
                                    <div className="px-2 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-500/30 text-[9px] text-indigo-400 font-black animate-pulse">
                                        {isVi ? '💎 NÉN' : '💎 COMP'}
                                    </div>
                                )}
                            </div>
                            <div className="text-[12px] text-[var(--text-secondary)] leading-relaxed font-medium">
                                {spot.recommendation.reasoning}
                            </div>
                        </motion.div>

                        {/* DCA Buy & Sell Zones - Side by Side */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                            {/* DCA BUY ZONES */}
                            <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-2xl p-4 shadow-sm">
                                <div className="text-xs font-black text-emerald-500 uppercase tracking-widest mb-3 flex items-center gap-2">
                                    <TrendingUp size={14} />
                                    {isVi ? 'VÙNG DCA MUA (TÍCH SẢN)' : 'DCA BUY ZONES'}
                                </div>
                                <div className="space-y-2">
                                    {spot.dcaBuyZones.map(zone => (
                                        <div
                                            key={zone.id}
                                            className={`flex items-center justify-between p-2.5 rounded-xl border transition-all ${zone.isActive
                                                ? 'bg-emerald-500/15 border-emerald-500/40 shadow-[0_0_8px_rgba(16,185,129,0.15)]'
                                                : zone.isFarAbove
                                                    ? 'bg-[var(--bg-surface)] border-[var(--glass-border)] opacity-40'
                                                    : 'bg-[var(--bg-surface)] border-[var(--glass-border)]'
                                                }`}
                                        >
                                            <div className="flex items-center gap-2">
                                                <span className={`w-7 h-7 rounded-lg flex items-center justify-center text-[10px] font-black ${zone.isActive ? 'bg-emerald-600 text-white' : 'bg-[var(--bg-darker)] text-[var(--text-muted)]'
                                                    }`}>
                                                    {zone.id}
                                                </span>
                                                <div>
                                                    <div className="text-[var(--text-primary)] font-mono font-bold text-sm">
                                                        ${zone.price.toLocaleString()}
                                                    </div>
                                                    <div className="text-[9px] text-[var(--text-muted)]">
                                                        {isVi ? zone.label : zone.labelEn} ({zone.distanceFromCurrent > 0 ? `giá hiện tại cao hơn ${zone.distanceFromCurrent}%` : `${isVi ? '✅ Đã tới vùng mua' : '✅ Reached'}`})
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <div className="text-emerald-400 font-black text-sm">{zone.allocation}%</div>
                                                <div className="text-[8px] text-[var(--text-muted)] uppercase">{isVi ? 'Phân bổ' : 'Alloc'}</div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* DCA SELL ZONES */}
                            <div className="bg-rose-500/5 border border-rose-500/20 rounded-2xl p-4 shadow-sm">
                                <div className="text-xs font-black text-rose-500 uppercase tracking-widest mb-3 flex items-center gap-2">
                                    <BarChart3 size={14} />
                                    {isVi ? 'VÙNG DCA BÁN (CHỐT LỜI)' : 'DCA SELL ZONES'}
                                </div>
                                <div className="space-y-2">
                                    {spot.dcaSellZones.map(zone => (
                                        <div
                                            key={zone.id}
                                            className={`flex items-center justify-between p-2.5 rounded-xl border transition-all ${zone.isActive
                                                ? 'bg-rose-500/15 border-rose-500/40 shadow-[0_0_8px_rgba(244,63,94,0.15)]'
                                                : zone.isFarBelow
                                                    ? 'bg-[var(--bg-surface)] border-[var(--glass-border)] opacity-40'
                                                    : 'bg-[var(--bg-surface)] border-[var(--glass-border)]'
                                                }`}
                                        >
                                            <div className="flex items-center gap-2">
                                                <span className={`w-7 h-7 rounded-lg flex items-center justify-center text-[10px] font-black ${zone.isActive ? 'bg-rose-600 text-white' : 'bg-[var(--bg-darker)] text-[var(--text-muted)]'
                                                    }`}>
                                                    {zone.id}
                                                </span>
                                                <div>
                                                    <div className="text-[var(--text-primary)] font-mono font-bold text-sm">
                                                        ${zone.price.toLocaleString()}
                                                    </div>
                                                    <div className="text-[9px] text-[var(--text-muted)]">
                                                        {isVi ? zone.label : zone.labelEn} ({zone.distanceFromCurrent > 0 ? `giá cần tăng thêm +${zone.distanceFromCurrent}%` : `${isVi ? '✅ Đã tới vùng bán' : '✅ Reached'}`})
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <div className="text-rose-400 font-black text-sm">{zone.allocation}%</div>
                                                <div className="text-[8px] text-[var(--text-muted)] uppercase">{isVi ? 'Phân bổ' : 'Alloc'}</div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Historical Stats */}
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
                            <div className="bg-[var(--bg-surface)] p-3 rounded-xl border border-[var(--glass-border)] text-center">
                                <div className="text-[9px] text-[var(--text-muted)] font-black uppercase tracking-widest mb-1">
                                    {isVi ? 'THỜI GIAN TRÊN EMA' : 'TIME ABOVE EMA'}
                                </div>
                                <div className="text-emerald-400 font-black text-lg font-mono">{spot.historicalStats.abovePercent}%</div>
                            </div>
                            <div className="bg-[var(--bg-surface)] p-3 rounded-xl border border-[var(--glass-border)] text-center">
                                <div className="text-[9px] text-[var(--text-muted)] font-black uppercase tracking-widest mb-1">
                                    {isVi ? 'THỜI GIAN DƯỚI EMA' : 'TIME BELOW EMA'}
                                </div>
                                <div className="text-rose-400 font-black text-lg font-mono">{spot.historicalStats.belowPercent}%</div>
                            </div>
                            <div className="bg-[var(--bg-surface)] p-3 rounded-xl border border-[var(--glass-border)] text-center">
                                <div className="text-[9px] text-[var(--text-muted)] font-black uppercase tracking-widest mb-1">
                                    {isVi ? 'PULLBACK TỐI ĐA' : 'MAX PULLBACK'}
                                </div>
                                <div className="text-amber-400 font-black text-lg font-mono">-{spot.historicalStats.maxPullbackPct}%</div>
                            </div>
                            <div className="bg-[var(--bg-surface)] p-3 rounded-xl border border-[var(--glass-border)] text-center">
                                <div className="text-[9px] text-[var(--text-muted)] font-black uppercase tracking-widest mb-1">
                                    {isVi ? 'KHOẢNG CÁCH TB' : 'AVG DISTANCE'}
                                </div>
                                <div className="text-blue-400 font-black text-lg font-mono">{spot.historicalStats.avgDistancePct}%</div>
                            </div>
                        </div>
                    </>
                );
            })()}

            {/* SECTION 6: DATA FOR EVOLUTION */}
            <SectionHeader icon={Zap} title={isVi ? "6️⃣ DỮ LIỆU ĐỂ TIẾN HÓA" : "6️⃣ DATA FOR EVOLUTION"} color="text-cyan-600" />
            <div className="relative group">
                <pre className="bg-[var(--bg-darker)] p-3 rounded-lg text-[10px] text-cyan-600/80 break-all whitespace-pre-wrap border border-cyan-500/20">
                    {evolutionData}
                </pre>
                <button
                    onClick={() => copyToClipboard(evolutionData)}
                    className="absolute top-2 right-2 p-1.5 bg-cyan-500/20 hover:bg-cyan-500/40 rounded transition-colors"
                >
                    <Check size={14} className="text-cyan-600" />
                </button>
            </div>

            <div className="mt-8 pt-4 border-t border-[var(--glass-border)] text-center">
                <div className="text-[9px] text-[var(--text-muted)] flex items-center justify-center gap-1">
                    <CheckCircle2 size={10} /> {isVi ? 'PHÂN TÍCH AI v28.0 | TỰ ĐỘNG HOÀN TOÀN | CHUẨN SMC' : 'AI ANALYSIS v28.0 | FULLY AUTOMATED | SMC COMPLIANT'}
                </div>
            </div>
        </div >
    );
};

export default AICompanionReport;
