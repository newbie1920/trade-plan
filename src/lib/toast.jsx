import { createContext, useContext, useState, useEffect } from 'react';
import { notificationStore } from './notificationStore';

const ToastContext = createContext();

export const useToast = () => {
    const context = useContext(ToastContext);
    if (!context) {
        throw new Error('useToast must be used within ToastProvider');
    }
    return context;
};

// Standard toast utility for non-react files
export const toast = {
    show: (message, type = 'success', duration = 3000, persistent = false) => {
        const id = Date.now() + Math.random().toString(36).substr(2, 9);

        if (persistent) {
            notificationStore.add({
                id,
                message,
                type,
                duration,
                read: false
            });
        }

        // Dispatch event for ToastContainer (UI only)
        window.dispatchEvent(new CustomEvent('show-toast', {
            detail: { id, message, type, duration }
        }));
    },
    success: (msg, dur, pers = false) => toast.show(msg, 'success', dur, pers),
    error: (msg, dur, pers = true) => toast.show(msg, 'error', dur, pers),
    info: (msg, dur, pers = false) => toast.show(msg, 'info', dur, pers),
    warning: (msg, dur, pers = true) => toast.show(msg, 'warning', dur, pers)
};

export const ToastProvider = ({ children }) => {
    const [toasts, setToasts] = useState([]);

    useEffect(() => {
        const handleToast = (e) => {
            const { message, type, duration } = e.detail;
            addToast(type, message, duration);
        };

        window.addEventListener('show-toast', handleToast);
        return () => window.removeEventListener('show-toast', handleToast);
    }, []);

    const addToast = (type, message, duration) => {
        const id = Date.now() + '-' + Math.random().toString(36).substr(2, 9);
        setToasts(prev => [...prev, { id, type, message, duration }]);

        setTimeout(() => {
            removeToast(id);
        }, duration);
    };

    const removeToast = (id) => {
        setToasts(prev => prev.filter(t => t.id !== id));
    };

    const contextValue = {
        ...toast, // Re-export success, error, etc
        addToast,
        removeToast
    };

    return (
        <ToastContext.Provider value={contextValue}>
            {children}
            <ToastContainer toasts={toasts} onRemove={removeToast} />
        </ToastContext.Provider>
    );
};

const ToastContainer = ({ toasts, onRemove }) => {
    return (
        <div className="fixed top-20 right-4 z-[9999] flex flex-col gap-2 pointer-events-none">
            {toasts.map(toast => (
                <Toast key={toast.id} {...toast} onRemove={onRemove} />
            ))}
        </div>
    );
};

const Toast = ({ id, type, message, onRemove }) => {
    const icons = {
        success: '✓',
        error: '✕',
        info: 'ℹ',
        warning: '⚠'
    };

    const styles = {
        success: 'bg-green-500/10 border-green-500/30 text-green-400',
        error: 'bg-red-500/10 border-red-500/30 text-red-400',
        info: 'bg-blue-500/10 border-blue-500/30 text-blue-400',
        warning: 'bg-yellow-500/10 border-yellow-500/30 text-yellow-400'
    };

    return (
        <div
            className={`${styles[type]} pointer-events-auto border backdrop-blur-lg px-4 py-3 rounded-xl shadow-lg animate-slideInRight flex items-center gap-3 min-w-[300px] max-w-[400px]`}
            onClick={() => onRemove(id)}
        >
            <div className="text-xl font-bold">{icons[type]}</div>
            <div className="flex-1 text-sm font-medium">{message}</div>
            <button
                onClick={(e) => {
                    e.stopPropagation();
                    onRemove(id);
                }}
                className="opacity-50 hover:opacity-100 transition-opacity"
            >
                ✕
            </button>
        </div>
    );
};
