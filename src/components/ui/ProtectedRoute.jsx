import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Navigate, Outlet } from 'react-router-dom';

const ProtectedRoute = () => {
    const { currentUser, loading: authLoading } = useAuth();
    const [isActivated, setIsActivated] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const checkActivation = async () => {
            if (window.electronAPI) {
                try {
                    const license = await window.electronAPI.getLicense();
                    setIsActivated(!!license);
                } catch (error) {
                    console.error("Activation check failed:", error);
                    setIsActivated(false);
                }
            } else {
                // Not in Electron environment (development web browse)
                setIsActivated(true);
            }
            setLoading(false);
        };
        checkActivation();
    }, []);

    if (authLoading || loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen bg-slate-950 text-slate-400 gap-4">
                <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                <p className="text-sm font-medium uppercase tracking-widest">Securing Connection...</p>
            </div>
        );
    }

    if (!currentUser) {
        return <Navigate to="/login" replace />;
    }

    if (isActivated === false) {
        return <Navigate to="/activation" replace />;
    }

    return <Outlet />;
};

export default ProtectedRoute;
