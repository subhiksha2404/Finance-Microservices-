import { yupResolver } from '@hookform/resolvers/yup';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import * as yup from 'yup';
import authService from '../../api/authService';

const schema = yup.object({
    firstName: yup.string().required('First name is required'),
    lastName:  yup.string().required('Last name is required'),
    username:  yup.string().required('Username is required'),
    email:     yup.string().email('Invalid email').required('Email is required'),
    password:  yup.string().min(8, 'Min 8 characters').required('Password is required'),
    confirmPassword: yup.string()
        .oneOf([yup.ref('password')], 'Passwords must match')
        .required('Confirm password is required'),
    phone:   yup.string(),
    address: yup.string(),
});

const RegisterPage = () => {
    const [serverError, setServerError] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const { register, handleSubmit, formState: { errors } } = useForm({ resolver: yupResolver(schema) });

    const onSubmit = async (data) => {
        setServerError(''); setLoading(true);
        const { confirmPassword, ...payload } = data;
        try {
            await authService.register(payload);
            navigate('/login');
        } catch (err) {
            setServerError(err.response?.data?.message || 'Registration failed');
        } finally { setLoading(false); }
    };

    return (
        <div className="auth-bg">
            <div className="auth-card" style={{ maxWidth: 500 }}>
                <h1 style={{ textAlign: 'center', marginBottom: 20 }}>Register</h1>

                {serverError && <div className="error-banner">{serverError}</div>}

                <form onSubmit={handleSubmit(onSubmit)} noValidate>
                    <div className="form-row">
                        <div className="form-group">
                            <label>First Name <span className="req">*</span></label>
                            <input type="text" placeholder="Enter first name" {...register('firstName')} />
                            {errors.firstName && <span className="field-error">{errors.firstName.message}</span>}
                        </div>
                        <div className="form-group">
                            <label>Last Name <span className="req">*</span></label>
                            <input type="text" placeholder="Enter last name" {...register('lastName')} />
                            {errors.lastName && <span className="field-error">{errors.lastName.message}</span>}
                        </div>
                    </div>

                    <div className="form-group">
                        <label>Username <span className="req">*</span></label>
                        <input type="text" placeholder="Enter username" {...register('username')} />
                        {errors.username && <span className="field-error">{errors.username.message}</span>}
                    </div>

                    <div className="form-group">
                        <label>Email <span className="req">*</span></label>
                        <input type="email" placeholder="Enter email address" {...register('email')} />
                        {errors.email && <span className="field-error">{errors.email.message}</span>}
                    </div>

                    <div className="form-group">
                        <label>Password <span className="req">*</span></label>
                        <input type="password" placeholder="Enter password (min 8 characters)" {...register('password')} />
                        {errors.password && <span className="field-error">{errors.password.message}</span>}
                    </div>

                    <div className="form-group">
                        <label>Confirm Password <span className="req">*</span></label>
                        <input type="password" placeholder="••••••••" {...register('confirmPassword')} />
                        {errors.confirmPassword && <span className="field-error">{errors.confirmPassword.message}</span>}
                    </div>

                    <div className="form-row">
                        <div className="form-group">
                            <label>Phone</label>
                            <input type="tel" placeholder="Enter phone number" {...register('phone')} />
                        </div>
                        <div className="form-group">
                            <label>Address</label>
                            <input type="text" placeholder="Enter address" {...register('address')} />
                        </div>
                    </div>

                    <button
                        type="submit"
                        className="btn-primary"
                        disabled={loading}
                        style={{ width: '100%', padding: '10px', justifyContent: 'center', fontSize: '0.9rem' }}
                    >
                        {loading ? 'Creating account...' : 'Create account'}
                    </button>
                </form>

                <p style={{ textAlign: 'center', marginTop: 14, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    Already have an account? <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 600 }}>Login here</Link>
                </p>
            </div>
        </div>
    );
};

export default RegisterPage;
