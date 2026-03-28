import { useRef } from 'react';
import { Save, X, Plus, Image as ImageIcon } from 'lucide-react';
import EmotionPicker from '../fun/EmotionPicker';

/**
 * TradeFormModal - Add/Edit trade form component
 * Extracted from HistoryPage.jsx
 * 
 * @param {object} props
 * @param {boolean} props.isOpen - Whether the form is visible
 * @param {boolean} props.isEditing - Whether editing an existing trade
 * @param {object} props.formData - Current form data
 * @param {function} props.onFormChange - Handle form field changes
 * @param {function} props.onSave - Handle save action
 * @param {function} props.onCancel - Handle cancel action
 * @param {function} props.onPasteImage - Handle paste image event
 * @param {function} props.onFileChange - Handle file input change
 * @param {function} props.onRemoveImage - Handle remove image
 * @param {object} props.appConfig - App configuration
 */
export default function TradeFormModal({
    isOpen,
    isEditing = false,
    formData = {},
    onFormChange,
    onSave,
    onCancel,
    onPasteImage,
    onFileChange,
    onRemoveImage,
    appConfig = {}
}) {
    const fileInputRef = useRef(null);

    if (!isOpen) return null;

    const handleTriggerUpload = () => {
        fileInputRef.current?.click();
    };

    const handleFieldChange = (field, value) => {
        onFormChange({ ...formData, [field]: value });
    };

    return (
        <div className="glass rounded-xl p-6 mb-6 border border-[var(--glass-border)] animate-fadeIn">
            <h3 className="text-xl font-bold text-[var(--text-primary)] mb-4">
                {isEditing
                    ? (appConfig.language === 'vi' ? '✏️ Chỉnh sửa lệnh' : '✏️ Edit Trade')
                    : (appConfig.language === 'vi' ? '➕ Thêm lệnh mới' : '➕ Add New Trade')}
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {/* Date */}
                <div className="col-span-1">
                    <label className="text-[var(--text-secondary)] text-sm block mb-1">
                        {appConfig.language === 'vi' ? 'Ngày' : 'Date'}
                    </label>
                    <input
                        type="date"
                        value={formData.date || ''}
                        onChange={(e) => handleFieldChange('date', e.target.value)}
                        className="w-full bg-[var(--bg-dark)] border border-[var(--glass-border)] rounded-lg px-3 py-2 text-[var(--text-primary)] focus:border-[var(--primary)] outline-none transition-colors"
                    />
                </div>

                {/* Symbol */}
                <div className="col-span-1">
                    <label className="text-[var(--text-secondary)] text-sm block mb-1">Symbol</label>
                    <input
                        type="text"
                        value={formData.symbol || ''}
                        onChange={(e) => handleFieldChange('symbol', e.target.value.toUpperCase())}
                        placeholder="BTC-USDT"
                        className="w-full bg-[var(--bg-dark)] border border-[var(--glass-border)] rounded-lg px-3 py-2 text-[var(--text-primary)] focus:border-[var(--primary)] outline-none transition-colors"
                    />
                </div>

                {/* Type */}
                <div className="col-span-1">
                    <label className="text-[var(--text-secondary)] text-sm block mb-1">
                        {appConfig.language === 'vi' ? 'Loại' : 'Type'}
                    </label>
                    <select
                        value={formData.type || 'SPOT'}
                        onChange={(e) => handleFieldChange('type', e.target.value)}
                        className="w-full bg-[var(--bg-dark)] border border-[var(--glass-border)] rounded-lg px-3 py-2 text-[var(--text-primary)] focus:border-[var(--primary)] outline-none transition-colors"
                    >
                        <option value="SPOT">Spot</option>
                        <option value="FUTURES">Futures</option>
                        <option value="SWAP">Swap</option>
                    </select>
                </div>

                {/* Side */}
                <div className="col-span-1">
                    <label className="text-[var(--text-secondary)] text-sm block mb-1">
                        {appConfig.language === 'vi' ? 'Hướng' : 'Side'}
                    </label>
                    <select
                        value={formData.side || 'buy'}
                        onChange={(e) => handleFieldChange('side', e.target.value)}
                        className="w-full bg-[var(--bg-dark)] border border-[var(--glass-border)] rounded-lg px-3 py-2 text-[var(--text-primary)] focus:border-[var(--primary)] outline-none transition-colors"
                    >
                        <option value="buy">{appConfig.language === 'vi' ? 'Long/Mua' : 'Long/Buy'}</option>
                        <option value="sell">{appConfig.language === 'vi' ? 'Short/Bán' : 'Short/Sell'}</option>
                    </select>
                </div>

                {/* Volume */}
                <div className="col-span-1">
                    <label className="text-[var(--text-secondary)] text-sm block mb-1">
                        {appConfig.language === 'vi' ? 'Khối lượng (USDT)' : 'Volume (USDT)'}
                    </label>
                    <input
                        type="number"
                        value={formData.volume || ''}
                        onChange={(e) => handleFieldChange('volume', e.target.value)}
                        placeholder="100"
                        className="w-full bg-[var(--bg-dark)] border border-[var(--glass-border)] rounded-lg px-3 py-2 text-[var(--text-primary)] focus:border-[var(--primary)] outline-none transition-colors"
                    />
                </div>

                {/* Leverage */}
                <div className="col-span-1">
                    <label className="text-[var(--text-secondary)] text-sm block mb-1">
                        {appConfig.language === 'vi' ? 'Đòn bẩy' : 'Leverage'}
                    </label>
                    <input
                        type="number"
                        value={formData.leverage || '1'}
                        onChange={(e) => handleFieldChange('leverage', e.target.value)}
                        placeholder="20"
                        className="w-full bg-[var(--bg-dark)] border border-[var(--glass-border)] rounded-lg px-3 py-2 text-[var(--text-primary)] focus:border-[var(--primary)] outline-none transition-colors"
                    />
                </div>

                {/* PnL */}
                <div className="col-span-1">
                    <label className="text-[var(--text-secondary)] text-sm block mb-1">PnL (USDT)</label>
                    <input
                        type="number"
                        value={formData.pnl || ''}
                        onChange={(e) => handleFieldChange('pnl', e.target.value)}
                        placeholder={appConfig.language === 'vi' ? "-10 hoặc 50" : "-10 or 50"}
                        className="w-full bg-[var(--bg-dark)] border border-[var(--glass-border)] rounded-lg px-3 py-2 text-[var(--text-primary)] focus:border-[var(--primary)] outline-none transition-colors"
                    />
                </div>

                {/* Emotion Picker */}
                <div className="col-span-1 flex items-end">
                    <EmotionPicker
                        selected={formData.emotion}
                        onChange={(emotion) => handleFieldChange('emotion', emotion)}
                        language={appConfig.language}
                    />
                </div>

                {/* Note */}
                <div className="col-span-4">
                    <label className="text-[var(--text-secondary)] text-sm block mb-1">
                        {appConfig.language === 'vi' ? 'Ghi chú' : 'Notes'}
                    </label>
                    <textarea
                        value={formData.note || ''}
                        onChange={(e) => handleFieldChange('note', e.target.value)}
                        placeholder={appConfig.language === 'vi' ? "Ghi chú về lệnh này..." : "Notes about this trade..."}
                        rows={2}
                        className="w-full bg-[var(--bg-dark)] border border-[var(--glass-border)] rounded-lg px-3 py-2 text-[var(--text-primary)] resize-none focus:border-[var(--primary)] outline-none transition-colors"
                    />
                </div>

                {/* Image Upload Area */}
                <div className="col-span-4">
                    <label className="text-[var(--text-secondary)] text-sm block mb-1">Biểu đồ / Screenshot</label>
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={onFileChange}
                        className="hidden"
                    />
                    <div
                        onClick={handleTriggerUpload}
                        onPaste={onPasteImage}
                        tabIndex={0}
                        className="w-full min-h-[120px] bg-[var(--bg-dark)] border border-[var(--glass-border)] border-dashed rounded-lg p-4 cursor-pointer hover:border-[var(--primary)] transition-colors flex items-center justify-center group"
                    >
                        {formData.images && formData.images.length > 0 ? (
                            <div className="grid grid-cols-5 gap-3 w-full">
                                {formData.images.map((img, idx) => (
                                    <div key={idx} className="relative group/img aspect-video">
                                        <img
                                            src={img}
                                            alt={`Chart ${idx + 1}`}
                                            className="object-cover rounded-lg w-full h-full border border-[var(--glass-border)]"
                                            onClick={(e) => e.stopPropagation()}
                                        />
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onRemoveImage(idx);
                                            }}
                                            className="absolute top-1 right-1 p-1 bg-[var(--danger)] rounded-md text-white opacity-0 group-hover/img:opacity-100 transition-opacity z-10"
                                        >
                                            <X size={12} />
                                        </button>
                                    </div>
                                ))}
                                <div className="aspect-video rounded-lg border border-[var(--glass-border)] border-dashed border-2 flex items-center justify-center text-[var(--text-secondary)] opacity-50 group-hover:opacity-100">
                                    <Plus size={20} />
                                </div>
                            </div>
                        ) : (
                            <div className="text-center pointer-events-none">
                                <div className="w-12 h-12 rounded-full bg-[var(--primary)]/10 flex items-center justify-center mx-auto mb-3">
                                    <ImageIcon size={24} className="text-[var(--primary)]" />
                                </div>
                                <p className="text-sm font-medium text-[var(--text-primary)]">Click hoặc Dán ảnh vào đây</p>
                                <p className="text-xs text-[var(--text-secondary)] mt-1">Hỗ trợ dán (Ctrl+V) hoặc chọn file từ máy</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
            <div className="flex gap-3 mt-4">
                <button onClick={onSave} className="btn-primary flex items-center gap-2">
                    <Save size={18} />
                    {appConfig.language === 'vi' ? 'Lưu' : 'Save'}
                </button>
                <button onClick={onCancel} className="btn-secondary flex items-center gap-2">
                    <X size={18} />
                    {appConfig.language === 'vi' ? 'Hủy' : 'Cancel'}
                </button>
            </div>
        </div>
    );
}
