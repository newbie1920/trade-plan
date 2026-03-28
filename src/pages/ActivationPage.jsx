import { useState, useEffect } from 'react';
import { db } from '../lib/firebase';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { Key, ShieldCheck, Cpu, AlertCircle, CheckCircle, RefreshCw, LogOut } from 'lucide-react';

export default function ActivationPage() {
    const [licenseKey, setLicenseKey] = useState('');
    const [status, setStatus] = useState('idle'); // idle, loading, success, error
    const [errorMsg, setErrorMsg] = useState('');
    const [hwid, setHwid] = useState('');

    useEffect(() => {
        const fetchHwid = async () => {
            if (window.electronAPI) {
                const id = await window.electronAPI.getMachineId();
                setHwid(id);
            }
        };
        fetchHwid();
    }, []);

    const handleActivate = async () => {
        if (!licenseKey.trim()) {
            setErrorMsg('Vui lòng nhập Key kích hoạt');
            return;
        }

        setStatus('loading');
        setErrorMsg('');

        try {
            const key = licenseKey.trim(); // Dùng đúng ký tự người dùng nhập (phân biệt hoa thường)
            const docRef = doc(db, "licenses", key);
            const docSnap = await getDoc(docRef);

            if (docSnap.exists()) {
                const data = docSnap.data();

                // Kiểm tra xem key có bị ban không (theo tên field trong ảnh: isbannend)
                if (data.isbannend) {
                    setStatus('error');
                    setErrorMsg('Key này đã bị khóa khỏi hệ thống.');
                    return;
                }

                // Kiểm tra HWID để khóa máy
                if (data.hwid && data.hwid !== hwid) {
                    setStatus('error');
                    setErrorMsg('Key này đã được sử dụng trên một máy tính khác.');
                    return;
                }

                // Kiểm tra xem key có hiệu lực không (theo tên field trong ảnh: activated)
                // Lưu ý: Nếu trong DB 'activated' là false, hệ thống sẽ coi là key bị vô hiệu hóa
                if (data.activated === false) {
                    setStatus('error');
                    setErrorMsg('Key này hiện đang ở trạng thái vô hiệu hóa. Vui lòng kiểm tra lại trạng thái "activated" trong database.');
                    return;
                }

                // Activate for this machine if not already set
                if (!data.hwid) {
                    await updateDoc(docRef, {
                        hwid: hwid,
                        activatedAt: new Date().toISOString()
                    });
                }

                // Save to local store
                if (window.electronAPI) {
                    await window.electronAPI.setLicense({
                        key: licenseKey,
                        hwid: hwid,
                        type: data.type || 'standard'
                    });
                }

                setStatus('success');
                setTimeout(() => {
                    window.location.href = '/';
                }, 1500);
            } else {
                setStatus('error');
                setErrorMsg('Mã kích hoạt không tồn tại hoặc không hợp lệ.');
            }
        } catch (error) {
            console.error("Activation error:", error);
            setStatus('error');
            setErrorMsg('Lỗi kết nối máy chủ. Vui lòng kiểm tra internet và thử lại.');
        }
    };

    return (
        <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 relative overflow-hidden">
            {/* Background Decorative Elements */}
            <div className="absolute top-0 left-0 w-full h-full pointer-events-none">
                <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/10 rounded-full blur-[120px] animate-pulse"></div>
                <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-purple-600/10 rounded-full blur-[120px] animate-pulse"></div>
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full opacity-10 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')]"></div>
            </div>

            <div className="max-w-md w-full relative z-10">
                <div className="glass overflow-hidden rounded-[2rem] border border-white/10 shadow-2xl">
                    <div className="bg-gradient-to-br from-blue-600 to-indigo-700 p-8 text-white relative">
                        <div className="absolute top-4 right-4 text-white/20">
                            <ShieldCheck size={100} strokeWidth={1} />
                        </div>
                        <h2 className="text-3xl font-black italic tracking-tighter uppercase mb-2">Activation</h2>
                        <p className="text-blue-100 text-sm font-medium uppercase tracking-widest opacity-80">System Security Protocol</p>
                    </div>

                    <div className="p-8 space-y-6">
                        <div className="space-y-2">
                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] pl-1">
                                Enter License Protocol Key
                            </label>
                            <div className="relative group">
                                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-blue-500 transition-colors">
                                    <Key size={20} />
                                </div>
                                <input
                                    type="text"
                                    value={licenseKey}
                                    onChange={(e) => setLicenseKey(e.target.value)}
                                    placeholder="XXXX-XXXX-XXXX-XXXX"
                                    className="w-full bg-slate-900/50 border border-white/5 rounded-2xl py-5 pl-12 pr-4 font-mono text-xl tracking-widest text-white focus:outline-none focus:border-blue-500/50 transition-all placeholder:text-slate-700"
                                />
                                {status === 'success' && (
                                    <div className="absolute right-4 top-1/2 -translate-y-1/2 text-green-500 animate-bounce">
                                        <CheckCircle size={24} />
                                    </div>
                                )}
                            </div>
                        </div>

                        {errorMsg && (
                            <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 flex items-start gap-3 animate-headShake">
                                <AlertCircle className="text-red-500 shrink-0" size={18} />
                                <p className="text-xs text-red-400 font-bold uppercase leading-relaxed">{errorMsg}</p>
                            </div>
                        )}

                        <button
                            onClick={handleActivate}
                            disabled={status === 'loading' || status === 'success'}
                            className={`w-full py-5 rounded-2xl font-black text-lg italic uppercase tracking-widest transition-all relative overflow-hidden group ${status === 'success'
                                ? 'bg-green-600 text-white'
                                : 'bg-blue-600 hover:bg-blue-500 text-white shadow-xl shadow-blue-600/20 active:scale-[0.98]'
                                }`}
                        >
                            <span className="relative z-10 flex items-center justify-center gap-3">
                                {status === 'loading' ? (
                                    <>
                                        <RefreshCw size={24} className="animate-spin" />
                                        Verifying...
                                    </>
                                ) : status === 'success' ? (
                                    <>
                                        <ShieldCheck size={24} />
                                        System Activated
                                    </>
                                ) : (
                                    'Initialize Activation'
                                )}
                            </span>
                            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:animate-[shimmer_2s_infinite]"></div>
                        </button>

                        <div className="pt-6 border-t border-white/5 flex flex-col gap-4">
                            <div className="flex items-center justify-between text-[10px] font-bold font-mono">
                                <span className="text-slate-500 uppercase tracking-widest flex items-center gap-2">
                                    <Cpu size={14} />
                                    Hardware ID
                                </span>
                                <span className="text-slate-400 truncate max-w-[150px]">{hwid || 'DETECTION_FAILED'}</span>
                            </div>
                            <p className="text-[10px] text-slate-600 text-center uppercase leading-loose italic">
                                * Licensing is tied to your unique hardware signature.
                                Support: <span className="text-blue-500/50 underline cursor-help">support@trading-protocol.io</span>
                            </p>
                        </div>
                    </div>
                </div>

                <div className="mt-8 flex justify-center">
                    <button
                        onClick={() => window.location.reload()}
                        className="text-slate-600 hover:text-slate-400 text-xs font-bold uppercase tracking-widest flex items-center gap-2 transition-colors"
                    >
                        <LogOut size={14} />
                        Exit System
                    </button>
                </div>
            </div>
        </div>
    );
}
