import { X, Download } from 'lucide-react';

/**
 * ImageViewerModal - Full-screen image viewer lightbox
 * Extracted from HistoryPage.jsx
 * 
 * @param {object} props
 * @param {string} props.image - Image URL/base64 to display
 * @param {function} props.onClose - Handle close action
 */
export default function ImageViewerModal({ image, onClose }) {
    if (!image) return null;

    const handleDownload = (e) => {
        e.stopPropagation();
        const link = document.createElement('a');
        link.href = image;
        link.download = `trade_screenshot_${Date.now()}.png`;
        link.click();
    };

    return (
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4 animate-fadeIn backdrop-blur-sm"
            onClick={onClose}
        >
            <div className="relative max-w-5xl w-full h-full flex items-center justify-center">
                <button
                    className="absolute top-4 right-4 p-3 bg-white/10 hover:bg-white/20 rounded-full text-white transition-all z-20"
                    onClick={onClose}
                >
                    <X size={24} />
                </button>
                <img
                    src={image}
                    alt="Trade Screenshot"
                    className="max-w-full max-h-full object-contain shadow-2xl rounded-lg animate-zoomIn"
                    onClick={(e) => e.stopPropagation()}
                />
                <div className="absolute bottom-8 left-1/2 -translate-x-1/2 bg-black/50 backdrop-blur-md px-4 py-2 rounded-full border border-white/10 flex items-center gap-4">
                    <button
                        className="text-white hover:text-blue-400 transition-colors flex items-center gap-2 text-sm font-bold"
                        onClick={handleDownload}
                    >
                        <Download size={16} /> DOWNLOAD
                    </button>
                </div>
            </div>
        </div>
    );
}
