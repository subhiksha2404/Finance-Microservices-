import { yupResolver } from '@hookform/resolvers/yup';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import * as yup from 'yup';
import { useAuth } from '../../context/AuthContext';

const schema = yup.object({
    username: yup.string().required('Username is required'),
    password: yup.string().required('Password is required'),
});

const LoginPage = () => {
    const [serverError, setServerError] = useState('');
    const [loading, setLoading] = useState(false);
    const { login } = useAuth();
    const navigate = useNavigate();

    const { register, handleSubmit, formState: { errors } } = useForm({ resolver: yupResolver(schema) });

    const onSubmit = async (data) => {
        setServerError(''); setLoading(true);
        try {
            await login(data);
            navigate('/dashboard');
        } catch (err) {
            setServerError(err.response?.data?.message || 'Invalid credentials');
        } finally { setLoading(false); }
    };

    return (
        <div className="auth-bg">
            <div className="auth-card" style={{ maxWidth: 400 }}>
                <div className="auth-logo">Finance Application</div>
                <h1 style={{ fontSize: '1rem', fontWeight: 500, textAlign: 'center', marginBottom: 20, color: 'var(--text-muted)' }}>Login</h1>

                {serverError && <div className="error-banner">{serverError}</div>}

                <form onSubmit={handleSubmit(onSubmit)} noValidate>
                    <div className="form-group">
                        <label>Username <span className="req">*</span></label>
                        <input type="text" placeholder="Enter your username" {...register('username')} />
                        {errors.username && <span className="field-error">{errors.username.message}</span>}
                    </div>
                    <div className="form-group">
                        <label>Password <span className="req">*</span></label>
                        <input type="password" placeholder="Enter your password" {...register('password')} />
                        {errors.password && <span className="field-error">{errors.password.message}</span>}
                    </div>
                    <button
                        type="submit"
                        className="btn-primary"
                        disabled={loading}
                        style={{ width: '100%', padding: '10px', marginTop: 4, justifyContent: 'center', fontSize: '0.9rem' }}
                    >
                        {loading ? 'Signing in...' : 'Sign in'}
                    </button>
                </form>

                <p style={{ textAlign: 'center', marginTop: 16, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    Don't have an account? <Link to="/register" style={{ color: 'var(--primary)', fontWeight: 600 }}>Register here</Link>
                </p>
            </div>
        </div>
    );
};

export default LoginPage;
