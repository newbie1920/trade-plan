import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, TrendingUp, TrendingDown, Clock, DollarSign, Target, StopCircle, MessageSquare, Image as ImageIcon, Save, Edit3 } from 'lucide-react';
import { store } from '../../lib/store';

/**
 * Trade Detail Modal - Hiển thị chi tiết lệnh với ghi chú, ảnh, entry/TP/SL
 */
export default function TradeDetailModal({ trade, onClose, onUpdate, currency = 'USDT', rate = 25450, language = 'vi' }) {
    const isVi = language === 'vi';
    const [isEditing, setIsEditing] = useState(false);
    const [note, setNote] = useState(trade?.note || '');
    const [reason, setReason] = useState(trade?.reason || ''); // Lý do thắng/thua
    const [imageUrl, setImageUrl] = useState(trade?.imageUrl || '');
    const [entry, setEntry] = useState(trade?.entryPrice || '');
    const [exit, setExit] = useState(trade?.exitPrice || ''); // Giá đóng lệnh thực tế
    const [tp, setTp] = useState(trade?.takeProfit || '');
    const [sl, setSl] = useState(trade?.stopLoss || '');

    if (!trade) return null;

    const formatValue = (val) => {
        const numVal = parseFloat(val) || 0;
        if (currency === 'VND') {
            return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(numVal * rate);
        }
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(numVal);
    };

    const isProfit = parseFloat(trade.pnl) >= 0;
    const tradeDate = new Date(trade.date);

    const handleSave = async () => {
        const updatedTrade = {
            ...trade,
            note,
            reason,
            imageUrl,
            entryPrice: entry,
            exitPrice: exit,
            takeProfit: tp,
            stopLoss: sl
        };

        if (onUpdate) {
            await onUpdate(updatedTrade);
        }
        setIsEditing(false);
    };

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/70 backdrop-blur-md"
                onClick={onClose}
            >
                <motion.div
                    initial={{ scale: 0.9, opacity: 0, y: 20 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    exit={{ scale: 0.9, opacity: 0, y: 20 }}
                    transition={{ type: 'spring', damping: 25 }}
                    className="glass-card w-full max-w-2xl max-h-[90vh] overflow-hidden rounded-3xl shadow-2xl bg-[var(--bg-card)] border border-[var(--glass-border)]"
                    onClick={e => e.stopPropagation()}
                >
                    {/* Header */}
                    <div className={`p-5 border-b border-[var(--glass-border)] flex justify-between items-center ${isProfit ? 'bg-emerald-500/10' : 'bg-red-500/10'}`}>
                        <div className="flex items-center gap-4">
                            <div className={`p-3 rounded-xl ${trade.side === 'buy' ? 'bg-emerald-500/20' : 'bg-red-500/20'}`}>
                                {trade.side === 'buy' ? (
                                    <TrendingUp className="text-emerald-500" size={28} />
                                ) : (
                                    <TrendingDown className="text-rose-600" size={28} />
                                )}
                            </div>
                            <div>
                                <h3 className="text-2xl font-bold text-[var(--text-primary)]">{trade.symbol}</h3>
                                <div className="flex items-center gap-2 mt-1">
                                    <span className={`text-xs px-2 py-0.5 rounded font-bold uppercase ${trade.side === 'buy' ? 'bg-emerald-500/20 text-emerald-500' : 'bg-red-500/20 text-rose-600'}`}>
                                        {trade.side === 'buy' ? 'LONG' : 'SHORT'}
                                    </span>
                                    <span className="text-xs text-[var(--text-secondary)]">{trade.type}</span>
                                    <span className="text-xs text-[var(--text-secondary)] flex items-center gap-1">
                                        <Clock size={12} />
                                        {tradeDate.toLocaleDateString('vi-VN')} {tradeDate.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                </div>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => setIsEditing(!isEditing)}
                                className={`p-2 rounded-xl transition-colors ${isEditing ? 'bg-blue-500/20 text-blue-500' : 'hover:bg-[var(--bg-surface)] text-[var(--text-secondary)]'}`}
                            >
                                <Edit3 size={20} />
                            </button>
                            <button onClick={onClose} className="p-2 hover:bg-[var(--bg-surface)] rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors">
                                <X size={24} />
                            </button>
                        </div>
                    </div>

                    {/* Content */}
                    <div className="p-6 overflow-y-auto max-h-[60vh] space-y-5 custom-scrollbar">
                        {/* PnL Display */}
                        <div className={`p-5 rounded-2xl ${isProfit ? 'bg-emerald-500/10 border border-emerald-500/30' : 'bg-red-500/10 border border-red-500/30'}`}>
                            <p className="text-sm text-[var(--text-secondary)] mb-1">
                                {isVi ? 'Lợi nhuận thực tế (PnL)' : 'Actual Realized Profit (PnL)'}
                            </p>
                            <p className={`text-3xl font-black ${isProfit ? 'text-emerald-500' : 'text-rose-600'}`}>
                                {isProfit ? '+' : ''}{formatValue(trade.pnl)}
                            </p>
                            <p className="text-xs text-[var(--text-secondary)] mt-1">
                                {isVi ? 'Khối lượng' : 'Volume'}: {formatValue(trade.volume)}
                            </p>
                        </div>

                        {/* Entry/Exit/TP/SL Grid */}
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                            <div className="glass p-3 rounded-xl border border-[var(--glass-border)]">
                                <div className="flex items-center gap-2 mb-2">
                                    <DollarSign size={12} className="text-blue-500" />
                                    <span className="text-[10px] font-bold text-[var(--text-secondary)] uppercase">Entry</span>
                                </div>
                                {isEditing ? (
                                    <input
                                        type="text"
                                        value={entry}
                                        onChange={e => setEntry(e.target.value)}
                                        className="w-full bg-[var(--bg-surface)] border border-[var(--glass-border)] rounded-lg px-2 py-1 text-xs text-[var(--text-primary)]"
                                        placeholder="0.00"
                                    />
                                ) : (
                                    <p className="text-sm font-bold text-[var(--text-primary)]">{entry || trade.entryPrice || '-'}</p>
                                )}
                            </div>
                            <div className="glass p-3 rounded-xl border border-purple-500/30 bg-purple-500/5">
                                <div className="flex items-center gap-2 mb-2">
                                    <X size={12} className="text-purple-500" />
                                    <span className="text-[10px] font-bold text-purple-500 uppercase">Exit</span>
                                </div>
                                {isEditing ? (
                                    <input
                                        type="text"
                                        value={exit}
                                        onChange={e => setExit(e.target.value)}
                                        className="w-full bg-[var(--bg-surface)] border border-purple-500/30 rounded-lg px-2 py-1 text-xs text-purple-500"
                                        placeholder="Giá đóng"
                                    />
                                ) : (
                                    <p className="text-sm font-bold text-purple-500">{exit || trade.exitPrice || '-'}</p>
                                )}
                            </div>
                            <div className="glass p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5">
                                <div className="flex items-center gap-2 mb-2">
                                    <Target size={12} className="text-emerald-500" />
                                    <span className="text-[10px] font-bold text-emerald-500 uppercase">TP (Target)</span>
                                </div>
                                {isEditing ? (
                                    <input
                                        type="text"
                                        value={tp}
                                        onChange={e => setTp(e.target.value)}
                                        className="w-full bg-[var(--bg-surface)] border border-emerald-500/30 rounded-lg px-2 py-1 text-xs text-emerald-500"
                                        placeholder="0.00"
                                    />
                                ) : (
                                    <p className="text-sm font-bold text-emerald-500">{tp || trade.takeProfit || '-'}</p>
                                )}
                            </div>
                            <div className="glass p-3 rounded-xl border border-red-500/30 bg-red-500/5">
                                <div className="flex items-center gap-2 mb-2">
                                    <StopCircle size={12} className="text-rose-600" />
                                    <span className="text-[10px] font-bold text-rose-600 uppercase">SL (Stop)</span>
                                </div>
                                {isEditing ? (
                                    <input
                                        type="text"
                                        value={sl}
                                        onChange={e => setSl(e.target.value)}
                                        className="w-full bg-[var(--bg-surface)] border border-red-500/30 rounded-lg px-2 py-1 text-xs text-rose-600"
                                        placeholder="0.00"
                                    />
                                ) : (
                                    <p className="text-sm font-bold text-rose-600">{sl || trade.stopLoss || '-'}</p>
                                )}
                            </div>
                        </div>


                        {/* Reason for Win/Loss */}
                        <div className="glass p-4 rounded-xl border border-[var(--glass-border)]">
                            <div className="flex items-center gap-2 mb-3">
                                <MessageSquare size={16} className={isProfit ? 'text-emerald-500' : 'text-rose-600'} />
                                <span className="text-sm font-bold text-[var(--text-primary)]">
                                    {isVi ? (isProfit ? 'Lý do thắng' : 'Lý do thua') : (isProfit ? 'Winning Reason' : 'Losing Reason')}
                                </span>
                            </div>
                            {isEditing ? (
                                <textarea
                                    value={reason}
                                    onChange={e => setReason(e.target.value)}
                                    className="w-full bg-[var(--bg-surface)] border border-[var(--glass-border)] rounded-lg px-3 py-2 text-sm min-h-[80px] resize-none text-[var(--text-primary)]"
                                    placeholder={isVi ? (isProfit ? "Phân tích đúng xu hướng, đặt TP hợp lý..." : "Vào lệnh sớm, không đợi xác nhận...") : (isProfit ? "Correct trend analysis, good TP..." : "Entry too early, no confirmation...")}
                                />
                            ) : (
                                <p className="text-sm text-[var(--text-secondary)] whitespace-pre-wrap">
                                    {reason || trade.reason || <span className="italic opacity-50">{isVi ? 'Chưa có ghi chú. Click ✏️ để thêm.' : 'No notes. Click ✏️ to add.'}</span>}
                                </p>
                            )}
                        </div>

                        {/* Note */}
                        <div className="glass p-4 rounded-xl border border-[var(--glass-border)]">
                            <div className="flex items-center gap-2 mb-3">
                                <Edit3 size={16} className="text-blue-500" />
                                <span className="text-sm font-bold text-[var(--text-primary)]">{isVi ? 'Ghi chú thêm' : 'Additional Notes'}</span>
                            </div>
                            {isEditing ? (
                                <textarea
                                    value={note}
                                    onChange={e => setNote(e.target.value)}
                                    className="w-full bg-[var(--bg-surface)] border border-[var(--glass-border)] rounded-lg px-3 py-2 text-sm min-h-[60px] resize-none text-[var(--text-primary)]"
                                    placeholder={isVi ? "Thêm ghi chú về lệnh này..." : "Add notes about this trade..."}
                                />
                            ) : (
                                <p className="text-sm text-[var(--text-secondary)] whitespace-pre-wrap">
                                    {note || trade.note || <span className="italic opacity-50">{isVi ? 'Chưa có ghi chú.' : 'No notes.'}</span>}
                                </p>
                            )}
                        </div>

                        {/* Screenshot */}
                        <div className="glass p-4 rounded-xl border border-[var(--glass-border)]">
                            <div className="flex items-center gap-2 mb-3">
                                <ImageIcon size={16} className="text-purple-500" />
                                <span className="text-sm font-bold text-[var(--text-primary)]">{isVi ? 'Ảnh phân tích' : 'Analysis Screenshot'}</span>
                            </div>
                            {isEditing ? (
                                <input
                                    type="text"
                                    value={imageUrl}
                                    onChange={e => setImageUrl(e.target.value)}
                                    className="w-full bg-[var(--bg-surface)] border border-[var(--glass-border)] rounded-lg px-3 py-2 text-sm text-[var(--text-primary)]"
                                    placeholder={isVi ? "Dán URL ảnh hoặc đường dẫn local..." : "Paste image URL or local path..."}
                                />
                            ) : imageUrl || trade.imageUrl ? (
                                <img
                                    src={imageUrl || trade.imageUrl}
                                    alt="Trade analysis"
                                    className="w-full rounded-xl border border-[var(--glass-border)] max-h-[300px] object-contain bg-[var(--bg-surface)]"
                                    onError={(e) => {
                                        e.target.style.display = 'none';
                                    }}
                                />
                            ) : (
                                <p className="text-sm text-[var(--text-secondary)] italic opacity-50">{isVi ? 'Chưa có ảnh. Click ✏️ để thêm URL.' : 'No image. Click ✏️ to add URL.'}</p>
                            )}
                        </div>

                        {/* Emotion Badge */}
                        {trade.emotion && (
                            <div className="flex items-center gap-2">
                                <span className="text-xs text-[var(--text-secondary)]">Tâm lý:</span>
                                <span className={`text-xs px-3 py-1 rounded-full font-bold ${trade.emotion === 'confident' ? 'bg-green-500/20 text-emerald-600' :
                                    trade.emotion === 'fomo' ? 'bg-yellow-500/20 text-amber-600' :
                                        trade.emotion === 'revenge' ? 'bg-red-500/20 text-rose-600' :
                                            trade.emotion === 'calm' ? 'bg-blue-500/20 text-blue-600' :
                                                'bg-gray-500/20 text-[var(--text-secondary)]'
                                    }`}>
                                    {trade.emotion === 'confident' ? '😎 Tự tin' :
                                        trade.emotion === 'fomo' ? '😰 FOMO' :
                                            trade.emotion === 'revenge' ? '😤 Trả thù' :
                                                trade.emotion === 'calm' ? '😌 Bình tĩnh' :
                                                    trade.emotion}
                                </span>
                            </div>
                        )}
                    </div>

                    {/* Footer - Save Button */}
                    {isEditing && (
                        <div className="p-4 border-t border-[var(--glass-border)] bg-[var(--bg-card)]/40">
                            <button
                                onClick={handleSave}
                                className="w-full py-3 px-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg"
                            >
                                <Save size={18} />
                                {isVi ? 'Lưu thay đổi' : 'Save Changes'}
                            </button>
                        </div>
                    )}
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
}
