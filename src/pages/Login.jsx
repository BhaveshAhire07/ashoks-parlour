import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    User,
    Lock,
    Mail,
    CheckCircle,
    Phone,
    Shield,
    LogIn,
    UserPlus,
    Eye,
    EyeOff,
    ArrowLeft
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';

const GoogleIcon = () => (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
        <path
            fill="#EA4335"
            d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.8-5.4 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12S6.8 21.5 12 21.5c6.9 0 9.1-4.8 9.1-7.3 0-.5-.1-.9-.1-1.3H12z"
        />
        <path
            fill="#34A853"
            d="M3.6 7.4l3.2 2.3C7.7 7.6 9.7 6.1 12 6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.4 14.6 2.5 12 2.5 8.3 2.5 5.1 4.6 3.6 7.4z"
        />
        <path
            fill="#FBBC05"
            d="M12 21.5c2.5 0 4.7-.8 6.3-2.3l-2.9-2.4c-.8.6-1.9 1-3.4 1-2.6 0-4.8-1.7-5.6-4.1l-3.2 2.5c1.5 3.1 4.8 5.3 8.8 5.3z"
        />
        <path
            fill="#4285F4"
            d="M21.1 14.2c0-.5-.1-.9-.1-1.3H12v3.9h5.4c-.3 1.3-1 2.3-2 3l2.9 2.4c1.7-1.6 2.8-4 2.8-8z"
        />
    </svg>
);

const AppleIcon = () => (
    <svg className="w-4 h-4 shrink-0 fill-current" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
    </svg>
);

const Login = () => {
    const [currentView, setCurrentView] = useState('signIn');
    const [formData, setFormData] = useState({ name: '', email: '', password: '', phone: '' });
    const [showPassword, setShowPassword] = useState(false);
    const [isResetSent, setIsResetSent] = useState(false);
    const [statusMessage, setStatusMessage] = useState('');
    const [authError, setAuthError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [oauthLoading, setOauthLoading] = useState(null);
    const navigate = useNavigate();
    const { login, loginWithGoogle, loginWithApple, register, setupLocalAdmin, resetPassword, canSetupLocalAdmin } = useAuth();

    const switchView = (view) => {
        setCurrentView(view);
        setAuthError('');
        setStatusMessage('');
        setIsResetSent(false);
        setShowPassword(false);
    };

    const handleOAuthSignIn = async (provider) => {
        setAuthError('');
        setStatusMessage('');
        setOauthLoading(provider);
        try {
            const result = provider === 'apple' ? await loginWithApple() : await loginWithGoogle();
            if (!result.success) {
                setAuthError(result.error);
            }
        } finally {
            setOauthLoading(null);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setAuthError('');
        setStatusMessage('');
        setIsSubmitting(true);

        try {
            if (currentView === 'forgotPassword') {
                const result = await resetPassword(formData.email);
                if (!result.success) {
                    setAuthError(result.error);
                    return;
                }
                setIsResetSent(true);
                setStatusMessage('If an account exists for that email, reset instructions have been sent.');
                setTimeout(() => {
                    switchView('signIn');
                }, 3000);
                return;
            }

            if (currentView === 'signIn') {
                const result = await login(formData.email, formData.password);
                if (!result.success) {
                    setAuthError(result.error);
                    return;
                }
                if (result.role === 'admin') {
                    navigate('/admin');
                } else {
                    navigate('/home');
                }
            } else if (currentView === 'signUp') {
                const result = await register(formData.name, formData.email, formData.password, formData.phone);
                if (!result.success) {
                    setAuthError(result.error);
                    return;
                }
                if (result.needsConfirmation) {
                    setStatusMessage('Account created! Please check your email to verify your account before signing in.');
                    switchView('signIn');
                } else {
                    navigate('/home');
                }
            } else if (currentView === 'setupAdmin') {
                const result = await setupLocalAdmin(formData);
                if (!result.success) {
                    setAuthError(result.error);
                    return;
                }
                navigate('/admin');
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    const renderQuickProviders = () => (
        <div className="space-y-3">
            <button
                type="button"
                onClick={() => handleOAuthSignIn('google')}
                disabled={Boolean(oauthLoading) || isSubmitting}
                className="w-full bg-charcoal-950 hover:bg-white/5 border border-white/10 hover:border-gold-500/40 text-white font-semibold text-xs py-3.5 px-4 rounded-xl flex items-center justify-center gap-3 transition-all disabled:opacity-60"
            >
                <GoogleIcon />
                <span>{oauthLoading === 'google' ? 'Connecting to Google...' : 'Continue with Google'}</span>
            </button>

            <button
                type="button"
                onClick={() => handleOAuthSignIn('apple')}
                disabled={Boolean(oauthLoading) || isSubmitting}
                className="w-full bg-charcoal-950 hover:bg-white/5 border border-white/10 hover:border-gold-500/40 text-white font-semibold text-xs py-3.5 px-4 rounded-xl flex items-center justify-center gap-3 transition-all disabled:opacity-60"
            >
                <AppleIcon />
                <span>{oauthLoading === 'apple' ? 'Connecting to Apple...' : 'Continue with Apple'}</span>
            </button>
        </div>
    );

    const renderDivider = () => (
        <div className="flex items-center gap-3 my-5">
            <div className="flex-1 h-px bg-white/10" />
            <span className="text-[10px] uppercase tracking-[0.25em] text-gray-500 font-bold">OR</span>
            <div className="flex-1 h-px bg-white/10" />
        </div>
    );

    return (
        <div className="min-h-screen bg-charcoal-950 flex items-center justify-center px-4 py-10 md:px-6 md:py-16 relative overflow-hidden">
            {/* Subtle Gold Background Glow */}
            <div className="hidden md:block absolute top-0 right-0 w-[500px] h-[500px] bg-gold-500/5 blur-[120px] rounded-full translate-x-1/2 -translate-y-1/2 pointer-events-none" />
            <div className="hidden md:block absolute bottom-0 left-0 w-[500px] h-[500px] bg-gold-500/5 blur-[120px] rounded-full -translate-x-1/2 translate-y-1/2 pointer-events-none" />

            <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                className="w-full max-w-[440px] relative z-10"
            >
                {/* Brand Logo Header */}
                <Link to="/home" className="flex items-center justify-center gap-3 mb-7 group">
                    <div className="w-10 h-10 bg-gradient-to-br from-gold-400 to-gold-600 rounded-xl flex items-center justify-center rotate-3 group-hover:rotate-0 transition-transform shadow-lg shadow-gold-500/20">
                        <span className="text-charcoal-950 font-serif text-xl font-black">A</span>
                    </div>
                    <div className="text-left">
                        <span className="font-serif text-xl font-black text-gradient-gold block leading-none">Ashok&apos;s</span>
                        <span className="text-[9px] uppercase tracking-[0.35em] text-gray-400 font-bold">Men&apos;s Parlour</span>
                    </div>
                </Link>

                {/* Main Auth Card */}
                <div className="bg-charcoal-900/90 backdrop-blur-xl border border-white/10 rounded-3xl shadow-[0_25px_70px_rgba(0,0,0,0.65)] overflow-hidden">
                    {/* Top Segmented Tabs (Login / Sign Up) */}
                    {(currentView === 'signIn' || currentView === 'signUp') ? (
                        <div className="pt-7 px-7 pb-2 flex justify-center">
                            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-charcoal-950 border border-white/10">
                                <button
                                    type="button"
                                    onClick={() => switchView('signIn')}
                                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                                        currentView === 'signIn'
                                            ? 'bg-gold-500 text-charcoal-950 shadow-md shadow-gold-500/20'
                                            : 'text-gray-400 hover:text-white'
                                    }`}
                                >
                                    <LogIn size={14} />
                                    <span>Login</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => switchView('signUp')}
                                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                                        currentView === 'signUp'
                                            ? 'bg-gold-500 text-charcoal-950 shadow-md shadow-gold-500/20'
                                            : 'text-gray-400 hover:text-white'
                                    }`}
                                >
                                    <UserPlus size={14} />
                                    <span>Sign Up</span>
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="pt-7 px-7 pb-2 text-center">
                            <div className="w-11 h-11 bg-gold-500/10 border border-gold-500/30 rounded-xl flex items-center justify-center mx-auto mb-3 text-gold-500">
                                {currentView === 'setupAdmin' ? <Shield size={20} /> : <Lock size={20} />}
                            </div>
                            <h2 className="font-serif text-2xl text-white">
                                {currentView === 'setupAdmin' ? 'Initialize Local Admin' : 'Reset Password'}
                            </h2>
                            <p className="text-xs text-gray-500 mt-1">
                                {currentView === 'setupAdmin'
                                    ? 'One-time local development setup'
                                    : 'Enter your email to receive a reset link'}
                            </p>
                        </div>
                    )}

                    {/* Card Body */}
                    <div className="p-6 md:p-7">
                        <AnimatePresence mode="wait">
                            <motion.div
                                key={currentView}
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -8 }}
                                transition={{ duration: 0.18 }}
                            >
                                {/* Sign Up puts Quick Providers ABOVE OR divider (matching reference layout) */}
                                {currentView === 'signUp' && (
                                    <>
                                        {renderQuickProviders()}
                                        {renderDivider()}
                                    </>
                                )}

                                <form onSubmit={handleSubmit} className="space-y-4" autoComplete="on">
                                    {(currentView === 'signUp' || currentView === 'setupAdmin') && (
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-medium text-gray-300 block">Full name</label>
                                            <div className="relative">
                                                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gold-500/70" size={16} />
                                                <input
                                                    type="text"
                                                    required
                                                    value={formData.name}
                                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                                    className="w-full bg-charcoal-950 border border-white/10 rounded-xl py-3 pl-10 pr-4 text-white text-sm placeholder:text-gray-600 focus:border-gold-500/60 outline-none transition-colors"
                                                    placeholder="Enter your full name"
                                                />
                                            </div>
                                        </div>
                                    )}

                                    <div className="space-y-1.5">
                                        <label className="text-xs font-medium text-gray-300 block">Email address</label>
                                        <div className="relative">
                                            <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gold-500/70" size={16} />
                                            <input
                                                type="email"
                                                required
                                                value={formData.email}
                                                onChange={(e) => {
                                                    setFormData({ ...formData, email: e.target.value });
                                                    setAuthError('');
                                                }}
                                                className="w-full bg-charcoal-950 border border-white/10 rounded-xl py-3 pl-10 pr-4 text-white text-sm placeholder:text-gray-600 focus:border-gold-500/60 outline-none transition-colors"
                                                placeholder="Enter your email address"
                                            />
                                        </div>
                                    </div>

                                    {currentView !== 'forgotPassword' && (
                                        <div className="space-y-1.5">
                                            <div className="flex items-center justify-between">
                                                <label className="text-xs font-medium text-gray-300">Password</label>
                                                {currentView === 'signIn' && (
                                                    <button
                                                        type="button"
                                                        onClick={() => switchView('forgotPassword')}
                                                        className="text-xs text-gold-500/90 hover:text-gold-400 font-medium transition-colors"
                                                    >
                                                        Forgot password?
                                                    </button>
                                                )}
                                            </div>
                                            <div className="relative">
                                                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gold-500/70" size={16} />
                                                <input
                                                    type={showPassword ? 'text' : 'password'}
                                                    required
                                                    value={formData.password}
                                                    onChange={(e) => {
                                                        setFormData({ ...formData, password: e.target.value });
                                                        setAuthError('');
                                                    }}
                                                    className="w-full bg-charcoal-950 border border-white/10 rounded-xl py-3 pl-10 pr-11 text-white text-sm placeholder:text-gray-600 focus:border-gold-500/60 outline-none transition-colors"
                                                    placeholder={currentView === 'signUp' ? 'Create a strong password' : 'Enter your password'}
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => setShowPassword((prev) => !prev)}
                                                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gold-500 transition-colors p-1"
                                                >
                                                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                                </button>
                                            </div>
                                            {(currentView === 'signUp' || currentView === 'setupAdmin') && (
                                                <p className="text-[11px] text-gray-500">
                                                    Min 8 characters with uppercase, lowercase, and a number.
                                                </p>
                                            )}
                                        </div>
                                    )}

                                    {(currentView === 'signUp' || currentView === 'setupAdmin') && (
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-medium text-gray-300 block">Phone number</label>
                                            <div className="relative">
                                                <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gold-500/70" size={16} />
                                                <input
                                                    type="tel"
                                                    value={formData.phone}
                                                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                                    className="w-full bg-charcoal-950 border border-white/10 rounded-xl py-3 pl-10 pr-4 text-white text-sm placeholder:text-gray-600 focus:border-gold-500/60 outline-none transition-colors"
                                                    placeholder="Enter your phone number"
                                                />
                                            </div>
                                        </div>
                                    )}

                                    {authError && (
                                        <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs leading-relaxed">
                                            {authError}
                                        </div>
                                    )}

                                    {statusMessage && (
                                        <div className="p-3 rounded-xl bg-green-500/10 border border-green-500/20 text-green-400 text-xs leading-relaxed">
                                            {statusMessage}
                                        </div>
                                    )}

                                    <button
                                        type="submit"
                                        disabled={isResetSent || isSubmitting || Boolean(oauthLoading)}
                                        className={`w-full btn-gold !py-3.5 rounded-xl flex items-center justify-center gap-2 !normal-case !tracking-normal !text-sm font-bold disabled:opacity-60 ${
                                            isResetSent ? '!bg-green-500 hover:!bg-green-400 !text-white shadow-green-500/30' : ''
                                        }`}
                                    >
                                        {isResetSent ? (
                                            <><CheckCircle size={17} /> <span>Link Sent!</span></>
                                        ) : isSubmitting ? (
                                            <span>Please wait...</span>
                                        ) : (
                                            <span>
                                                {currentView === 'forgotPassword' ? 'Send Reset Link' :
                                                    currentView === 'signUp' ? 'Create an account' :
                                                        currentView === 'setupAdmin' ? 'Create Local Admin' : 'Log In'}
                                            </span>
                                        )}
                                    </button>
                                </form>

                                {/* Login puts Quick Providers BELOW OR divider (matching reference layout) */}
                                {currentView === 'signIn' && (
                                    <>
                                        {renderDivider()}
                                        {renderQuickProviders()}
                                    </>
                                )}
                            </motion.div>
                        </AnimatePresence>
                    </div>

                    {/* Card Bottom Footer Strip */}
                    <div className="px-6 py-4 bg-charcoal-950/70 border-t border-white/5 text-center space-y-2">
                        {currentView === 'signIn' ? (
                            <p className="text-xs text-gray-400">
                                Don&apos;t have an account yet?{' '}
                                <button
                                    type="button"
                                    onClick={() => switchView('signUp')}
                                    className="text-gold-500 font-bold hover:underline"
                                >
                                    Sign up
                                </button>
                            </p>
                        ) : currentView === 'signUp' ? (
                            <p className="text-xs text-gray-400">
                                Already have an account?{' '}
                                <button
                                    type="button"
                                    onClick={() => switchView('signIn')}
                                    className="text-gold-500 font-bold hover:underline"
                                >
                                    Login
                                </button>
                            </p>
                        ) : (
                            <button
                                type="button"
                                onClick={() => switchView('signIn')}
                                className="inline-flex items-center gap-1.5 text-xs text-gold-500 font-bold hover:underline"
                            >
                                <ArrowLeft size={14} /> Back to Login
                            </button>
                        )}

                        {canSetupLocalAdmin && currentView === 'signIn' && (
                            <p className="text-[11px] text-gray-500">
                                First time in offline dev?{' '}
                                <button
                                    type="button"
                                    onClick={() => switchView('setupAdmin')}
                                    className="text-gold-500/80 hover:text-gold-500 underline"
                                >
                                    Initialize Local Admin
                                </button>
                            </p>
                        )}

                        <p className="text-[11px] text-gray-500">
                            <Link to="/home" className="hover:text-gold-500 transition-colors">
                                Continue as Guest
                            </Link>
                        </p>
                    </div>
                </div>
            </motion.div>
        </div>
    );
};

export default Login;
