import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    ReferenceLine
} from 'recharts';

/**
 * EquityChart - Equity curve visualization
 * Extracted from DashboardPage.jsx
 * 
 * @param {object} props
 * @param {Array} props.trades - List of trades to chart
 * @param {object} props.appConfig - App configuration
 */
export default function EquityChart({ trades = [], appConfig = {} }) {
    // Process trades into chart data
    const chartData = [...trades]
        .sort((a, b) => new Date(a.date) - new Date(b.date))
        .reduce((acc, trade) => {
            const lastBalance = acc.length > 0 ? acc[acc.length - 1].balance : 0;
            const currentPnl = parseFloat(trade.pnl || 0);
            return [...acc, {
                date: new Date(trade.date).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }),
                pnl: currentPnl,
                balance: parseFloat((lastBalance + currentPnl).toFixed(2))
            }];
        }, [])
        .slice(-30); // Show last 30 trades

    if (chartData.length === 0) {
        return (
            <div className="glass-card p-6 rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-card)]">
                <h3 className="text-xl font-bold text-[var(--text-primary)] mb-4">
                    {appConfig.language === 'vi' ? 'Đường cong Vốn' : 'Equity Curve'}
                </h3>
                <div className="flex items-center justify-center h-[300px] text-[var(--text-secondary)]">
                    Chưa có dữ liệu giao dịch
                </div>
            </div>
        );
    }

    return (
        <div className="glass-card p-6 rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-card)]">
            <h3 className="text-xl font-bold text-[var(--text-primary)] mb-4">
                {appConfig.language === 'vi' ? 'Đường cong Vốn (30 lệnh gần nhất)' : 'Equity Curve (Last 30 Trades)'}
            </h3>
            <div style={{ width: '100%', height: 300, minWidth: 0, minHeight: 0 }}>
                <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                    <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                        <defs>
                            <linearGradient id="colorBalance" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="var(--success)" stopOpacity={0.6} />
                                <stop offset="95%" stopColor="var(--success)" stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--glass-border)" />
                        <XAxis
                            dataKey="date"
                            tick={{ fill: 'var(--text-muted)', fontSize: 10 }}
                            axisLine={{ stroke: 'var(--glass-border)' }}
                        />
                        <YAxis
                            tick={{ fill: 'var(--text-muted)', fontSize: 10 }}
                            axisLine={{ stroke: 'var(--glass-border)' }}
                        />
                        <Tooltip
                            contentStyle={{
                                backgroundColor: 'var(--bg-card)',
                                border: '1px solid var(--glass-border)',
                                borderRadius: '12px',
                                color: 'var(--text-primary)'
                            }}
                            itemStyle={{ color: 'var(--text-primary)' }}
                        />
                        <ReferenceLine y={0} stroke="var(--text-muted)" strokeDasharray="3 3" />
                        <Area
                            type="monotone"
                            dataKey="balance"
                            stroke="var(--success)"
                            strokeWidth={2}
                            fill="url(#colorBalance)"
                            name="Equity"
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}
