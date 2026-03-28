import { motion } from 'framer-motion';

/**
 * PageLoader — Stitch Style
 * Simple, clean loading indicator
 */
export default function PageLoader({ text = 'Loading...' }) {
    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="min-h-[60vh] flex flex-col items-center justify-center gap-5"
        >
            {/* Clean spinner */}
            <div className="relative w-10 h-10">
                <div className="absolute inset-0 rounded-full border-2 border-[var(--glass-border)]" />
                <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-[var(--primary)] animate-spin" />
            </div>

            {/* Loading text */}
            <p className="text-sm text-[var(--text-secondary)]">
                {text}
            </p>

            {/* Shimmer skeleton */}
            <div className="flex flex-col gap-2.5 w-48">
                <div className="h-2 rounded-full shimmer" />
                <div className="h-2 rounded-full shimmer w-4/5" />
                <div className="h-2 rounded-full shimmer w-3/5" />
            </div>
        </motion.div>
    );
}
