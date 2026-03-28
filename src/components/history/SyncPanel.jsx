import { RefreshCw } from 'lucide-react';

/**
 * SyncPanel - Sync controls and progress indicator
 * Extracted from HistoryPage.jsx
 * 
 * @param {object} props
 * @param {boolean} props.isSyncing - Whether sync is in progress
 * @param {object} props.syncProgress - Sync progress info { current, message }
 * @param {number} props.syncLimit - Current sync limit
 * @param {function} props.onSyncLimitChange - Handle sync limit change
 * @param {function} props.onSync - Handle sync action
 * @param {string} props.provider - Current provider (okx, binance)
 */
export default function SyncPanel({
    isSyncing = false,
    syncProgress = { current: 0, message: '' },
    syncLimit = 100,
    onSyncLimitChange,
    onSync,
    provider = 'okx',
    language = 'vi'
}) {
    const isVi = language === 'vi';
    return (
        <>
            {/* Sync Controls */}
            <div className="flex items-center gap-2">
                <span className="text-text-secondary text-sm font-medium">
                    {isVi ? 'Giới hạn đồng bộ:' : 'Sync Limit:'}
                </span>
                <input
                    type="number"
                    value={syncLimit}
                    onChange={(e) => onSyncLimitChange(parseInt(e.target.value) || 10)}
                    className="bg-[var(--bg-dark)] border border-[var(--glass-border)] rounded-lg px-3 py-2 text-text-primary w-24 text-sm focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                    min="10"
                    max="1000"
                />
                <button
                    onClick={() => onSync(false)}
                    disabled={isSyncing}
                    className={`btn-primary flex items-center gap-2 ${isSyncing ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                    <RefreshCw size={18} className={isSyncing ? 'animate-spin' : ''} />
                    {isSyncing
                        ? (isVi ? 'Đang đồng bộ...' : 'Syncing...')
                        : (isVi ? `Đồng bộ ${provider.toUpperCase()}` : `${provider.toUpperCase()} Sync`)}
                </button>
            </div>

            {/* Sync Progress Indicator */}
            {isSyncing && syncProgress.message && (
                <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-3 animate-fadeIn">
                    <div className="flex items-center gap-3">
                        <RefreshCw size={18} className="animate-spin text-blue-400" />
                        <div className="flex-1">
                            <p className="text-sm font-medium text-blue-400">{syncProgress.message}</p>
                            {syncProgress.current > 0 && (
                                <p className="text-xs text-text-secondary mt-0.5">
                                    {isVi ? `Đã kiểm tra: ${syncProgress.current} lệnh` : `Checked: ${syncProgress.current} trades`}
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
