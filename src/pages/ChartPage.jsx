import React from 'react';
import TradingViewChart from '../components/trading/TradingViewChart';

export default function ChartPage() {
    return (
        <div className="flex flex-col h-[calc(100vh-120px)] space-y-4">
            <div className="flex justify-between items-center">
                <h2 className="text-3xl font-bold gradient-text">Biểu đồ Market</h2>
                <div className="flex gap-2">
                    <span className="px-3 py-1 bg-blue-500/10 border border-blue-500/30 rounded-full text-blue-400 text-xs font-bold">LIVE DATA</span>
                    <span className="px-3 py-1 bg-indigo-500/10 border border-indigo-500/30 rounded-full text-indigo-400 text-xs font-bold">REAL-TIME</span>
                </div>
            </div>

            <div className="flex-1 glass rounded-2xl overflow-hidden border border-[var(--glass-border)] shadow-2xl">
                <TradingViewChart />
            </div>
        </div>
    );
}
