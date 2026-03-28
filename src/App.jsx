import { lazy, Suspense, useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import Layout from './components/Layout';
import ProtectedRoute from './components/ui/ProtectedRoute';
import PageLoader from './components/ui/PageLoader';
// import BackgroundAI from './components/BackgroundAI'; // REMOVED

// Lazy load pages
const ActivationPage = lazy(() => import('./pages/ActivationPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const ApiPage = lazy(() => import('./pages/ApiPage'));
const HistoryPage = lazy(() => import('./pages/HistoryPage'));
const SetupPage = lazy(() => import('./pages/SetupPage'));
const SummaryPage = lazy(() => import('./pages/SummaryPage'));
const PlanPage = lazy(() => import('./pages/PlanPage'));
const ChartPage = lazy(() => import('./pages/ChartPage'));
const RiskManagementPage = lazy(() => import('./pages/RiskManagementPage'));
const BacktestingPage = lazy(() => import('./pages/BacktestingPage'));
const LeaderboardPage = lazy(() => import('./pages/LeaderboardPage'));

import ErrorBoundary from './components/ui/ErrorBoundary';
import { AppProvider } from './contexts/AppContext';
import { TradeProvider } from './contexts/TradeContext';
import { AuthProvider } from './contexts/AuthContext';
import LoginPage from './pages/Auth/LoginPage';
import RegisterPage from './pages/Auth/RegisterPage';

function App() {
    const location = useLocation();

    return (
        <ErrorBoundary>
            <AuthProvider>
                <AppProvider>
                    <TradeProvider>
                        <AnimatePresence mode="wait">
                            <Routes location={location}>
                                <Route path="/activation" element={
                                    <motion.div
                                        initial={{ opacity: 0, x: 20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: -20 }}
                                        transition={{ duration: 0.3 }}
                                    >
                                        <ActivationPage />
                                    </motion.div>
                                } />

                                <Route path="/login" element={<LoginPage />} />
                                <Route path="/register" element={<RegisterPage />} />

                                <Route element={<ProtectedRoute />}>
                                    <Route path="/*" element={
                                        <Layout>
                                            <Suspense fallback={<PageLoader />}>
                                                <motion.div
                                                    key={location.pathname}
                                                    initial={{ opacity: 0, y: 10 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    exit={{ opacity: 0, y: -10 }}
                                                    transition={{ duration: 0.4, ease: "easeOut" }}
                                                    className="w-full"
                                                >
                                                    <Routes>
                                                        <Route path="/" element={<DashboardPage />} />
                                                        <Route path="/api" element={<ApiPage />} />
                                                        <Route path="/history" element={<HistoryPage />} />
                                                        <Route path="/chart" element={<ChartPage />} />
                                                        <Route path="/setup" element={<SetupPage />} />
                                                        <Route path="/summary" element={<SummaryPage />} />
                                                        <Route path="/plan" element={<PlanPage />} />
                                                        <Route path="/risk" element={<RiskManagementPage />} />
                                                        <Route path="/backtest" element={<BacktestingPage />} />
                                                        <Route path="/leaderboard" element={<LeaderboardPage />} />
                                                    </Routes>
                                                </motion.div>
                                            </Suspense>
                                        </Layout>
                                    } />
                                </Route>
                            </Routes>
                        </AnimatePresence>
                    </TradeProvider>
                </AppProvider>
            </AuthProvider>
        </ErrorBoundary>
    );
}

export default App;
