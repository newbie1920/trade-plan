import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Send,
    Bot,
    User,
    X,
    Trash2,
    RefreshCw,
    Sparkles,
    Maximize2,
    Minimize2,
    ChevronDown,
    MessageSquare,
    Terminal
} from 'lucide-react';
import { chatWithGemini } from '../../lib/geminiService';
import { useApp } from '../../contexts/AppContext';

export default function GeminiChat({ isOpen, onClose, context = '', initialMessage = '' }) {
    const { config } = useApp();
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [isThinking, setIsThinking] = useState(false);
    const [isMinimized, setIsMinimized] = useState(false);
    const scrollRef = useRef(null);
    const inputRef = useRef(null);

    const apiKey = config?.geminiKeys?.[0] || config?.geminiKey;

    useEffect(() => {
        if (isOpen && initialMessage && messages.length === 0) {
            handleSend(null, initialMessage);
        }
    }, [isOpen]);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages, isThinking]);

    const handleSend = async (e, directText = null) => {
        if (e) e.preventDefault();
        const text = directText || input.trim();
        if (!text || isThinking) return;

        if (!apiKey) {
            setMessages(prev => [...prev,
            { role: 'user', text },
            { role: 'model', text: '⚠️ Vui lòng cấu hình Gemini API Key trong phần Cài đặt để sử dụng tính năng Chat AI.' }
            ]);
            setInput('');
            return;
        }

        const newMessages = [...messages, { role: 'user', text }];
        setMessages(newMessages);
        setInput('');
        setIsThinking(true);

        try {
            const result = await chatWithGemini(apiKey, newMessages, context);
            if (result.success) {
                setMessages(prev => [...prev, { role: 'model', text: result.text }]);
            } else {
                setMessages(prev => [...prev, { role: 'model', text: `❌ Lỗi: ${result.message}` }]);
            }
        } catch (error) {
            setMessages(prev => [...prev, { role: 'model', text: `❌ Lỗi hệ thống: ${error.message}` }]);
        } finally {
            setIsThinking(false);
        }
    };

    const clearChat = () => {
        setMessages([]);
    };

    if (!isOpen) return null;

    return (
        <motion.div
            initial={{ opacity: 0, x: 300 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 300 }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className={`fixed bottom-6 right-6 w-[400px] z-[100] flex flex-col glass-card rounded-[2.5rem] border border-[var(--glass-border)] shadow-2xl overflow-hidden ${isMinimized ? 'h-20' : 'h-[600px]'}`}
        >
            {/* Header */}
            <div className="p-6 bg-gradient-to-r from-indigo-600/20 to-purple-600/20 flex items-center justify-between border-b border-[var(--glass-border)]">
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-indigo-600 rounded-xl shadow-lg shadow-indigo-600/20">
                        <Bot size={20} className="text-white" />
                    </div>
                    <div>
                        <h3 className="text-sm font-black text-[var(--text-primary)] uppercase tracking-wider italic">Prophet GPT</h3>
                        <div className="flex items-center gap-1.5 mt-0.5">
                            <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                            <span className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-widest">Neural v23.0</span>
                        </div>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <button onClick={() => setIsMinimized(!isMinimized)} className="p-2 hover:bg-[var(--glass-border)] rounded-xl transition-colors text-[var(--text-secondary)]">
                        {isMinimized ? <Maximize2 size={16} /> : <Minimize2 size={16} />}
                    </button>
                    <button onClick={onClose} className="p-2 hover:bg-rose-500/20 hover:text-rose-400 rounded-xl transition-colors text-[var(--text-secondary)]">
                        <X size={16} />
                    </button>
                </div>
            </div>

            {!isMinimized && (
                <>
                    {/* Chat Window */}
                    <div
                        ref={scrollRef}
                        className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-hide"
                    >
                        {messages.length === 0 && (
                            <div className="h-full flex flex-col items-center justify-center text-center space-y-4 opacity-50">
                                <Sparkles size={40} className="text-indigo-400" />
                                <p className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.2em] max-w-[200px]">
                                    Hỏi tôi bất cứ điều gì về lịch sử giao dịch hoặc rủi ro của bạn
                                </p>
                            </div>
                        )}

                        {messages.map((msg, i) => (
                            <motion.div
                                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                key={i}
                                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                            >
                                <div className={`flex gap-3 max-w-[85%] ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                                    <div className={`shrink-0 w-8 h-8 rounded-xl flex items-center justify-center shadow-lg ${msg.role === 'user' ? 'bg-[var(--glass-border)]' : 'bg-indigo-600'}`}>
                                        {msg.role === 'user' ? <User size={14} className="text-[var(--text-primary)]" /> : <Bot size={14} className="text-white" />}
                                    </div>
                                    <div className={`p-4 rounded-2xl text-xs leading-relaxed font-bold border ${msg.role === 'user' ? 'bg-[var(--bg-card)] border-[var(--glass-border)] text-[var(--text-primary)]' : 'bg-indigo-600/10 border-indigo-600/20 text-[var(--text-secondary)]'}`}>
                                        {msg.text.split('\n').map((line, j) => (
                                            <p key={j} className={j > 0 ? 'mt-2' : ''}>{line}</p>
                                        ))}
                                    </div>
                                </div>
                            </motion.div>
                        ))}

                        {isThinking && (
                            <div className="flex justify-start">
                                <div className="flex gap-3 max-w-[85%]">
                                    <div className="shrink-0 w-8 h-8 rounded-xl flex items-center justify-center bg-indigo-600 shadow-lg">
                                        <Bot size={14} className="text-white" />
                                    </div>
                                    <div className="p-4 rounded-2xl bg-indigo-600/5 border border-indigo-600/10 flex items-center gap-2">
                                        <RefreshCw size={12} className="text-indigo-400 animate-spin" />
                                        <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest animate-pulse">Prophet is thinking...</span>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Footer / Input */}
                    <div className="p-6 border-t border-[var(--glass-border)] bg-[var(--bg-card)]">
                        <form onSubmit={handleSend} className="relative">
                            <input
                                ref={inputRef}
                                type="text"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                placeholder="Nhập câu hỏi tại đây..."
                                className="w-full bg-[var(--bg-surface)] border border-[var(--glass-border)] rounded-2xl py-4 pl-6 pr-14 text-xs font-bold text-[var(--text-primary)] focus:outline-none focus:border-indigo-600/50 transition-all placeholder:text-[var(--text-muted)]"
                            />
                            <button
                                type="submit"
                                disabled={!input.trim() || isThinking}
                                className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 bg-indigo-600 text-white rounded-xl shadow-lg shadow-indigo-600/20 hover:bg-indigo-500 disabled:opacity-50 disabled:grayscale transition-all"
                            >
                                <Send size={16} />
                            </button>
                        </form>

                        <div className="flex items-center justify-between mt-4 px-2">
                            <button onClick={clearChat} className="flex items-center gap-1.5 text-[9px] font-black text-[var(--text-muted)] uppercase tracking-widest hover:text-rose-400 transition-colors">
                                <Trash2 size={10} /> Xóa hội thoại
                            </button>
                            <span className="text-[9px] font-black text-[var(--text-muted)] uppercase tracking-widest flex items-center gap-1.5">
                                <Terminal size={10} /> Gemini 2.0 Flash
                            </span>
                        </div>
                    </div>
                </>
            )}

            {isMinimized && (
                <div className="flex-1 flex items-center justify-between px-6 cursor-pointer" onClick={() => setIsMinimized(false)}>
                    <div className="flex items-center gap-3">
                        <MessageSquare size={16} className="text-indigo-400" />
                        <span className="text-xs font-black text-[var(--text-primary)] uppercase tracking-widest italic">Hội thoại đang diễn ra</span>
                    </div>
                    <ChevronDown size={16} className="text-[var(--text-muted)]" />
                </div>
            )}
        </motion.div>
    );
}
