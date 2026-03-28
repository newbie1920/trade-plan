import React from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true, error };
    }

    componentDidCatch(error, errorInfo) {
        console.error('[ErrorBoundary] Caught an error:', error, errorInfo);
    }

    resetError = () => {
        this.setState({ hasError: false, error: null });
        window.location.reload();
    };

    render() {
        if (this.state.hasError) {
            if (this.props.fallback) {
                return this.props.fallback;
            }

            return (
                <div className="min-h-[400px] flex flex-col items-center justify-center p-8 text-center bg-slate-900/50 rounded-[2.5rem] border border-rose-500/20 backdrop-blur-xl">
                    <div className="w-20 h-20 bg-rose-500/10 rounded-full flex items-center justify-center mb-6 border border-rose-500/30">
                        <AlertTriangle className="text-rose-500" size={40} />
                    </div>

                    <h2 className="text-2xl font-black text-white uppercase italic tracking-tighter mb-2">
                        {this.props.title || (window.language === 'en' ? 'Quantum Fault Detected' : 'Phát hiện lỗi hệ thống')}
                    </h2>

                    <p className="text-slate-400 text-sm max-w-md mb-8">
                        {this.props.message || (window.language === 'en'
                            ? 'The neural engine encountered an unexpected exception. Please try refreshing or return home.'
                            : 'Hệ thống cốt lõi gặp lỗi không mong muốn. Vui lòng tải lại trang hoặc quay về trang chủ.')}
                    </p>

                    <div className="flex gap-4">
                        <button
                            onClick={this.resetError}
                            className="flex items-center gap-2 px-6 py-3 bg-rose-600 hover:bg-rose-500 text-white rounded-2xl text-xs font-black transition-all shadow-lg shadow-rose-900/20"
                        >
                            <RefreshCw size={14} />
                            {window.language === 'en' ? 'REFRESH ENGINE' : 'TẢI LẠI HỆ THỐNG'}
                        </button>

                        <button
                            onClick={() => window.location.href = '#/'}
                            className="flex items-center gap-2 px-6 py-3 bg-slate-800 hover:bg-slate-700 text-white rounded-2xl text-xs font-black transition-all border border-white/5"
                        >
                            <Home size={14} />
                            {window.language === 'en' ? 'RETURN HOME' : 'VỀ TRANG CHỦ'}
                        </button>
                    </div>

                    {process.env.NODE_ENV === 'development' && (
                        <div className="mt-8 p-4 bg-black/60 rounded-xl border border-white/5 text-left overflow-auto max-w-full">
                            <p className="text-[10px] font-mono text-rose-300 whitespace-pre-wrap">
                                {this.state.error?.toString()}
                            </p>
                        </div>
                    )}
                </div>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;
