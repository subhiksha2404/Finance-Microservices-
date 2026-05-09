import { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import AccountRequestService from '../../api/accountRequestService';
import AccountService from '../../api/accountService';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from './LoadingSpinner';

/**
 * Flow for ACCOUNT_HOLDER:
 *  no approved request  → /account-request-status  (create / check request)
 *  approved, !pinGenerated, balance=0 → /setup-pin  (must set PIN first)
 *  approved, pinGenerated, balance=0  → /initial-payment  (must deposit first)
 *  approved, pinGenerated, balance>0  → allow through (full app)
 *
 * requiresSetup=true  → enforces the flow above
 * requiresSetup=false → just needs to be logged in (onboarding pages use this)
 */
const ProtectedRoute = ({ requiresSetup = false, allowedRoles }) => {
    const { user, loading, isAccountHolder, isAdminOrManager } = useAuth();
    const [status, setStatus] = useState('checking');
    const [checkedPath, setCheckedPath] = useState(null);
    const location = useLocation();
    // status: checking | no_request | pending | need_pin | need_payment | ready

    useEffect(() => {
        const setResult = (newStatus) => {
            setStatus(newStatus);
            setCheckedPath(location.pathname);
        };

        if (!requiresSetup || !user) { setResult('ready'); return; }
        if (isAdminOrManager)        { setResult('ready'); return; }
        if (!isAccountHolder)        { setResult('ready'); return; }

        setStatus('checking');
        AccountRequestService.getMyRequests(user.id)
            .then(async res => {
                const reqs = res.data || [];
                const approved = reqs.find(r => r.status === 'APPROVED');
                if (!approved) {
                    const hasPending = reqs.some(r => r.status === 'PENDING');
                    setResult(hasPending ? 'pending' : 'no_request');
                    return;
                }
                // Has approved request — check account state
                const accRes = await AccountService.getAccountsByUser(user.id);
                const accounts = accRes.data || [];
                if (accounts.length === 0) { setResult('no_request'); return; }

                const acc = accounts[0];
                const pinOk    = acc.pinGenerated === true;
                const balanceOk = parseFloat(acc.balance || 0) > 0;

                if (!pinOk)    { setResult('need_pin');     return; }
                if (!balanceOk){ setResult('need_payment'); return; }
                setResult('ready');
            })
            .catch(() => setResult('no_request'));
    }, [user, requiresSetup, location.pathname, isAdminOrManager, isAccountHolder]);

    if (loading)                  return <LoadingSpinner full />;
    if (!user)                    return <Navigate to="/login" replace />;
    if (allowedRoles && !allowedRoles.includes(user.role))
                                  return <Navigate to="/dashboard" replace />;

    if (requiresSetup && isAccountHolder) {
        // If we haven't validated the current pathname yet, show loading
        if (checkedPath !== location.pathname) {
            return <LoadingSpinner full />;
        }
        if (status === 'no_request')   return <Navigate to="/account-request-status" replace />;
        if (status === 'pending')      return <Navigate to="/account-request-status" replace />;
        if (status === 'need_pin')     return <Navigate to="/setup-pin" replace />;
        if (status === 'need_payment') return <Navigate to="/initial-payment" replace />;
    }

    return <Outlet />;
};

export default ProtectedRoute;