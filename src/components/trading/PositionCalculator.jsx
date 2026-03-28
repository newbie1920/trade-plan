import { useState, useEffect } from 'react';
import { Calculator, DollarSign, Target, ShieldAlert, Zap, Info } from 'lucide-react';

export default function PositionCalculator({ language = 'vi' }) {
    const [balance, setBalance] = useState('');
    const [risk, setRisk] = useState('1');
    const [entry, setEntry] = useState('');
    const [stopLoss, setStopLoss] = useState('');
    const [results, setResults] = useState(null);

    const calculate = () => {
        const b = parseFloat(balance);
        const r = parseFloat(risk);
        const e = parseFloat(entry);
        const sl = parseFloat(stopLoss);

        if (!b || !r || !e || !sl || e === sl) {
            setResults(null);
            return;
        }

        const riskAmount = b * (r / 100);
        const priceDiff = Math.abs(e - sl);
        const priceDiffPercent = (priceDiff / e) * 100;

        // Position Size in Units
        const sizeUnits = riskAmount / priceDiff;
        // Position Size in Dollars (Notional Value)
        const sizeDollars = sizeUnits * e;
        // Leverage required to use 'full margin' or just relative to balance
        const leverage = sizeDollars / b;

        setResults({
            riskAmount,
            sizeUnits,
            sizeDollars,
            leverage,
            priceDiffPercent
        });
    };

    useEffect(() => {
        calculate();
    }, [balance, risk, entry, stopLoss]);

    return (
        <div className="glass rounded-2xl p-6 border border-[var(--glass-border)] shadow-2xl animate-fadeIn">
            <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center text-blue-400">
                    <Calculator size={24} />
                </div>
                <h3 className="text-xl font-bold text-text-primary">
                    {language === 'vi' ? 'Máy tính Vị thế' : 'Position Size Calculator'}
                </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Inputs */}
                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-text-secondary mb-1.5 flex items-center gap-2">
                            <DollarSign size={14} />
                            {language === 'vi' ? 'Số dư tài khoản ($)' : 'Account Balance ($)'}
                        </label>
                        <input
                            type="number"
                            value={balance}
                            onChange={(e) => setBalance(e.target.value)}
                            className="input-field w-full"
                            placeholder="e.g. 1000"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-text-secondary mb-1.5 flex items-center gap-2">
                            <ShieldAlert size={14} />
                            {language === 'vi' ? 'Rủi ro mỗi lệnh (%)' : 'Risk per Trade (%)'}
                        </label>
                        <input
                            type="number"
                            value={risk}
                            onChange={(e) => setRisk(e.target.value)}
                            className="input-field w-full"
                            placeholder="e.g. 1"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-text-secondary mb-1.5 flex items-center gap-2">
                            <Zap size={14} />
                            {language === 'vi' ? 'Giá vào lệnh (Entry)' : 'Entry Price'}
                        </label>
                        <input
                            type="number"
                            value={entry}
                            onChange={(e) => setEntry(e.target.value)}
                            className="input-field w-full"
                            placeholder="e.g. 50000"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-text-secondary mb-1.5 flex items-center gap-2">
                            <Target size={14} />
                            {language === 'vi' ? 'Giá dừng lỗ (SL)' : 'Stop Loss Price'}
                        </label>
                        <input
                            type="number"
                            value={stopLoss}
                            onChange={(e) => setStopLoss(e.target.value)}
                            className="input-field w-full"
                            placeholder="e.g. 49000"
                        />
                    </div>
                </div>

                {/* Results Display */}
                <div className="flex flex-col h-full bg-blue-500/5 rounded-xl border border-blue-500/20 p-5">
                    {results ? (
                        <div className="space-y-5 animate-fadeIn">
                            <div>
                                <p className="text-xs text-blue-400 font-bold uppercase tracking-wider mb-1">
                                    {language === 'vi' ? 'Số tiền rủi ro' : 'Total Risk Amount'}
                                </p>
                                <p className="text-3xl font-bold text-white">
                                    ${results.riskAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </p>
                            </div>

                            <div className="h-px bg-blue-500/20 w-full"></div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <p className="text-xs text-text-secondary mb-1">
                                        {language === 'vi' ? 'Kích thước Vị thế ($)' : 'Position Size (USD)'}
                                    </p>
                                    <p className="text-xl font-bold text-emerald-400">
                                        ${results.sizeDollars.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs text-text-secondary mb-1">
                                        {language === 'vi' ? 'Đòn bẩy gợi ý' : 'Suggested Leverage'}
                                    </p>
                                    <p className="text-xl font-bold text-orange-400">
                                        {results.leverage.toFixed(2)}x
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs text-text-secondary mb-1">
                                        {language === 'vi' ? 'Số lượng Units' : 'Units to Buy/Sell'}
                                    </p>
                                    <p className="text-xl font-bold text-blue-300">
                                        {results.sizeUnits.toFixed(4)}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs text-text-secondary mb-1">
                                        {language === 'vi' ? 'Khoảng cách SL' : 'SL Distance'}
                                    </p>
                                    <p className="text-xl font-bold text-red-400">
                                        {results.priceDiffPercent.toFixed(2)}%
                                    </p>
                                </div>
                            </div>

                            <div className="mt-auto pt-4 flex items-start gap-2 text-xs text-text-secondary leading-relaxed bg-black/20 p-3 rounded-lg">
                                <Info size={14} className="flex-shrink-0 mt-0.5 text-blue-400" />
                                <p>
                                    {language === 'vi'
                                        ? "Hãy luôn tuân thủ mức rủi ro này để bảo vệ tài khoản của bạn khỏi chuỗi thua lỗ."
                                        : "Always adhere to this risk level to protect your account from losing streaks."}
                                </p>
                            </div>
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center flex-1 text-center opacity-40">
                            <Calculator size={48} className="mb-4" />
                            <p className="text-sm">
                                {language === 'vi' ? 'Nhập dữ liệu để xem kết quả tính toán' : 'Enter data to see calculation results'}
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
