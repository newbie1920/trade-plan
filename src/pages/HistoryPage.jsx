import { useState, useEffect, useRef } from 'react';
import { Plus, Trash2, Filter, Download, X, RefreshCw } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';

// Lib imports
import { store } from '../lib/store';
import { getTradeSttMap } from '../lib/tradeUtils';
import { formatCurrency, formatDateTime, formatPrice } from '../lib/formatters';

// Hook imports
import { useAppConfig } from '../hooks/useAppConfig';
import { useTrades } from '../hooks/useTrades';

// Component imports
import SyncPanel from '../components/history/SyncPanel';
import AdvancedFilter from '../components/ui/AdvancedFilter';
import TradeFormModal from '../components/history/TradeFormModal';
import TradeTable from '../components/history/TradeTable';
import ImageViewerModal from '../components/history/ImageViewerModal';

/**
 * HistoryPage - Trade history management (Refactored)
 * Previously 1023 LOC, now ~200 LOC as orchestrator component
 */
export default function HistoryPage() {
    // === CUSTOM HOOKS ===
    const { config: appConfig } = useAppConfig();
    const {
        trades,
        addTrade,
        updateTrade,
        deleteTrade,
        syncTrades: syncTradesAction
    } = useTrades(appConfig.activeProvider || 'okx');

    // === LOCAL STATE ===
    const [isAdding, setIsAdding] = useState(false);
    const [isSyncing, setIsSyncing] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [syncLimit, setSyncLimit] = useState(100);
    const [showFilter, setShowFilter] = useState(false);
    const [activeFilters, setActiveFilters] = useState(null);
    const [selectedTrades, setSelectedTrades] = useState([]);
    const [syncProgress, setSyncProgress] = useState({ current: 0, message: '' });
    const [activeTab, setActiveTab] = useState('futures');
    const [formData, setFormData] = useState({
        date: new Date().toLocaleDateString('en-CA'),
        symbol: '', type: 'SPOT', side: 'buy',
        volume: '', leverage: '1', pnl: '',
        note: '', tags: [], images: [], emotion: null
    });
    const [viewingImage, setViewingImage] = useState(null);
    const fileInputRef = useRef(null);

    // === EFFECTS ===
    useEffect(() => {
        window.electronAPI?.onSyncProgress?.((event, data) => setSyncProgress(data));
    }, []);

    useEffect(() => {
        const autoSync = setInterval(() => handleSync(true), 120000);
        return () => clearInterval(autoSync);
    }, [trades, activeTab, appConfig.activeProvider, syncLimit]);

    // === HANDLERS ===
    const handleAdd = () => {
        setIsAdding(true);
        setEditingId(null);
        setFormData({
            date: new Date().toLocaleDateString('en-CA'),
            symbol: '', type: 'SPOT', side: 'buy',
            volume: '', leverage: '1', pnl: '',
            note: '', tags: [], images: [], emotion: null
        });
    };

    const handleSave = async () => {
        if (!formData.symbol || !formData.pnl) {
            alert('Vui lòng nhập đầy đủ thông tin!');
            return;
        }

        const tradeData = {
            ...formData,
            volume: parseFloat(formData.volume) || 0,
            leverage: parseFloat(formData.leverage) || 1,
            pnl: parseFloat(formData.pnl) || 0,
        };

        if (editingId) {
            await updateTrade(editingId, tradeData);
        } else {
            await addTrade(tradeData);
        }

        setIsAdding(false);
        setEditingId(null);
    };

    // === HANDLERS ===


    const handleEdit = (trade) => {
        setEditingId(trade.id);
        setFormData({
            date: trade.date,
            symbol: trade.symbol,
            type: trade.type,
            side: trade.side,
            volume: trade.volume.toString(),
            leverage: trade.leverage.toString(),
            pnl: trade.pnl,
            note: trade.note || '',
            tags: trade.tags || [],
            images: trade.images || [],
            emotion: trade.emotion || null
        });
        setIsAdding(true);
    };

    const handleDelete = async (id) => {
        if (confirm('Bạn có chắc muốn xóa lệnh này?')) {
            await deleteTrade(id);
        }
    };

    const handleBulkDelete = async () => {
        if (confirm(`Xóa ${selectedTrades.length} lệnh đã chọn?`)) {
            for (const id of selectedTrades) {
                await deleteTrade(id);
            }
            setSelectedTrades([]);
        }
    };

    const handleSync = async (silent = false) => {
        if (!silent) setIsSyncing(true);
        try {
            await syncTradesAction(silent, activeTab, parseInt(syncLimit) || 100);
        } catch (err) {
            if (!silent) alert(`Lỗi đồng bộ: ${err.message}`);
        } finally {
            setIsSyncing(false);
            setSyncProgress({ current: 0, message: '' });
        }
    };

    const handleApplyFilter = (filter) => {
        setActiveFilters(filter);
        setShowFilter(false);
    };

    const clearFilters = () => {
        setActiveFilters(null);
    };

    const toggleSelect = (id) => {
        setSelectedTrades(prev =>
            prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
        );
    };

    const toggleSelectAll = () => {
        const tabTrades = getTabTrades();
        setSelectedTrades(prev =>
            prev.length === tabTrades.length ? [] : tabTrades.map(t => t.id)
        );
    };

    const exportToCSV = () => {
        const tabTrades = getTabTrades();
        if (tabTrades.length === 0) return alert('Không có dữ liệu!');

        const headers = ['Date', 'Symbol', 'Type', 'Side', 'Volume', 'Leverage', 'PnL', 'Note'];
        const rows = tabTrades.map(t => [t.date, t.symbol, t.type, t.side, t.volume, t.leverage, t.pnl, t.note || '']);
        const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');

        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `trades_${activeTab}_${Date.now()}.csv`;
        link.click();
    };

    const handlePasteImage = (e) => {
        Array.from(e.clipboardData.items).forEach(item => {
            if (item.type.startsWith('image/')) {
                const reader = new FileReader();
                reader.onload = (event) => {
                    setFormData(prev => ({ ...prev, images: [...(prev.images || []), event.target.result] }));
                };
                reader.readAsDataURL(item.getAsFile());
            }
        });
    };

    const handleFileChange = (e) => {
        Array.from(e.target.files).forEach(file => {
            const reader = new FileReader();
            reader.onload = (event) => {
                setFormData(prev => ({ ...prev, images: [...(prev.images || []), event.target.result] }));
            };
            reader.readAsDataURL(file);
        });
        e.target.value = '';
    };

    const handleRemoveImage = (idx) => {
        setFormData(prev => ({ ...prev, images: prev.images.filter((_, i) => i !== idx) }));
    };

    // === COMPUTED ===
    const getTabTrades = () => {
        let filtered = activeTab === 'futures'
            ? trades.filter(t => t.type === 'FUTURES' || t.type === 'SWAP')
            : trades.filter(t => t.type === 'SPOT');

        if (activeFilters) {
            if (activeFilters.symbol) {
                filtered = filtered.filter(t => t.symbol?.toLowerCase().includes(activeFilters.symbol.toLowerCase()));
            }
            if (activeFilters.side) {
                filtered = filtered.filter(t => t.side === activeFilters.side);
            }
            if (activeFilters.pnlMin !== undefined) {
                filtered = filtered.filter(t => (t.pnl || 0) >= activeFilters.pnlMin);
            }
            if (activeFilters.pnlMax !== undefined) {
                filtered = filtered.filter(t => (t.pnl || 0) <= activeFilters.pnlMax);
            }
            if (activeFilters.dateFrom) {
                filtered = filtered.filter(t => t.date >= activeFilters.dateFrom);
            }
            if (activeFilters.dateTo) {
                filtered = filtered.filter(t => t.date <= activeFilters.dateTo);
            }
        }

        return filtered.sort((a, b) => new Date(b.date) - new Date(a.date));
    };

    const tradeSttMap = getTradeSttMap(trades);

    // === RENDER ===
    return (
        <div className="max-w-[1920px] mx-auto">
            <div className="glass rounded-2xl shadow-2xl p-8 border border-[var(--glass-border)]">
                {/* Header */}
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-3xl font-bold gradient-text">
                        {appConfig.language === 'vi' ? 'Lịch sử Giao dịch' : 'Trade History'}
                    </h2>
                    {!isAdding && (
                        <div className="flex gap-2 flex-wrap">
                            {selectedTrades.length > 0 && (
                                <button onClick={handleBulkDelete} className="btn-danger flex items-center gap-2">
                                    <Trash2 size={18} /> Xóa {selectedTrades.length}
                                </button>
                            )}
                            <button onClick={() => setShowFilter(true)} className="relative btn-secondary flex items-center gap-2">
                                <Filter size={18} /> {appConfig.language === 'vi' ? 'Lọc' : 'Filter'}
                                {activeFilters && <span className="absolute -top-1 -right-1 w-3 h-3 bg-blue-500 rounded-full animate-pulse" />}
                            </button>
                            {activeFilters && (
                                <button onClick={clearFilters} className="btn-danger flex items-center gap-2">
                                    <X size={18} />
                                </button>
                            )}
                            <button onClick={exportToCSV} className="btn-success flex items-center gap-2">
                                <Download size={18} /> CSV
                            </button>
                            <button onClick={handleAdd} className="btn-primary flex items-center gap-2">
                                <Plus size={20} /> Thêm lệnh
                            </button>
                            <SyncPanel
                                isSyncing={isSyncing}
                                syncProgress={syncProgress}
                                syncLimit={syncLimit}
                                onSyncLimitChange={setSyncLimit}
                                onSync={handleSync}
                                provider={appConfig.activeProvider || 'okx'}
                                language={appConfig.language}
                            />
                        </div>
                    )}
                </div>

                {/* Tabs */}
                <div className="flex gap-2 mb-4">
                    <button
                        onClick={() => { setActiveTab('futures'); setSelectedTrades([]); }}
                        className={`px-6 py-3 rounded-xl font-bold text-sm transition-all ${activeTab === 'futures'
                            ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg shadow-purple-500/20'
                            : 'bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-primary)] border border-[var(--glass-border)]'
                            }`}
                    >
                        ⚡ Futures/Swap ({trades.filter(t => t.type === 'FUTURES' || t.type === 'SWAP').length})
                    </button>
                    <button
                        onClick={() => { setActiveTab('spot'); setSelectedTrades([]); }}
                        className={`px-6 py-3 rounded-xl font-bold text-sm transition-all ${activeTab === 'spot'
                            ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-lg shadow-cyan-500/20'
                            : 'bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-primary)] border border-[var(--glass-border)]'
                            }`}
                    >
                        💰 Spot ({trades.filter(t => t.type === 'SPOT').length})
                    </button>
                </div>

                {/* Sync Progress */}
                {isSyncing && syncProgress.message && (
                    <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-3 mb-4 animate-fadeIn">
                        <div className="flex items-center gap-3">
                            <RefreshCw size={18} className="animate-spin text-blue-400" />
                            <div className="flex-1">
                                <p className="text-sm font-medium text-blue-400">{syncProgress.message}</p>
                                {syncProgress.current > 0 && (
                                    <p className="text-xs text-text-secondary mt-0.5">Đã kiểm tra: {syncProgress.current} trades</p>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* Filter Modal */}
                {showFilter && (
                    <AdvancedFilter onApply={handleApplyFilter} onClose={() => setShowFilter(false)} language={appConfig.language} />
                )}

                {/* Add/Edit Form */}
                <TradeFormModal
                    isOpen={isAdding}
                    isEditing={!!editingId}
                    formData={formData}
                    onFormChange={setFormData}
                    onSave={handleSave}
                    onCancel={() => { setIsAdding(false); setEditingId(null); }}
                    onPasteImage={handlePasteImage}
                    onFileChange={handleFileChange}
                    onRemoveImage={handleRemoveImage}
                    appConfig={appConfig}
                />

                {/* Trade Table */}
                <TradeTable
                    trades={getTabTrades()}
                    selectedTrades={selectedTrades}
                    tradeSttMap={tradeSttMap}
                    appConfig={appConfig}
                    onSelect={toggleSelect}
                    onSelectAll={toggleSelectAll}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                    onViewImage={setViewingImage}
                    formatCurrency={formatCurrency}
                    formatDateTime={formatDateTime}
                    formatPrice={formatPrice}
                    hasActiveFilters={!!activeFilters}
                    activeTab={activeTab}
                />
            </div>

            {/* Image Viewer */}
            <ImageViewerModal image={viewingImage} onClose={() => setViewingImage(null)} />
        </div>
    );
}
