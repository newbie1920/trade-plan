import { useState, useEffect } from 'react';
import { store } from '../../lib/store';

const TRADING_ADVICE = {
    vi: [
        "Nhớ đặt TP/SL đầy đủ nhé! 🛡️", "Vào nhiều lệnh quá không tốt! ☕",
        "Trend is friend - Theo xu hướng! 📈", "Hãy nhìn đa khung thời gian! 🕵️‍♂️",
        "Quản lý rủi ro trên hết! 💎", "Đủ target rồi thì nghỉ ngơi! 🏖️",
        "Bảo vệ vốn là ưu tiên số 1! 💸",
        "Phân tích kỹ trước khi vào lệnh! 🔍", "Đừng nghe theo kèo đám đông! 📢",
        "Chốt lời không bao giờ sai! 💰",
        "Tin tức chỉ là chất xúc tác! 📰", "Sức khỏe quan trọng hơn tiền! 🍎",
        "Đừng bao giờ all-in! 🚫", "Chia nhỏ vốn để quản trị! 🧺",
        "Hãy giao dịch những gì bạn thấy! 👁️",
        "Rrs (Risk:Reward) phải hợp lý! ⚖️", "Đừng cố dự đoán đỉnh đáy! 🏔️", "Chờ xác nhận rồi mới vào! ✔️",
        "Hỗ trợ/Kháng cự là nền tảng! 🏛️", "Volume không biết nói dối! 📊", "Price Action là vua! 👑",
        "Đừng mạo hiểm quá 2% mỗi lệnh! 🧮",
        "Thị trường luôn có cơ hội mới! 🚀", "Mỗi lệnh là một xác suất! 🎲",
        "Lợi nhuận bền vững là mục tiêu! 🔄", "Tập trung vào quá trình, không phải kết quả! ⚙️",
        "Thị trường luôn luôn đúng! 📍", "Học cách đứng ngoài quan sát! 👀",
        "Không có lệnh cũng là một vị thế! 🧊", "Giao dịch ít nhưng chất lượng! ✨", "Sự đơn giản là tinh tế nhất! 💡",
        "Đừng để một lệnh làm cháy tài khoản! 🚒", "Xác định điểm thoát trước khi vào! 🚪",
        "Trade đúng kế hoạch là thành công! 🏁",
        "Chart h4/Daily cho cái nhìn dài hạn! 🔭", "Nến rút râu nói lên nhiều điều! 🕯️", "Liquidity là nơi cá mập săn! 🦈",
        "Hãy tôn trọng kế hoạch của bạn! 🫡", "Mỗi ngày là một cơ hội học hỏi! 🎓",
        "Tập trung vào 1-2 cặp tiền/coin thôi! 🎯",
        "Kế hoạch giao dịch là bản đồ! 🗺️", "Thà lỡ cơ hội còn hơn mất tiền! 🚧",
        "Vận hành vốn như một doanh nghiệp! 🏭", "Sai thì sửa, chớ có lì! 🛠️", "Thị trường là người thầy tốt nhất! 👨‍🏫",
        "Kiếm được tiền đã khó, giữ được càng khó! 🔐", "Đừng quên rút tiền lời ra hưởng thụ! 🧧", "Hãy giữ cho chart sạch sẽ! 🧹",
        "Dòng tiền luôn tìm đến sự kiên nhẫn! 🏹",
        "Cân bằng giữa công việc và giải trí! 🎭"
    ],
    en: [
        "Set your TP/SL! 🛡️", "Avoid overtrading! ☕", "Don't revenge trade! ⚠️",
        "Trend is your friend! 📈", "Check higher timeframes! 🕵️‍♂️", "Patience is key! 🔑",
        "Don't let FOMO win! 🧠", "Risk management first! 💎", "Take a break! 🏖️",
        "Cut your losses early! ✂️", "Discipline equals profit! 📏", "Protect your capital! 💸",
        "The market is always right! 📍", "Trade the plan, not the mood! 🤖", "Quality over quantity! ✨"
    ]
};

export default function BullBearPet() {
    const [bullState, setBullState] = useState('none'); // 'none', 'appear', 'vanish'
    const [bearState, setBearState] = useState('none');
    const [bullMsg, setBullMsg] = useState("");
    const [bearMsg, setBearMsg] = useState("");
    const [appConfig, setAppConfig] = useState({ showPets: true, language: 'vi' });

    useEffect(() => {
        const load = async () => {
            const saved = await store.get('appConfig', { showPets: true, language: 'vi' });
            setAppConfig(saved);
        };
        load();
        const sync = (e) => setAppConfig(e.detail);
        window.addEventListener('appConfigChanged', sync);
        return () => window.removeEventListener('appConfigChanged', sync);
    }, []);

    const getRandomMsg = (type) => {
        const lang = appConfig.language || 'vi';
        const defaultPool = TRADING_ADVICE[lang] || TRADING_ADVICE.vi;
        const customPool = appConfig.customReminders || [];

        // Merge pools
        const fullPool = [...defaultPool, ...customPool];
        return fullPool[Math.floor(Math.random() * fullPool.length)];
    };

    // Bull Timer: Every 5s, appear for 2s
    useEffect(() => {
        if (!appConfig.showPets) return;
        const trigger = () => {
            const duration = (appConfig.petVisibleDuration || 3) * 1000;
            setBullMsg(getRandomMsg('bull'));
            setBullState('appear');
            setTimeout(() => setBullState('vanish'), duration);
            setTimeout(() => setBullState('none'), duration + 500);
        };

        const interval = setInterval(trigger, (appConfig.bullInterval || 10) * 1000);
        // Initial trigger
        const first = setTimeout(trigger, 1000);

        return () => {
            clearInterval(interval);
            clearTimeout(first);
        };
    }, [appConfig.showPets, appConfig.language, appConfig.bullInterval, appConfig.petVisibleDuration]);

    // Bear Timer: Every 19s, appear for 2s
    useEffect(() => {
        if (!appConfig.showPets) return;
        const trigger = () => {
            const duration = (appConfig.petVisibleDuration || 3) * 1000;
            setBearMsg(getRandomMsg('bear'));
            setBearState('appear');
            setTimeout(() => setBearState('vanish'), duration);
            setTimeout(() => setBearState('none'), duration + 500);
        };

        const interval = setInterval(trigger, (appConfig.bearInterval || 19) * 1000);
        const first = setTimeout(trigger, 3000);

        return () => {
            clearInterval(interval);
            clearTimeout(first);
        };
    }, [appConfig.showPets, appConfig.language, appConfig.bearInterval, appConfig.petVisibleDuration]);

    if (!appConfig.showPets) return null;

    return (
        <>
            {/* Bull - Left */}
            {bullState !== 'none' && (
                <div
                    className={`pet-container pet-bull ${bullState === 'appear' ? 'pet-appear' : 'pet-vanish'}`}
                    style={{ '--pet-color': '#22c55e' }}
                >
                    <div className="pet-bubble">{bullMsg}</div>
                    <div className="pet-icon">🐂</div>
                </div>
            )}

            {/* Bear - Right */}
            {bearState !== 'none' && (
                <div
                    className={`pet-container pet-bear ${bearState === 'appear' ? 'pet-appear' : 'pet-vanish'}`}
                    style={{ '--pet-color': '#ef4444' }}
                >
                    <div className="pet-bubble">{bearMsg}</div>
                    <div className="pet-icon">🐻</div>
                </div>
            )}
        </>
    );
}
