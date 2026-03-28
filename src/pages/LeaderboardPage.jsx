import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Trophy, Upload, Medal, Crown, Star, RefreshCw, Users } from 'lucide-react';
import { store } from '../lib/store';
import { db } from '../lib/firebase';
import { collection, getDocs, doc, setDoc, query, orderBy, limit } from 'firebase/firestore';

export default function LeaderboardPage() {
    const [appConfig, setAppConfig] = useState({ language: 'vi' });
    const [leaderboard, setLeaderboard] = useState([]);
    const [myStats, setMyStats] = useState(null);
    const [myRank, setMyRank] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [lastSubmit, setLastSubmit] = useState(null);
    const [error, setError] = useState(null);

    const isVi = appConfig.language === 'vi';

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        setIsLoading(true);
        try {
            const config = await store.get('appConfig', { language: 'vi', activeProvider: 'okx' });
            setAppConfig(config);

            // Load my trades
            const provider = config.activeProvider || 'okx';
            const trades = await store.get(`trades_${provider}`, []);
            const futuresTrades = (trades || []).filter(t => t.type === 'FUTURES' || t.type === 'SWAP');

            if (futuresTrades.length > 0) {
                const wins = futuresTrades.filter(t => parseFloat(t.pnl) > 0).length;
                const totalPnl = futuresTrades.reduce((sum, t) => sum + parseFloat(t.pnl || 0), 0);
                setMyStats({
                    tradeCount: futuresTrades.length,
                    winRate: (wins / futuresTrades.length) * 100,
                    totalPnl
                });
            }

            // Load last submit timestamp
            const lastSub = await store.get('leaderboardLastSubmit');
            setLastSubmit(lastSub);

            // Fetch leaderboard
            await fetchLeaderboard();
        } catch (error) {
            console.error('Load error:', error);
            setError(isVi ? 'Không thể tải dữ liệu. Vui lòng thử lại.' : 'Unable to load data. Please try again.');
        }
        setIsLoading(false);
    };

    const fetchLeaderboard = async () => {
        setIsLoading(true);
        setError(null);
        try {
            const leaderboardRef = collection(db, "leaderboard");
            const q = query(leaderboardRef, orderBy("winRate", "desc"), limit(20)); // Changed orderBy and limit
            const querySnapshot = await getDocs(q);
            const data = querySnapshot.docs.map((doc, idx) => ({ // Re-added idx and rank calculation
                id: doc.id,
                rank: idx + 1,
                ...doc.data()
            }));
            setLeaderboard(data);

            // Find my rank
            const deviceId = await store.get('deviceId');
            if (deviceId) {
                const myIdx = data.findIndex(d => d.id === deviceId);
                if (myIdx >= 0) {
                    setMyRank(myIdx + 1);
                }
            }
        } catch (error) {
            console.error('Fetch leaderboard error:', error);
        }
    };

    const submitToLeaderboard = async () => {
        if (!myStats || myStats.tradeCount < 10) {
            alert(isVi ? 'Cần ít nhất 10 lệnh để tham gia xếp hạng' : 'Need at least 10 trades to join ranking');
            return;
        }

        setIsSubmitting(true);
        try {
            let deviceId = await store.get('deviceId');
            if (!deviceId) {
                deviceId = 'user_' + Math.random().toString(36).substring(2, 10);
                await store.set('deviceId', deviceId);
            }

            // Generate anonymous username
            const username = 'Trader_' + deviceId.substring(0, 4).toUpperCase();

            await setDoc(doc(db, 'leaderboard', deviceId), {
                username,
                winRate: myStats.winRate,
                totalPnl: myStats.totalPnl,
                tradeCount: myStats.tradeCount,
                updatedAt: new Date().toISOString()
            });

            await store.set('leaderboardLastSubmit', Date.now());
            setLastSubmit(Date.now());

            await fetchLeaderboard();
            alert(isVi ? 'Đã cập nhật xếp hạng!' : 'Ranking updated!');
        } catch (error) {
            console.error('Submit error:', error);
            alert(isVi ? 'Lỗi: ' + error.message : 'Error: ' + error.message);
        }
        setIsSubmitting(false);
    };

    const getRankIcon = (rank) => {
        if (rank === 1) return <Crown className="text-yellow-400" size={20} />;
        if (rank === 2) return <Medal className="text-gray-300" size={20} />;
        if (rank === 3) return <Medal className="text-amber-600" size={20} />;
        return <Star className="text-text-secondary" size={16} />;
    };

    const getRankBg = (rank) => {
        if (rank === 1) return 'bg-gradient-to-r from-yellow-500/20 to-orange-500/20 border-yellow-500/50';
        if (rank === 2) return 'bg-gradient-to-r from-gray-400/20 to-gray-500/20 border-gray-400/50';
        if (rank === 3) return 'bg-gradient-to-r from-amber-600/20 to-orange-600/20 border-amber-600/50';
        return 'bg-[var(--bg-card)] border-[var(--glass-border)]';
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-4xl mx-auto space-y-6"
        >
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="p-3 rounded-2xl bg-gradient-to-br from-yellow-500/20 to-orange-500/20">
                        <Trophy className="text-yellow-400" size={28} />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold gradient-text">
                            {isVi ? 'Bảng Xếp Hạng' : 'Leaderboard'}
                        </h1>
                        <p className="text-xs text-text-secondary">
                            {isVi ? 'So sánh với traders khác (ẩn danh)' : 'Compare with other traders (anonymous)'}
                        </p>
                    </div>
                </div>
                <button
                    onClick={fetchLeaderboard}
                    disabled={isLoading}
                    className="p-2 rounded-xl bg-[var(--bg-card)] border border-[var(--glass-border)] text-text-secondary hover:text-text-primary transition-colors"
                >
                    <RefreshCw size={18} className={isLoading ? 'animate-spin' : ''} />
                </button>
            </div>

            {/* My Stats Card */}
            {myStats && (
                <div className="glass-card p-6 rounded-2xl border border-blue-500/30 bg-blue-500/5">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-xs font-bold text-blue-400 uppercase mb-2">
                                {isVi ? 'Thống kê của bạn' : 'Your Stats'}
                            </p>
                            <div className="flex gap-6">
                                <div>
                                    <p className="text-text-secondary text-xs">Win Rate</p>
                                    <p className="text-2xl font-bold text-blue-400">{myStats.winRate.toFixed(1)}%</p>
                                </div>
                                <div>
                                    <p className="text-text-secondary text-xs">{isVi ? 'Tổng PnL' : 'Total PnL'}</p>
                                    <p className={`text-2xl font-bold ${myStats.totalPnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                                        ${myStats.totalPnl.toFixed(0)}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-text-secondary text-xs">{isVi ? 'Số lệnh' : 'Trades'}</p>
                                    <p className="text-2xl font-bold">{myStats.tradeCount}</p>
                                </div>
                                {myRank && (
                                    <div>
                                        <p className="text-text-secondary text-xs">{isVi ? 'Hạng' : 'Rank'}</p>
                                        <p className="text-2xl font-bold text-yellow-400">#{myRank}</p>
                                    </div>
                                )}
                            </div>
                        </div>
                        <button
                            onClick={submitToLeaderboard}
                            disabled={isSubmitting || myStats.tradeCount < 10}
                            className="flex items-center gap-2 px-5 py-3 bg-gradient-to-r from-yellow-600 to-orange-600 hover:from-yellow-500 hover:to-orange-500 text-white font-bold rounded-xl transition-all disabled:opacity-50"
                        >
                            <Upload size={18} />
                            {isSubmitting ? '...' : (isVi ? 'Đăng ký xếp hạng' : 'Submit Ranking')}
                        </button>
                    </div>
                    {lastSubmit && (
                        <p className="text-xs text-text-secondary mt-3">
                            🕐 {isVi ? 'Lần submit cuối' : 'Last submit'}: {new Date(lastSubmit).toLocaleString('vi-VN')}
                        </p>
                    )}
                </div>
            )}

            {/* Leaderboard Table */}
            <div className="glass-card rounded-2xl border border-[var(--glass-border)] overflow-hidden">
                <div className="p-4 border-b border-[var(--glass-border)] flex items-center gap-2">
                    <Users size={18} className="text-yellow-400" />
                    <span className="font-bold">{isVi ? 'Top Traders' : 'Top Traders'}</span>
                    <span className="text-xs text-text-secondary">({leaderboard.length} traders)</span>
                </div>

                <div className="divide-y divide-[var(--glass-border)]">
                    {isLoading ? (
                        <div className="p-8 text-center text-text-secondary">
                            <RefreshCw className="animate-spin mx-auto mb-2" size={24} />
                            Loading...
                        </div>
                    ) : error ? (
                        <div className="p-8 text-center text-red-400">
                            {error}
                        </div>
                    ) : leaderboard.length === 0 ? (
                        <div className="p-8 text-center text-text-secondary">
                            {isVi ? 'Chưa có dữ liệu. Hãy là người đầu tiên!' : 'No data yet. Be the first!'}
                        </div>
                    ) : (
                        leaderboard.map((entry) => (
                            <motion.div
                                key={entry.id}
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: entry.rank * 0.03 }}
                                className={`flex items-center gap-4 p-4 ${getRankBg(entry.rank)} border-l-4 ${myRank === entry.rank ? 'ring-2 ring-blue-500' : ''
                                    }`}
                            >
                                <div className="w-10 flex justify-center">
                                    {getRankIcon(entry.rank)}
                                </div>
                                <div className="w-8 font-bold text-lg">
                                    #{entry.rank}
                                </div>
                                <div className="flex-1">
                                    <p className="font-bold">{entry.username}</p>
                                    <p className="text-xs text-text-secondary">{entry.tradeCount} {isVi ? 'lệnh' : 'trades'}</p>
                                </div>
                                <div className="text-right">
                                    <p className="font-bold text-lg">{entry.winRate.toFixed(1)}%</p>
                                    <p className="text-xs text-text-secondary">Win Rate</p>
                                </div>
                                <div className="text-right w-24">
                                    <p className={`font-bold ${entry.totalPnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                                        ${entry.totalPnl.toFixed(0)}
                                    </p>
                                    <p className="text-xs text-text-secondary">PnL</p>
                                </div>
                            </motion.div>
                        ))
                    )}
                </div>
            </div>

            {/* Info */}
            <p className="text-xs text-text-secondary text-center">
                💡 {isVi
                    ? 'Dữ liệu hoàn toàn ẩn danh. Chỉ upload: username random, win rate, PnL, số lệnh.'
                    : 'Completely anonymous. Only uploads: random username, win rate, PnL, trade count.'}
            </p>
        </motion.div>
    );
}
