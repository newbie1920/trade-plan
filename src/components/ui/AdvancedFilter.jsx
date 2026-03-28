import { useState } from 'react';
import { X, Filter, Calendar, DollarSign } from 'lucide-react';

export default function AdvancedFilter({ onApply, onClose, language = 'vi' }) {
    const isVi = language === 'vi';
    const [filters, setFilters] = useState({
        dateFrom: '',
        dateTo: '',
        symbol: '',
        type: 'all',
        side: 'all',
        minPnl: '',
        maxPnl: '',
        minVolume: '',
        maxVolume: ''
    });

    const handleApply = () => {
        onApply(filters);
        onClose();
    };

    const handleReset = () => {
        const reset = {
            dateFrom: '',
            dateTo: '',
            symbol: '',
            type: 'all',
            side: 'all',
            minPnl: '',
            maxPnl: '',
            minVolume: '',
            maxVolume: ''
        };
        setFilters(reset);
        onApply(reset);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-fadeIn">
            <div className="relative max-w-2xl w-full glass-panel rounded-2xl shadow-2xl animate-fadeInScale overflow-hidden">
                {/* Decorative Grid Background */}
                <div className="absolute inset-0 grid-decorative opacity-20 pointer-events-none"></div>

                {/* Header */}
                <div className="relative z-10 flex items-center justify-between p-6 border-b border-[var(--glass-border)]">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-500/20 rounded-lg">
                            <Filter size={20} className="text-blue-400" />
                        </div>
                        <h3 className="text-2xl font-bold text-white">
                            {isVi ? 'Bộ lọc nâng cao' : 'Advanced Filters'}
                        </h3>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 hover:bg-slate-800 rounded-lg transition-colors text-slate-400 hover:text-white"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Content */}
                <div className="p-6 space-y-6 max-h-[60vh] overflow-y-auto">
                    {/* Date Range */}
                    <div>
                        <label className="block text-sm font-semibold text-slate-300 mb-3 flex items-center gap-2">
                            <Calendar size={16} />
                            {isVi ? 'Khoảng thời gian' : 'Date Range'}
                        </label>
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="block text-xs text-slate-500 mb-1">{isVi ? 'Từ ngày' : 'From'}</label>
                                <input
                                    type="date"
                                    value={filters.dateFrom}
                                    onChange={(e) => setFilters({ ...filters, dateFrom: e.target.value })}
                                    className="input-field text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-xs text-slate-500 mb-1">{isVi ? 'Đến ngày' : 'To'}</label>
                                <input
                                    type="date"
                                    value={filters.dateTo}
                                    onChange={(e) => setFilters({ ...filters, dateTo: e.target.value })}
                                    className="input-field text-sm"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Symbol */}
                    <div>
                        <label className="block text-sm font-semibold text-slate-300 mb-2">
                            {isVi ? 'Cặp coin' : 'Coin Pair'}
                        </label>
                        <input
                            type="text"
                            value={filters.symbol}
                            onChange={(e) => setFilters({ ...filters, symbol: e.target.value.toUpperCase() })}
                            className="input-field"
                            placeholder={isVi ? "VD: BTC/USDT, ETH/USDT" : "E.g: BTC/USDT, ETH/USDT"}
                        />
                    </div>

                    {/* Type & Side */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-semibold text-slate-300 mb-2">{isVi ? 'Loại' : 'Type'}</label>
                            <select
                                value={filters.type}
                                onChange={(e) => setFilters({ ...filters, type: e.target.value })}
                                className="input-field"
                            >
                                <option value="all">Tất cả</option>
                                <option value="FUTURES">Futures</option>
                                <option value="SPOT">Spot</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-slate-300 mb-2">{isVi ? 'Hướng' : 'Side'}</label>
                            <select
                                value={filters.side}
                                onChange={(e) => setFilters({ ...filters, side: e.target.value })}
                                className="input-field"
                            >
                                <option value="all">Tất cả</option>
                                <option value="buy">Long</option>
                                <option value="sell">Short</option>
                            </select>
                        </div>
                    </div>

                    {/* PnL Range */}
                    <div>
                        <label className="block text-sm font-semibold text-slate-300 mb-3 flex items-center gap-2">
                            <DollarSign size={16} />
                            {isVi ? 'Khoảng Lời/Lỗ (USDT)' : 'PnL Range (USDT)'}
                        </label>
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="block text-xs text-slate-500 mb-1">Tối thiểu</label>
                                <input
                                    type="number"
                                    value={filters.minPnl}
                                    onChange={(e) => setFilters({ ...filters, minPnl: e.target.value })}
                                    className="input-field text-sm"
                                    placeholder="0"
                                    step="0.01"
                                />
                            </div>
                            <div>
                                <label className="block text-xs text-slate-500 mb-1">Tối đa</label>
                                <input
                                    type="number"
                                    value={filters.maxPnl}
                                    onChange={(e) => setFilters({ ...filters, maxPnl: e.target.value })}
                                    className="input-field text-sm"
                                    placeholder="1000"
                                    step="0.01"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Volume Range */}
                    <div>
                        <label className="block text-sm font-semibold text-slate-300 mb-3">
                            {isVi ? 'Khoảng khối lượng (USDT)' : 'Volume Range (USDT)'}
                        </label>
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="block text-xs text-slate-500 mb-1">Tối thiểu</label>
                                <input
                                    type="number"
                                    value={filters.minVolume}
                                    onChange={(e) => setFilters({ ...filters, minVolume: e.target.value })}
                                    className="input-field text-sm"
                                    placeholder="0"
                                />
                            </div>
                            <div>
                                <label className="block text-xs text-slate-500 mb-1">Tối đa</label>
                                <input
                                    type="number"
                                    value={filters.maxVolume}
                                    onChange={(e) => setFilters({ ...filters, maxVolume: e.target.value })}
                                    className="input-field text-sm"
                                    placeholder="10000"
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="relative z-10 flex gap-3 p-6 border-t border-[var(--glass-border)] bg-[var(--bg-dark)]/50">
                    <button
                        id="filter-reset-btn"
                        onClick={handleReset}
                        className="btn-secondary flex-1"
                    >
                        {isVi ? 'Đặt lại' : 'Reset'}
                    </button>
                    <button
                        id="filter-apply-btn"
                        onClick={handleApply}
                        className="btn-primary flex-1"
                    >
                        {isVi ? 'Áp dụng bộ lọc' : 'Apply Filters'}
                    </button>
                </div>
            </div>
        </div>
    );
}
