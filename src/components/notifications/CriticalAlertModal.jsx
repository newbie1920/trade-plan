import { useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, AlertTriangle, ShieldAlert } from 'lucide-react';
import { notificationStore } from '../../lib/notificationStore';

export default function CriticalAlertModal({ isOpen, onClose }) {
    const modalRef = useRef(null);

    useEffect(() => {
        // Focus loop or simply focus the modal when open
        if (isOpen && modalRef.current) {
            modalRef.current.focus();
        }
    }, [isOpen]);

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                {/* Backdrop */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 bg-black/80 backdrop-blur-sm"
                    onClick={onClose}
                />

                {/* Modal */}
                <motion.div
                    ref={modalRef}
                    initial={{ opacity: 0, scale: 0.9, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9, y: 20 }}
                    className="relative w-full max-w-md bg-slate-900 border-2 border-red-500/50 rounded-2xl shadow-2xl overflow-hidden glass z-10"
                    tabIndex={-1}
                >
                    {/* Header */}
                    <div className="bg-red-500/10 p-6 flex flex-col items-center justify-center border-b border-red-500/20">
                        <div className="w-16 h-16 rounded-full bg-red-500/20 flex items-center justify-center mb-4 animate-pulse">
                            <ShieldAlert size={40} className="text-red-500" />
                        </div>
                        <h2 className="text-2xl font-black text-white uppercase tracking-wider text-center">
                            Cảnh Báo Rủi Ro
                        </h2>
                        <p className="text-red-400 text-sm font-bold uppercase tracking-widest mt-1">
                            {isVi ? 'Đã phát hiện Rủi ro Nghiêm trọng' : 'Critical Risk Detected'}
                        </p>
                    </div>

                    {/* Content */}
                    <div className="p-6 text-center space-y-4">
                        <p className="text-slate-300 leading-relaxed text-lg">
                            Hệ thống phát hiện dấu hiệu <span className="text-red-400 font-bold">Overtrading</span> hoặc rủi ro tài khoản cao.
                        </p>

                        <div className="bg-red-500/5 border border-red-500/20 rounded-xl p-4 flex items-start gap-3 text-left">
                            <AlertTriangle className="shrink-0 text-red-500" size={20} />
                            <div className="space-y-1">
                                <p className="text-red-200 font-bold text-sm">Khuyến nghị hành động:</p>
                                <ul className="text-slate-400 text-sm list-disc pl-4 space-y-1">
                                    <li>Dừng giao dịch ngay lập tức.</li>
                                    <li>Rời khỏi màn hình máy tính 15-30 phút.</li>
                                    <li>Xem lại nhật ký giao dịch trước khi tiếp tục.</li>
                                </ul>
                            </div>
                        </div>
                    </div>

                    {/* Footer - Actions */}
                    <div className="p-4 bg-slate-950/50 flex gap-3">
                        <button
                            onClick={onClose}
                            className="flex-1 py-3 bg-red-600 hover:bg-red-500 text-white font-bold rounded-xl uppercase tracking-wider transition-colors shadow-lg shadow-red-600/20 active:scale-[0.98]"
                        >
                            Tôi đã hiểu & Tuân thủ
                        </button>
                    </div>

                    {/* Close button top right */}
                    <button
                        onClick={onClose}
                        className="absolute top-4 right-4 p-2 text-slate-500 hover:text-white transition-colors"
                    >
                        <X size={20} />
                    </button>
                </motion.div>
            </div>
        </AnimatePresence>
    );
}
