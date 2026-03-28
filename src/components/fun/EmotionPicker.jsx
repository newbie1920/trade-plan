import { motion } from 'framer-motion';

const emotions = [
    { id: 'confident', emoji: '😊', labels: { vi: 'Tự tin', en: 'Confident' }, color: 'bg-green-500/20 border-green-500/50 text-green-400' },
    { id: 'neutral', emoji: '😐', labels: { vi: 'Bình thường', en: 'Neutral' }, color: 'bg-slate-500/20 border-slate-500/50 text-slate-400' },
    { id: 'anxious', emoji: '😰', labels: { vi: 'Lo lắng', en: 'Anxious' }, color: 'bg-yellow-500/20 border-yellow-500/50 text-yellow-400' },
    { id: 'fomo', emoji: '😡', labels: { vi: 'FOMO', en: 'FOMO' }, color: 'bg-red-500/20 border-red-500/50 text-red-400' },
    { id: 'greedy', emoji: '🤑', labels: { vi: 'Tham lam', en: 'Greedy' }, color: 'bg-amber-500/20 border-amber-500/50 text-amber-400' },
    { id: 'revenge', emoji: '💢', labels: { vi: 'Trả thù', en: 'Revenge' }, color: 'bg-rose-500/20 border-rose-500/50 text-rose-400' },
];

export const getEmotionById = (id) => emotions.find(e => e.id === id);
export const getEmotionEmoji = (id) => getEmotionById(id)?.emoji || '❓';

export default function EmotionPicker({ value, onChange, size = 'md', language = 'vi' }) {
    const isVi = language === 'vi';
    const langKey = isVi ? 'vi' : 'en';
    const sizeClasses = {
        sm: 'text-lg p-1.5',
        md: 'text-2xl p-2',
        lg: 'text-3xl p-3'
    };

    return (
        <div className="flex flex-wrap gap-2">
            {emotions.map((emotion) => {
                const isSelected = value === emotion.id;
                return (
                    <motion.button
                        key={emotion.id}
                        type="button"
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => onChange(isSelected ? null : emotion.id)}
                        className={`
                            ${sizeClasses[size]}
                            rounded-xl border-2 transition-all duration-200
                            ${isSelected
                                ? emotion.color + ' ring-2 ring-offset-2 ring-offset-[var(--bg-card)] ring-current'
                                : 'bg-[var(--bg-dark)] border-[var(--glass-border)] hover:border-blue-500/50'
                            }
                        `}
                        title={emotion.labels[langKey]}
                    >
                        <span role="img" aria-label={emotion.labels[langKey]}>
                            {emotion.emoji}
                        </span>
                        {size !== 'sm' && (
                            <span className={`block text-[9px] font-medium mt-0.5 ${isSelected ? '' : 'text-text-secondary'}`}>
                                {emotion.labels[langKey]}
                            </span>
                        )}
                    </motion.button>
                );
            })}
        </div>
    );
}

// Compact version for table display
export function EmotionBadge({ emotionId, language = 'vi' }) {
    const langKey = language === 'vi' ? 'vi' : 'en';
    const emotion = getEmotionById(emotionId);
    if (!emotion) return null;

    return (
        <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${emotion.color}`}
            title={emotion.labels[langKey]}
        >
            {emotion.emoji}
        </span>
    );
}
