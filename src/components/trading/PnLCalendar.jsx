import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, X, TrendingUp, TrendingDown, Calendar as CalendarIcon, Target, Zap } from 'lucide-react';
import { LunarCalendar } from '@dqcai/vn-lunar';
import TradeDetailModal from './TradeDetailModal';
import { motion, AnimatePresence } from 'framer-motion';

const PnLCalendar = ({ trades, currentDate, onMonthChange, currency, rate, onTradeUpdate, language = 'vi' }) => {
    const isVi = language === 'vi';
    const [selectedDayData, setSelectedDayData] = useState(null);
    const [selectedTrade, setSelectedTrade] = useState(null);

    // Helper to get days in month
    const getDaysInMonth = (year, month) => {
        return new Date(year, month + 1, 0).getDate();
    };

    // Helper to get day of week for first day (Monday start)
    const getFirstDayOfMonth = (year, month) => {
        let day = new Date(year, month, 1).getDay();
        return day === 0 ? 6 : day - 1;
    };

    const calendarData = useMemo(() => {
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();
        const daysInMonth = getDaysInMonth(year, month);
        const firstDay = getFirstDayOfMonth(year, month);

        const days = [];
        for (let i = 0; i < firstDay; i++) {
            days.push(null);
        }

        const pnlMap = {};
        const countMap = {};
        const tradesByDayMap = {};

        if (Array.isArray(trades)) {
            trades.forEach(trade => {
                if (!trade || !trade.date) return;
                const tDate = new Date(trade.date);
                if (isNaN(tDate.getTime())) return;

                if (tDate.getFullYear() === year && tDate.getMonth() === month) {
                    const day = tDate.getDate();
                    pnlMap[day] = (pnlMap[day] || 0) + (parseFloat(trade.pnl) || 0);
                    countMap[day] = (countMap[day] || 0) + 1;
                    if (!tradesByDayMap[day]) tradesByDayMap[day] = [];
                    tradesByDayMap[day].push(trade);
                }
            });
        }

        for (let i = 1; i <= daysInMonth; i++) {
            const lunar = LunarCalendar.fromSolar(i, month + 1, year);
            const isFirstOfLunarMonth = lunar.lunarDate.day === 1;

            days.push({
                day: i,
                pnl: pnlMap[i] || 0,
                count: countMap[i] || 0,
                hasTrade: pnlMap[i] !== undefined,
                dayTrades: tradesByDayMap[i] || [],
                lunarDay: lunar.lunarDate.day,
                lunarMonth: lunar.lunarDate.month,
                isLunarFirst: isFirstOfLunarMonth,
                isTet: lunar.lunarDate.day === 1 && lunar.lunarDate.month === 1
            });
        }

        return days;
    }, [trades, currentDate]);

    const formatValue = (val) => {
        if (currency === 'VND') {
            return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val * rate);
        }
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);
    };

    const monthNames = ["Tháng 1", "Tháng 2", "Tháng 3", "Tháng 4", "Tháng 5", "Tháng 6",
        "Tháng 7", "Tháng 8", "Tháng 9", "Tháng 10", "Tháng 11", "Tháng 12"];

    const nextMonth = () => {
        onMonthChange(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
    };

    const prevMonth = () => {
        onMonthChange(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
    };

    const handleDayClick = (data) => {
        if (data && data.hasTrade) {
            setSelectedDayData(data);
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="group relative glass-card p-8 rounded-[2.5rem] border border-[var(--glass-border)] bg-[var(--bg-card)] overflow-hidden shadow-2xl"
        >
            {/* Header */}
            <div className="relative flex flex-col md:flex-row justify-between items-center gap-6 mb-10 pb-6 border-b border-[var(--glass-border)]">
                <div className="flex items-center gap-4">
                    <div className="p-3 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
                        <CalendarIcon size={24} />
                    </div>
                    <div>
                        <h3 className="text-xl font-black text-[var(--text-primary)] uppercase tracking-wider italic">
                            {isVi ? 'Ma trận Giao dịch' : 'Trading Matrix'}
                        </h3>
                        <p className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-[0.2em]">
                            {isVi ? `Chu kỳ Tài chính ${currentDate.getFullYear()}` : `${currentDate.getFullYear()} Fiscal Cycle`}
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-6 bg-[var(--bg-surface)] p-2 rounded-2xl border border-[var(--glass-border)]">
                    <button onClick={prevMonth} className="p-2 hover:bg-[var(--glass-surface)] rounded-xl transition-all text-[var(--text-muted)] hover:text-[var(--text-primary)]">
                        <ChevronLeft size={20} />
                    </button>
                    <span className="text-sm font-black text-blue-500 uppercase tracking-widest min-w-[120px] text-center">
                        {monthNames[currentDate.getMonth()]}
                    </span>
                    <button onClick={nextMonth} className="p-2 hover:bg-[var(--glass-surface)] rounded-xl transition-all text-[var(--text-muted)] hover:text-[var(--text-primary)]">
                        <ChevronRight size={20} />
                    </button>
                </div>
            </div>

            {/* Days Headings */}
            <div className="grid grid-cols-7 gap-3 mb-4">
                {(isVi ? ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] : ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']).map(day => (
                    <div key={day} className="text-center text-[10px] font-black text-[var(--text-muted)] tracking-[0.2em]">
                        {day}
                    </div>
                ))}
            </div>

            {/* Calendar Grid */}
            <div className="grid grid-cols-7 gap-3">
                {calendarData.map((data, index) => {
                    if (!data) return <div key={`empty-${index}`} className="aspect-square bg-[var(--bg-surface)] rounded-2xl border border-[var(--glass-border)]"></div>;

                    const isProfit = data.pnl > 0;
                    const isLoss = data.pnl < 0;

                    const today = new Date();
                    const isToday = data.day === today.getDate() &&
                        currentDate.getMonth() === today.getMonth() &&
                        currentDate.getFullYear() === today.getFullYear();

                    let borderColor = 'border-[var(--glass-border)] bg-[var(--bg-card)]'; // Base
                    let glowColor = '';

                    if (data.hasTrade) {
                        if (isProfit) {
                            borderColor = 'border-emerald-500/50 bg-emerald-500/10';
                            glowColor = 'group-hover:shadow-[0_0_20px_rgba(16,185,129,0.25)]';
                        } else if (isLoss) {
                            borderColor = 'border-rose-500/50 bg-rose-500/10';
                            glowColor = 'group-hover:shadow-[0_0_20px_rgba(244,63,94,0.25)]';
                        }
                    }

                    return (
                        <motion.div
                            key={data.day}
                            whileHover={data.hasTrade ? { scale: 1.05, translateY: -4 } : {}}
                            onClick={() => handleDayClick(data)}
                            className={`group/cell aspect-square p-3 rounded-2xl border ${borderColor} flex flex-col justify-between relative transition-all duration-300
                                ${isToday ? 'ring-2 ring-indigo-500 shadow-[0_0_25px_rgba(99,102,241,0.4)] z-10 bg-indigo-500/10' : ''}
                                ${data.hasTrade ? `cursor-pointer hover:border-[var(--glass-border-hover)] hover:bg-[var(--bg-hover)] ${glowColor} z-20` : 'opacity-100'}`}
                        >
                            <div className="flex justify-between items-start">
                                <span className={`text-[12px] font-black ${isToday ? 'text-indigo-600' : 'text-[var(--text-primary)]'} ${data.isTet ? 'text-rose-600' : ''}`}>
                                    {data.day < 10 ? `0${data.day}` : data.day}
                                </span>
                                <span className={`text-[10px] font-bold ${data.isLunarFirst ? 'text-blue-600' : 'text-[var(--text-muted)]'}`}>
                                    {data.isLunarFirst ? `${data.lunarDay}/${data.lunarMonth}` : data.lunarDay}
                                </span>
                            </div>

                            {data.hasTrade && (
                                <div className="text-right flex flex-col items-end">
                                    <div className={`text-[11px] font-black tracking-tight ${isProfit ? 'text-[var(--success)]' : isLoss ? 'text-[var(--danger)]' : 'text-[var(--text-muted)]'}`}>
                                        {formatValue(data.pnl)}
                                    </div>
                                    <div className="flex items-center gap-1 mt-0.5">
                                        <div className={`w-1.5 h-1.5 rounded-full ${isProfit ? 'bg-[var(--success)]' : isLoss ? 'bg-[var(--danger)]' : 'bg-[var(--text-muted)]'}`} />
                                        <span className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-tighter">
                                            {data.count} {isVi ? 'LỆNH' : 'FX'}
                                        </span>
                                    </div>
                                </div>
                            )}
                        </motion.div>
                    );
                })}
            </div>

            {/* Daily Trades Modal */}
            <AnimatePresence>
                {selectedDayData && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xl"
                    >
                        <motion.div
                            initial={{ scale: 0.9, y: 20 }}
                            animate={{ scale: 1, y: 0 }}
                            exit={{ scale: 0.9, y: 20 }}
                            className="glass-card w-full max-w-xl max-h-[85vh] overflow-hidden flex flex-col rounded-[3rem] border border-[var(--glass-border)] shadow-2xl relative bg-[var(--bg-card)]"
                        >
                            {/* Modal Header Premium */}
                            <div className="p-8 border-b border-[var(--glass-border)] flex justify-between items-center bg-gradient-to-br from-indigo-500/10 to-transparent">
                                <div className="flex items-center gap-4">
                                    <div className="p-3 rounded-2xl bg-indigo-500/20 text-indigo-400">
                                        <Target size={24} />
                                    </div>
                                    <div>
                                        <h4 className="text-xl font-black text-[var(--text-primary)] uppercase italic tracking-tighter">
                                            {isVi ? 'Chi tiết giao dịch' : 'Mission Intelligence'}: {selectedDayData.day}/{currentDate.getMonth() + 1}
                                        </h4>
                                        <div className="flex items-center gap-2 mt-1">
                                            <span className={`text-xs font-black ${selectedDayData.pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                                {formatValue(selectedDayData.pnl)}
                                            </span>
                                            <span className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-widest">• {selectedDayData.count} {isVi ? 'LỆNH' : 'EXECUTIONS'}</span>
                                        </div>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setSelectedDayData(null)}
                                    className="p-3 hover:bg-[var(--glass-surface)] rounded-2xl transition-all text-[var(--text-muted)] hover:text-[var(--text-primary)] border border-[var(--glass-border)]"
                                >
                                    <X size={20} />
                                </button>
                            </div>

                            {/* Modal Content */}
                            <div className="p-8 overflow-y-auto no-scrollbar flex-1 space-y-4">
                                {selectedDayData.dayTrades.map((trade, idx) => (
                                    <motion.div
                                        key={idx}
                                        whileHover={{ scale: 1.02, x: 8 }}
                                        onClick={() => setSelectedTrade(trade)}
                                        className={`group/trade p-6 rounded-3xl border border-[var(--glass-border)] flex items-center justify-between transition-all cursor-pointer bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] hover:border-indigo-500/30 shadow-sm`}
                                    >
                                        <div className="flex items-center gap-5">
                                            <div className={`p-4 rounded-2xl shadow-inner ${trade.side === 'buy' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-500'}`}>
                                                {trade.side === 'buy' ? <TrendingUp size={24} /> : <TrendingDown size={24} />}
                                            </div>
                                            <div>
                                                <p className="font-black text-[var(--text-primary)] text-xl tracking-tighter uppercase italic">{trade.symbol}</p>
                                                <div className="flex items-center gap-2 mt-1">
                                                    <span className={`text-[9px] font-black px-2 py-0.5 rounded-md uppercase tracking-widest ${trade.side === 'buy' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}>
                                                        {trade.side === 'buy' ? 'LONG' : 'SHORT'}
                                                    </span>
                                                    <span className="text-[9px] font-black text-[var(--text-muted)] uppercase tracking-widest px-2 py-0.5 bg-[var(--glass-surface)] rounded-md">{trade.type}</span>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <p className={`text-xl font-black italic tracking-tighter ${parseFloat(trade.pnl) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                                {parseFloat(trade.pnl) > 0 ? '+' : ''}{formatValue(trade.pnl)}
                                            </p>
                                            <div className="flex items-center justify-end gap-1 mt-1 font-mono text-[9px] text-[var(--text-muted)]">
                                                <Zap size={10} className="text-indigo-400" />
                                                <span>VOL: {currency === 'VND' ? new Intl.NumberFormat('vi-VN').format(trade.volume * rate) + 'đ' : '$' + trade.volume}</span>
                                            </div>
                                        </div>
                                    </motion.div>
                                ))}
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Trade Detail Modal */}
            {selectedTrade && (
                <TradeDetailModal
                    trade={selectedTrade}
                    onClose={() => setSelectedTrade(null)}
                    onUpdate={async (updatedTrade) => {
                        if (onTradeUpdate) {
                            await onTradeUpdate(updatedTrade);
                        }
                        setSelectedTrade(null);
                    }}
                    currency={currency}
                    rate={rate}
                    language={language}
                />
            )}
        </motion.div>
    );
};
export default PnLCalendar;
