import { CheckSquare, Square, Edit2, Trash2, Image as ImageIcon } from 'lucide-react';
import { EmotionBadge } from '../fun/EmotionPicker';

/**
 * TradeTable - Trade history table component
 * Extracted from HistoryPage.jsx
 * 
 * @param {object} props
 * @param {Array} props.trades - List of trades to display
 * @param {Array} props.selectedTrades - List of selected trade IDs
 * @param {object} props.tradeSttMap - Map of trade ID to STT (index number)
 * @param {object} props.appConfig - App configuration
 * @param {function} props.onSelect - Handle trade selection
 * @param {function} props.onSelectAll - Handle select all
 * @param {function} props.onEdit - Handle edit trade
 * @param {function} props.onDelete - Handle delete trade
 * @param {function} props.onViewImage - Handle view image
 * @param {function} props.formatCurrency - Currency formatter
 * @param {function} props.formatDateTime - DateTime formatter
 * @param {function} props.formatPrice - Price formatter
 * @param {boolean} props.hasActiveFilters - Whether filters are active
 * @param {string} props.activeTab - Current tab ('futures' or 'spot')
 */
export default function TradeTable({
    trades = [],
    selectedTrades = [],
    tradeSttMap = {},
    appConfig = {},
    onSelect,
    onSelectAll,
    onEdit,
    onDelete,
    onViewImage,
    formatCurrency,
    formatDateTime,
    formatPrice,
    hasActiveFilters = false,
    activeTab = 'futures'
}) {
    const isAllSelected = selectedTrades.length === trades.length && trades.length > 0;

    return (
        <div className="overflow-x-auto">
            <table className="w-full">
                <thead>
                    <tr className="border-b border-[var(--glass-border)]">
                        <th className="text-center py-3 px-4 w-12">
                            <button
                                onClick={onSelectAll}
                                className="text-slate-400 hover:text-blue-400 transition-colors"
                            >
                                {isAllSelected ? (
                                    <CheckSquare size={18} />
                                ) : (
                                    <Square size={18} />
                                )}
                            </button>
                        </th>
                        <th className="text-center py-3 px-2 text-text-secondary font-semibold w-12">STT</th>
                        <th className="text-left py-3 px-2 text-text-secondary font-semibold whitespace-nowrap">
                            {appConfig.language === 'vi' ? 'Cặp & Trạng thái' : 'Pair & Status'}
                        </th>
                        <th className="text-right py-3 px-2 text-text-secondary font-semibold whitespace-nowrap">
                            {appConfig.language === 'vi' ? 'Giá Vào / Thoát' : 'Entry / Exit'}
                        </th>
                        <th className="text-right py-3 px-2 text-text-secondary font-semibold whitespace-nowrap">
                            {appConfig.language === 'vi' ? 'Lợi nhuận (PnL / %)' : 'PnL / %'}
                        </th>
                        <th className="text-right py-3 px-2 text-text-secondary font-semibold whitespace-nowrap">
                            {appConfig.language === 'vi' ? 'Khối lượng' : 'Volume'}
                        </th>
                        <th className="text-left py-3 px-2 text-text-secondary font-semibold whitespace-nowrap">
                            {appConfig.language === 'vi' ? 'Thời gian (Mở / Đóng)' : 'Time (Open / Close)'}
                        </th>
                        <th className="text-center py-3 px-2 text-text-secondary font-semibold">
                            {appConfig.language === 'vi' ? 'T.Tác' : 'Action'}
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {trades.length === 0 ? (
                        <tr>
                            <td colSpan="12" className="text-center py-12 text-text-secondary">
                                {hasActiveFilters
                                    ? (appConfig.language === 'vi' ? 'Không tìm thấy giao dịch phù hợp với bộ lọc' : 'No trades found matching filters')
                                    : activeTab === 'futures'
                                        ? (appConfig.language === 'vi' ? 'Chưa có lệnh Futures/Swap nào. Nhấn "Thêm lệnh" hoặc "Đồng bộ"!' : 'No Futures/Swap trades. Click "Add Trade" or "Sync"!')
                                        : (appConfig.language === 'vi' ? 'Chưa có lệnh Spot nào. Nhấn "Thêm lệnh" để bắt đầu!' : 'No Spot trades. Click "Add Trade" to start!')
                                }
                            </td>
                        </tr>
                    ) : (
                        trades.map((trade, index) => (
                            <tr
                                key={`${trade.id}-${index}`}
                                className={`
                                    border-b border-[var(--glass-border)] transition-all duration-200 hover:bg-[var(--glass-border)]
                                    ${trade.pnl > 0 ? 'table-row-profit' : trade.pnl < 0 ? 'table-row-loss' : ''}
                                    ${selectedTrades.includes(trade.id) ? 'bg-blue-500/10' : ''}
                                `}
                            >
                                <td className="py-3 px-4 text-center">
                                    <button
                                        onClick={() => onSelect(trade.id)}
                                        className="text-text-secondary hover:text-blue-400 transition-colors"
                                    >
                                        {selectedTrades.includes(trade.id) ? (
                                            <CheckSquare size={18} className="text-blue-400" />
                                        ) : (
                                            <Square size={18} />
                                        )}
                                    </button>
                                </td>
                                <td className="py-3 px-2 text-center text-[var(--text-secondary)] font-mono text-[10px]">
                                    {tradeSttMap[trade.id]}
                                </td>
                                <td className="py-3 px-2">
                                    <div className="flex flex-col">
                                        <div className="flex items-center gap-2">
                                            <span className="font-bold text-[var(--text-primary)] whitespace-nowrap">{trade.symbol}</span>
                                            <span className="text-[10px] text-[var(--text-secondary)] font-medium">
                                                {trade.status || 'Đã đóng'}
                                            </span>
                                        </div>
                                        <div className="flex gap-1 items-center mt-0.5">
                                            <span className={`text-[9px] px-1 rounded font-bold uppercase ${trade.type === 'FUTURES' || trade.type === 'SWAP' ? 'bg-[var(--accent)]/10 text-[var(--accent)]' : 'bg-[var(--primary)]/10 text-[var(--primary)]'}`}>
                                                {trade.type}
                                            </span>
                                            <span className={`text-[9px] px-1 rounded font-bold uppercase ${trade.side === 'buy' ? 'bg-[var(--success)]/10 text-[var(--success)]' : 'bg-[var(--danger)]/10 text-[var(--danger)]'}`}>
                                                {trade.side === 'buy' ? 'Long' : 'Short'}
                                            </span>
                                            {trade.leverage > 1 && <span className="text-[9px] text-[var(--warning)] font-bold">{trade.leverage}x</span>}
                                        </div>
                                    </div>
                                </td>
                                <td className="py-3 px-2 text-right">
                                    <div className="flex flex-col font-mono text-[10px]">
                                        <span className="text-[var(--text-primary)]">{formatPrice(trade.entryPrice)}</span>
                                        <span className="text-[var(--text-secondary)]">{formatPrice(trade.exitPrice)}</span>
                                    </div>
                                </td>
                                <td className="py-3 px-2 text-right">
                                    <div className="flex flex-col whitespace-nowrap">
                                        <span className={`font-bold ${trade.pnl > 0 ? 'text-[var(--success)]' : trade.pnl < 0 ? 'text-[var(--danger)]' : 'text-[var(--text-secondary)]'}`}>
                                            {trade.pnl > 0 ? '+' : ''}{formatCurrency(trade.pnl)}
                                        </span>
                                        <span className={`text-[10px] font-bold ${trade.pnlRatio >= 0 ? 'text-[var(--success)]' : 'text-[var(--danger)]'}`}>
                                            {trade.pnlRatio ? `${trade.pnlRatio > 0 ? '+' : ''}${trade.pnlRatio.toFixed(2)}%` : '0.00%'}
                                        </span>
                                    </div>
                                </td>
                                <td className="py-3 px-2 text-right">
                                    <div className="flex flex-col text-[10px] whitespace-nowrap">
                                        <span className="text-[var(--text-primary)]">{formatCurrency(trade.volume)}</span>
                                        <span className="text-[var(--text-secondary)] italic text-[9px]">{appConfig.language === 'vi' ? 'Đã đóng' : 'Closed'}</span>
                                    </div>
                                </td>
                                <td className="py-3 px-2">
                                    <div className="flex flex-col font-mono text-[9px] text-[var(--text-secondary)] whitespace-nowrap">
                                        <span className="text-[var(--text-primary)]">{formatDateTime(trade.openTime)}</span>
                                        <span className="text-[var(--text-secondary)]">{formatDateTime(trade.closeTime || trade.date)}</span>
                                    </div>
                                </td>
                                <td className="py-3 px-2">
                                    <div className="flex gap-2 justify-center items-center">
                                        {/* Emotion Badge */}
                                        {trade.emotion && <EmotionBadge emotionId={trade.emotion} language={appConfig.language} />}
                                        {trade.images && trade.images.length > 0 ? (
                                            <button
                                                onClick={() => onViewImage(trade.images[0])}
                                                className="p-1 bg-[var(--warning)]/20 hover:bg-[var(--warning)]/30 text-[var(--warning)] rounded relative"
                                            >
                                                <ImageIcon size={12} />
                                                <span className="absolute -top-1.5 -right-1.5 bg-[var(--warning)] text-white text-[7px] w-3 h-3 rounded-full flex items-center justify-center font-bold">
                                                    {trade.images.length}
                                                </span>
                                            </button>
                                        ) : (
                                            <button
                                                onClick={() => onEdit(trade)}
                                                className="p-1 bg-[var(--primary)]/10 text-[var(--primary)]/30 rounded"
                                            >
                                                <ImageIcon size={12} />
                                            </button>
                                        )}
                                        <div className="flex gap-1 border-l border-[var(--glass-border)] pl-2">
                                            <button onClick={() => onEdit(trade)} className="p-1 bg-[var(--primary)]/20 hover:bg-[var(--primary)]/30 text-[var(--primary)] rounded transition-colors">
                                                <Edit2 size={12} />
                                            </button>
                                            <button onClick={() => onDelete(trade.id)} className="p-1 bg-[var(--danger)]/20 hover:bg-[var(--danger)]/30 text-[var(--danger)] rounded transition-colors">
                                                <Trash2 size={12} />
                                            </button>
                                        </div>
                                    </div>
                                </td>
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
        </div>
    );
}
