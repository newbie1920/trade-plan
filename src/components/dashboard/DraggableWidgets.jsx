import { useState, useEffect } from 'react';
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    DragOverlay,
} from '@dnd-kit/core';
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    useSortable,
    rectSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';
import { store } from '../../lib/store';

// Sortable Widget wrapper
function SortableWidget({ id, children }) {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
        zIndex: isDragging ? 1000 : 1,
    };

    return (
        <div ref={setNodeRef} style={style} className="relative group">
            {/* Drag Handle */}
            <button
                {...attributes}
                {...listeners}
                className="absolute top-2 right-2 p-1.5 rounded-lg bg-[var(--bg-dark)]/80 opacity-0 group-hover:opacity-100 transition-opacity cursor-grab active:cursor-grabbing z-10 hover:bg-blue-500/20"
                title="Kéo để sắp xếp"
            >
                <GripVertical size={16} className="text-text-secondary" />
            </button>
            {children}
        </div>
    );
}

export default function DraggableWidgets({ widgets, storageKey = 'dashboardLayout' }) {
    const [items, setItems] = useState([]);
    const [activeId, setActiveId] = useState(null);

    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: {
                distance: 8, // 8px movement before drag starts
            },
        }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

    // Load saved order on mount
    useEffect(() => {
        const loadOrder = async () => {
            const savedOrder = await store.get(storageKey);
            if (savedOrder && Array.isArray(savedOrder)) {
                // Reorder widgets based on saved order
                const orderedItems = savedOrder
                    .filter(id => widgets.some(w => w.id === id))
                    .map(id => widgets.find(w => w.id === id));

                // Add any new widgets that weren't in saved order
                const newWidgets = widgets.filter(w => !savedOrder.includes(w.id));
                setItems([...orderedItems, ...newWidgets]);
            } else {
                setItems(widgets);
            }
        };
        loadOrder();
    }, [widgets, storageKey]);

    const handleDragStart = (event) => {
        setActiveId(event.active.id);
    };

    const handleDragEnd = async (event) => {
        const { active, over } = event;
        setActiveId(null);

        if (over && active.id !== over.id) {
            const oldIndex = items.findIndex(item => item.id === active.id);
            const newIndex = items.findIndex(item => item.id === over.id);

            const newItems = arrayMove(items, oldIndex, newIndex);
            setItems(newItems);

            // Save new order
            await store.set(storageKey, newItems.map(item => item.id));
        }
    };

    const handleDragCancel = () => {
        setActiveId(null);
    };

    const activeItem = activeId ? items.find(item => item.id === activeId) : null;

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            onDragCancel={handleDragCancel}
        >
            <SortableContext items={items.map(item => item.id)} strategy={rectSortingStrategy}>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {items.map((item) => (
                        <SortableWidget key={item.id} id={item.id}>
                            {item.component}
                        </SortableWidget>
                    ))}
                </div>
            </SortableContext>

            <DragOverlay>
                {activeItem ? (
                    <div className="opacity-80 scale-105 shadow-2xl rounded-2xl">
                        {activeItem.component}
                    </div>
                ) : null}
            </DragOverlay>
        </DndContext>
    );
}
