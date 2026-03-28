import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { QrCode, CheckCircle, Smartphone, AlertCircle, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';

// CẤU HÌNH THANH TOÁN: Thay đổi thông tin ngân hàng của bạn tại đây
const PAYMENT_CONFIG = {
    BANK_ID: 'MB', // Tên ngân hàng (ví dụ: VCB, MB, ICB, ACB...) - Có thể dùng BIN 970422
    ACCOUNT_NO: '0123456789', // Số tài khoản/Số điện thoại MoMo
    ACCOUNT_NAME: 'NGUYEN VAN A', // Tên chủ tài khoản (Không dấu)
    AMOUNT: 50000,
    TEMPLATE: 'compact' // Giao diện QR (compact, qr_only, v.v.)
};

export default function PaymentModal({ isOpen, onClose }) {
    const { currentUser, userProfile } = useAuth();
    const [status, setStatus] = useState('idle'); // idle, confirming, pending, approved

    if (!isOpen) return null;

    const handleConfirmPayment = async () => {
        if (!currentUser) return;
        setStatus('confirming');

        try {
            const userRef = doc(db, "users", currentUser.uid);
            await updateDoc(userRef, {
                paymentStatus: 'pending_verification',
                paymentMethod: 'momo',
                paymentTime: new Date().toISOString()
            });
            setStatus('pending');
        } catch (error) {
            console.error("Payment confirmation failed:", error);
            setStatus('error');
        }
    };

    return (
        <AnimatePresence>
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={onClose}
                    className="absolute inset-0 bg-black/80 backdrop-blur-sm"
                />

                <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 20 }}
                    className="relative w-full max-w-lg bg-slate-900 border border-white/10 rounded-2xl shadow-2xl overflow-hidden"
                >
                    <button
                        onClick={onClose}
                        className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors z-10"
                    >
                        <X size={24} />
                    </button>

                    <div className="bg-gradient-to-r from-pink-600 to-purple-600 p-6 text-white text-center relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-full h-full opacity-20"></div>
                        <h2 className="text-2xl font-black italic uppercase tracking-wider relative z-10">Mở khóa Trí tuệ Pro</h2>
                        <p className="text-pink-100 text-sm font-medium mt-1 relative z-10">Phân tích AI & Tiến hóa Thông minh</p>
                    </div>

                    <div className="p-6 space-y-6">
                        {userProfile?.isPro ? (
                            <div className="text-center py-8">
                                <div className="w-20 h-20 bg-green-500/10 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <CheckCircle size={40} className="text-green-500" />
                                </div>
                                <h3 className="text-xl font-bold text-white mb-2">Bạn là Nhà giao dịch Pro</h3>
                                <p className="text-slate-400">Tất cả tính năng đã được mở khóa. Hãy tận hưởng!</p>
                            </div>
                        ) : status === 'pending' || userProfile?.paymentStatus === 'pending_verification' ? (
                            <div className="text-center py-8">
                                <div className="w-20 h-20 bg-yellow-500/10 rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse">
                                    <Smartphone size={40} className="text-yellow-500" />
                                </div>
                                <h3 className="text-xl font-bold text-white mb-2">Đang chờ xác minh thanh toán</h3>
                                <p className="text-slate-400 max-w-xs mx-auto">
                                    Chúng tôi đã nhận được yêu cầu của bạn. Tài khoản của bạn sẽ được nâng cấp ngay khi quản trị viên xác minh giao dịch (thường trong vòng 1 giờ).
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-6">
                                <div className="text-center space-y-2">
                                    <p className="text-slate-300">Quét mã QR bên dưới bằng MoMo để thanh toán <span className="text-pink-400 font-bold text-xl">50,000 VND</span></p>
                                    <p className="text-xs text-slate-500">Kích hoạt Phân tích AI nâng cao và Đồng bộ hóa Đa thiết bị.</p>
                                </div>

                                <div className="flex justify-center">
                                    <div className="bg-white p-4 rounded-xl shadow-lg relative group">
                                        {/* QR Code Image */}
                                        <div className="w-56 h-56 bg-white flex items-center justify-center rounded-lg overflow-hidden border border-slate-100">
                                            <img
                                                src={`https://img.vietqr.io/image/${PAYMENT_CONFIG.BANK_ID}-${PAYMENT_CONFIG.ACCOUNT_NO}-${PAYMENT_CONFIG.TEMPLATE}.png?amount=${PAYMENT_CONFIG.AMOUNT}&addInfo=TP${currentUser?.uid || "USER"}&accountName=${PAYMENT_CONFIG.ACCOUNT_NAME}`}
                                                alt="VIETQR Code"
                                                className="w-full h-full object-contain"
                                            />
                                        </div>

                                        {/* Scan Me Label */}
                                        <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 bg-pink-600 text-white text-[10px] font-bold px-3 py-1 rounded-full shadow-lg uppercase tracking-widest whitespace-nowrap">
                                            Quét ngay
                                        </div>
                                    </div>
                                </div>

                                <div className="bg-slate-800/50 rounded-lg p-4 font-mono text-xs text-center border border-white/5 space-y-1">
                                    <p className="text-slate-500">Ngân hàng: <span className="text-white">{PAYMENT_CONFIG.BANK_ID}</span></p>
                                    <p className="text-slate-500">Số tài khoản: <span className="text-white">{PAYMENT_CONFIG.ACCOUNT_NO}</span></p>
                                    <p className="text-slate-500">Nội dung: <span className="text-blue-400 font-bold tracking-wider">TP{currentUser?.uid || "USER"}</span></p>
                                </div>

                                <button
                                    onClick={handleConfirmPayment}
                                    disabled={status === 'confirming'}
                                    className="w-full py-4 rounded-xl font-bold text-base uppercase tracking-wider bg-pink-600 hover:bg-pink-500 text-white shadow-lg shadow-pink-600/20 active:scale-[0.98] transition-all"
                                >
                                    {status === 'confirming' ? 'Đang xử lý...' : 'Xác nhận đã chuyển khoản'}
                                </button>
                            </div>
                        )}
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>
    );
}
