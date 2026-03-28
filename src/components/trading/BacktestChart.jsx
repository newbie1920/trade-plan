import React, { memo } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const EquityChart = memo(({ data, language = 'vi' }) => {
    if (!data || data.length === 0) return null;

    const isPositive = data[data.length - 1].equity >= data[0].equity;

    return (
        <div style={{ width: '100%', height: '100%', minWidth: 0, minHeight: 0 }}>
            <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                <AreaChart data={data} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
                    <defs>
                        <linearGradient id="colorEquity" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={isPositive ? 'var(--success)' : 'var(--danger)'} stopOpacity={0.3} />
                            <stop offset="95%" stopColor={isPositive ? 'var(--success)' : 'var(--danger)'} stopOpacity={0} />
                        </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--glass-border)" vertical={false} />
                    <XAxis
                        dataKey="date"
                        hide
                    />
                    <YAxis
                        orientation="right"
                        stroke="var(--text-muted)"
                        fontSize={10}
                        tickFormatter={(val) => `$${val}`}
                    />
                    <Tooltip
                        contentStyle={{
                            backgroundColor: 'var(--bg-card)',
                            borderColor: 'var(--glass-border)',
                            color: 'var(--text-primary)',
                            borderRadius: '12px'
                        }}
                        itemStyle={{ color: 'var(--text-primary)' }}
                        formatter={(value) => [`$${value.toFixed(2)}`, 'Equity']}
                        labelFormatter={(label) => new Date(label).toLocaleDateString(language === 'vi' ? 'vi-VN' : 'en-US')}
                    />
                    <Area
                        type="monotone"
                        dataKey="equity"
                        stroke={isPositive ? 'var(--success)' : 'var(--danger)'}
                        fillOpacity={1}
                        fill="url(#colorEquity)"
                    />
                </AreaChart>
            </ResponsiveContainer>
        </div>
    );
});

export default EquityChart;
