import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle, AlertCircle, X, Info, AlertTriangle } from 'lucide-react';

export default function ToastContainer() {
    const [toasts, setToasts] = useState([]);

    useEffect(() => {
        const handleToast = (event) => {
            const { id, message, type, duration } = event.detail;
            const newToast = {
                id: id || Date.now() + Math.random().toString(36).substr(2, 9),
                message,
                type,
                duration
            };

            setToasts(prev => {
                // Prevent duplicate toasts with same ID
                if (prev.some(t => t.id === newToast.id)) return prev;
                return [...prev, newToast];
            });

            if (newToast.duration !== Infinity) {
                setTimeout(() => {
                    removeToast(newToast.id);
                }, newToast.duration || 3000);
            }
        };

        window.addEventListener('show-toast', handleToast);
        return () => window.removeEventListener('show-toast', handleToast);
    }, []);

    const removeToast = (id) => {
        setToasts(prev => prev.filter(t => t.id !== id));
    };

    return (
        <div className="fixed top-20 right-4 z-[100] flex flex-col gap-3 pointer-events-none max-w-sm w-full">
            <AnimatePresence>
                {toasts.map((t) => (
                    <motion.div
                        key={t.id}
                        initial={{ opacity: 0, x: 50, scale: 0.9 }}
                        animate={{ opacity: 1, x: 0, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.8, transition: { duration: 0.2 } }}
                        className="pointer-events-auto"
                    >
                        <div className={`relative overflow-hidden glass-card p-4 rounded-2xl border flex items-start gap-3 shadow-2xl backdrop-blur-md ${t.type === 'success' ? 'border-green-500/30 bg-green-500/5' :
                            t.type === 'error' ? 'border-red-500/30 bg-red-500/5' :
                                t.type === 'warning' ? 'border-amber-500/30 bg-amber-500/5' :
                                    'border-blue-500/30 bg-blue-500/5'
                            }`}>
                            <div className={`p-2 rounded-lg shrink-0 ${t.type === 'success' ? 'bg-green-500/20 text-green-400' :
                                t.type === 'error' ? 'bg-red-500/20 text-red-400' :
                                    t.type === 'warning' ? 'bg-amber-500/20 text-amber-400' :
                                        'bg-blue-500/20 text-blue-400'
                                }`}>
                                {t.type === 'success' && <CheckCircle size={18} />}
                                {t.type === 'error' && <AlertCircle size={18} />}
                                {t.type === 'warning' && <AlertTriangle size={18} />}
                                {t.type === 'info' && <Info size={18} />}
                            </div>

                            <div className="flex-1 min-w-0">
                                <p className={`text-sm font-bold ${t.type === 'success' ? 'text-green-400' :
                                    t.type === 'error' ? 'text-red-400' :
                                        t.type === 'warning' ? 'text-amber-400' :
                                            'text-blue-400'
                                    }`}>
                                    {t.type === 'success' ? 'Success' :
                                        t.type === 'error' ? 'Error' :
                                            t.type === 'warning' ? 'Warning' : 'Info'}
                                </p>
                                <p className="text-xs text-text-primary mt-0.5 break-words">
                                    {t.message}
                                </p>
                            </div>

                            <button
                                onClick={() => removeToast(t.id)}
                                className="text-text-secondary hover:text-text-primary transition-colors mt-0.5"
                            >
                                <X size={16} />
                            </button>

                            {/* Progress bar */}
                            {t.duration !== Infinity && (
                                <motion.div
                                    className={`absolute bottom-0 left-0 h-1 ${t.type === 'success' ? 'bg-green-500/50' :
                                        t.type === 'error' ? 'bg-red-500/50' :
                                            t.type === 'warning' ? 'bg-amber-500/50' :
                                                'bg-blue-500/50'
                                        }`}
                                    initial={{ width: '100%' }}
                                    animate={{ width: '0%' }}
                                    transition={{ duration: (t.duration || 3000) / 1000, ease: 'linear' }}
                                />
                            )}
                        </div>
                    </motion.div>
                ))}
            </AnimatePresence>
        </div>
    );
}
