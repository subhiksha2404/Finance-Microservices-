import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import authService from '../api/authService';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser]       = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        try {
            const token      = localStorage.getItem('token');
            const storedUser = localStorage.getItem('user');
            if (token && storedUser) setUser(JSON.parse(storedUser));
        } catch {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
        } finally {
            setLoading(false);
        }
    }, []);

    const login = async (credentials) => {
        setLoading(true);
        try {
            const response = await authService.login(credentials);
            const { token, user: userData } = response.data;
            localStorage.setItem('token', token);
            localStorage.setItem('user', JSON.stringify(userData));
            setUser(userData);
            return response;
        } finally { setLoading(false); }
    };

    const logout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setUser(null);
    };

    const updateUser = (partial) => {
        setUser(prev => {
            const updated = { ...prev, ...partial };
            localStorage.setItem('user', JSON.stringify(updated));
            return updated;
        });
    };

    const [unreadCount, setUnreadCount] = useState(0);

    const refreshUnread = useCallback(async (uid) => {
        const id = uid ?? user?.id;
        if (!id) return;
        try {
            const { default: NotificationService } = await import('../api/notificationService');
            const r = await NotificationService.getUnreadCount(id);
            setUnreadCount(r.data || 0);
        } catch { setUnreadCount(0); }
    }, [user?.id]);

    // Refresh on user change
    useEffect(() => { if (user?.id) refreshUnread(user.id); }, [refreshUnread, user?.id]);

    const role = user?.role;
    return (
        <AuthContext.Provider value={{
            user, loading, login, logout, updateUser,
            unreadCount, refreshUnread,
            isAdmin:          role === 'ADMIN',
            isManager:        role === 'FINANCE_MANAGER',
            isAccountHolder:  role === 'ACCOUNT_HOLDER',
            isAdminOrManager: role === 'ADMIN' || role === 'FINANCE_MANAGER',
        }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be used within AuthProvider');
    return ctx;
};

export default AuthContext;