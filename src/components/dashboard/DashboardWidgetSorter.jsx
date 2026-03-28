import { useState, useEffect } from 'react';
import { Reorder, useDragControls } from 'framer-motion';
import { GripVertical, Eye, EyeOff } from 'lucide-react';

const WIDGETS = [
    {
        id: 'stats_cards',
        label: { vi: 'Các thẻ thống kê (PnL, Tỉ lệ, ...)', en: 'Stats Cards (PnL, Rate, etc.)' }
    },
    {
        id: 'charts_row',
        label: { vi: 'Biểu đồ Hiệu suất (Cột & Tròn)', en: 'Performance Charts (Bar & Pie)' }
    },
    {
        id: 'insights',
        label: { vi: 'Phân tích Giao dịch (Mẫu hình)', en: 'Trade Insights (Patterns)' }
    },
    {
        id: 'calendar',
        label: { vi: 'Lịch PnL', en: 'PnL Calendar' }
    },
    {
        id: 'equity_chart',
        label: { vi: 'Biểu đồ Đường cong vốn', en: 'Equity Curve Chart' }
    },
    {
        id: 'news',
        label: { vi: 'Lịch kinh tế', en: 'Economic Calendar' }
    }
];

export default function DashboardWidgetSorter({ currentLayout, onLayoutChange, language = 'vi' }) {
    const isVi = language === 'vi';
    const [items, setItems] = useState(currentLayout || WIDGETS.map(w => w.id));

    useEffect(() => {
        if (currentLayout && currentLayout.length > 0) {
            // Ensure all known widgets are in the list, appending new ones if missing
            const knownIds = new Set(currentLayout);
            const missing = WIDGETS.filter(w => !knownIds.has(w.id)).map(w => w.id);
            setItems([...currentLayout, ...missing]);
        } else {
            setItems(WIDGETS.map(w => w.id));
        }
    }, [currentLayout]);

    const handleReorder = (newOrder) => {
        setItems(newOrder);
        onLayoutChange(newOrder);
    };

    const getLabel = (id) => {
        const widget = WIDGETS.find(w => w.id === id);
        if (!widget) return id;
        return isVi ? widget.label.vi : widget.label.en;
    };

    return (
        <div className="space-y-4">
            <h3 className="font-bold text-lg text-text-primary">
                {language === 'vi' ? 'Sắp xếp giao diện Dashboard' : 'Rearrange Dashboard Layout'}
            </h3>
            <p className="text-sm text-text-secondary">
                {language === 'vi'
                    ? 'Kéo thả để thay đổi thứ tự hiển thị'
                    : 'Drag and drop to reorder widgets'}
            </p>

            <Reorder.Group axis="y" values={items} onReorder={handleReorder} className="space-y-2">
                {items.map((item) => (
                    <Reorder.Item key={item} value={item} className="cursor-grab active:cursor-grabbing">
                        <div className="flex items-center gap-3 p-4 bg-[var(--bg-card)] border border-[var(--glass-border)] rounded-xl hover:border-blue-500/50 transition-colors">
                            <GripVertical className="text-text-secondary" size={20} />
                            <span className="font-medium text-text-primary flex-1">
                                {getLabel(item)}
                            </span>
                            {/* Future: Add toggle visibility eye icon here */}
                        </div>
                    </Reorder.Item>
                ))}
            </Reorder.Group>
        </div>
    );
}
