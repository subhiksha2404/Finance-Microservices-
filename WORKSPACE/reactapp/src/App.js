import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/common/ProtectedRoute';
import Layout from './components/layout/Layout';
import { AuthProvider } from './context/AuthContext';

// Public
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';

// Onboarding (locked state — use own layout with LockedNavbar)
import AccountRequestStatusPage from './pages/accounts/AccountRequestStatusPage';
import CreateAccountPage from './pages/accounts/CreateAccountPage';
import SetUpPinPage from './pages/accounts/SetUpPinPage';
import InitialPaymentPage from './pages/payments/InitialPaymentPage';

// Main app pages
import AccountApprovalPage from './pages/accounts/AccountApprovalPage';
import AnalyticsPage from './pages/analytics/AnalyticsPage';
import AccountsPage from './pages/accounts/AccountsPage';
import ChatPage from './pages/chat/ChatPage';
import DashboardPage from './pages/dashboard/DashboardPage';
import NotificationsPage from './pages/notifications/NotificationsPage';
import PaymentsPage from './pages/payments/PaymentsPage';
import ProfilePage from './pages/profile/ProfilePage';
import TransactionsPage from './pages/transactions/TransactionsPage';
import UsersPage from './pages/users/UsersPage';

function App() {
    return (
        <AuthProvider>
            <BrowserRouter>
                <Routes>
                    {/* ── Public ── */}
                    <Route path="/login"    element={<LoginPage />} />
                    <Route path="/register" element={<RegisterPage />} />

                    {/* ── Onboarding (just needs login, no setup check) ── */}
                    <Route element={<ProtectedRoute />}>
                        <Route path="/account-request-status" element={<AccountRequestStatusPage />} />
                        <Route path="/create-account"         element={<CreateAccountPage />} />
                        <Route path="/setup-pin"              element={<SetUpPinPage />} />
                        <Route path="/initial-payment"        element={<InitialPaymentPage />} />
                        <Route path="/support"                element={<ChatPage />} />
                    </Route>

                    {/* ── Full app (requiresSetup enforces pin + payment done) ── */}
                    <Route element={<ProtectedRoute requiresSetup />}>
                        <Route element={<Layout />}>
                            <Route path="/dashboard"     element={<DashboardPage />} />
                            <Route path="/accounts"      element={<AccountsPage />} />
                            <Route path="/transactions"  element={<TransactionsPage />} />
                            <Route path="/payments"      element={<PaymentsPage />} />
                            <Route path="/notifications" element={<NotificationsPage />} />
                            <Route path="/chat"          element={<ChatPage />} />
                            <Route path="/profile"       element={<ProfilePage />} />

                            {/* Admin / Manager only */}
                            <Route element={<ProtectedRoute allowedRoles={['ADMIN','FINANCE_MANAGER']} />}>
                                <Route path="/users"            element={<UsersPage />} />
                                <Route path="/account-approval" element={<AccountApprovalPage />} />
                            </Route>

                            {/* Admin only */}
                            <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
                                <Route path="/analytics" element={<AnalyticsPage />} />
                            </Route>
                        </Route>
                    </Route>

                    <Route path="/"  element={<Navigate to="/dashboard" replace />} />
                    <Route path="*"  element={<Navigate to="/dashboard" replace />} />
                </Routes>
            </BrowserRouter>
        </AuthProvider>
    );
}

export default App;