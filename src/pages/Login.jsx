import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { User, Lock, ArrowRight, Mail, CheckCircle, Phone, Shield } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';

const GoogleIcon = () => (
    <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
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

const Login = () => {
    const [currentView, setCurrentView] = useState('signIn');
    const [formData, setFormData] = useState({ name: '', email: '', password: '', phone: '' });
    const [isResetSent, setIsResetSent] = useState(false);
    const [statusMessage, setStatusMessage] = useState('');
    const [authError, setAuthError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isGoogleLoading, setIsGoogleLoading] = useState(false);
    const navigate = useNavigate();
    const { login, loginWithGoogle, register, setupLocalAdmin, resetPassword, canSetupLocalAdmin } = useAuth();

    const switchView = (view) => {
        setCurrentView(view);
        setAuthError('');
        setStatusMessage('');
        setIsResetSent(false);
    };

    const handleGoogleSignIn = async () => {
        setAuthError('');
        setStatusMessage('');
        setIsGoogleLoading(true);
        try {
            const result = await loginWithGoogle();
            if (!result.success) {
                setAuthError(result.error);
            }
        } finally {
            setIsGoogleLoading(false);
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
                    setCurrentView('signIn');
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

    return (
        <div className="min-h-screen bg-charcoal-950 flex items-center justify-center px-4 py-12 md:px-6 md:py-20 relative overflow-hidden">
            {/* Background Decorations */}
            <div className="hidden md:block absolute top-0 right-0 w-[500px] h-[500px] bg-gold-500/5 blur-[120px] rounded-full translate-x-1/2 -translate-y-1/2" />
            <div className="hidden md:block absolute bottom-0 left-0 w-[500px] h-[500px] bg-gold-500/5 blur-[120px] rounded-full -translate-x-1/2 translate-y-1/2" />

            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="w-full max-w-md relative z-10"
            >
                <div className="text-center mb-10">
                    <div className="w-16 h-16 bg-gold-500 rounded-2xl flex items-center justify-center mx-auto mb-6 rotate-3 shadow-lg shadow-gold-500/20">
                        {currentView === 'setupAdmin' ? (
                            <Shield className="text-charcoal-950" size={32} />
                        ) : (
                            <User className="text-charcoal-950" size={32} />
                        )}
                    </div>
                    <h2 className="font-serif text-3xl md:text-4xl text-white mb-2">
                        {currentView === 'forgotPassword' ? 'Reset Password' :
                            currentView === 'signUp' ? 'Create Account' :
                                currentView === 'setupAdmin' ? 'Initialize Local Admin' : 'Welcome Back'}
                    </h2>
                    <p className="text-gray-500 text-sm tracking-widest uppercase">
                        {currentView === 'forgotPassword' ? 'Recover your access' :
                            currentView === 'signUp' ? 'Join our community' :
                                currentView === 'setupAdmin' ? 'One-time local dev setup' : 'Sign in to your account'}
                    </p>
                </div>

                <div className="glass-card p-8 md:p-10">
                    {(currentView === 'signIn' || currentView === 'signUp') && (
                        <div className="mb-6 space-y-5">
                            <button
                                type="button"
                                onClick={handleGoogleSignIn}
                                disabled={isGoogleLoading || isSubmitting}
                                className="w-full bg-white text-charcoal-950 hover:bg-gray-100 font-bold text-xs uppercase tracking-widest py-3.5 px-4 rounded-xl flex items-center justify-center gap-3 transition-all shadow-lg disabled:opacity-60"
                            >
                                <GoogleIcon />
                                <span>{isGoogleLoading ? 'Connecting to Google...' : 'Continue with Google'}</span>
                            </button>

                            <div className="flex items-center gap-3">
                                <div className="flex-1 h-px bg-white/10" />
                                <span className="text-[10px] uppercase tracking-[0.2em] text-gray-500 font-bold">or use email</span>
                                <div className="flex-1 h-px bg-white/10" />
                            </div>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-6" autoComplete="on">
                        <AnimatePresence>
                            {(currentView === 'signUp' || currentView === 'setupAdmin') && (
                                <motion.div
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    exit={{ opacity: 0, height: 0 }}
                                    className="space-y-6 mb-6"
                                >
                                    <div className="space-y-2">
                                        <label className="text-[10px] uppercase tracking-[0.2em] text-gold-500/50 font-bold ml-1">Full Name</label>
                                        <div className="relative group">
                                            <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gold-500 group-focus-within:scale-110 transition-transform" size={18} />
                                            <input
                                                type="text"
                                                required={currentView === 'signUp' || currentView === 'setupAdmin'}
                                                value={formData.name}
                                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                                className="w-full bg-charcoal-950 border border-white/5 rounded-xl py-4 pl-12 pr-4 text-white text-sm focus:border-gold-500/50 outline-none transition-all"
                                                placeholder="Ram Patil"
                                            />
                                        </div>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        <div className="space-y-2">
                            <label className="text-[10px] uppercase tracking-[0.2em] text-gold-500/50 font-bold ml-1">Email Address</label>
                            <div className="relative group">
                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gold-500 group-focus-within:scale-110 transition-transform" size={18} />
                                <input
                                    type="email"
                                    required
                                    value={formData.email}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                    className="w-full bg-charcoal-950 border border-white/5 rounded-xl py-4 pl-12 pr-4 text-white text-sm focus:border-gold-500/50 outline-none transition-all"
                                    placeholder="name@example.com"
                                />
                            </div>
                        </div>

                        <AnimatePresence>
                            {currentView !== 'forgotPassword' && (
                                <motion.div
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    exit={{ opacity: 0, height: 0 }}
                                    className="space-y-2"
                                >
                                    <div className="flex justify-between items-center px-1">
                                        <label className="text-[10px] uppercase tracking-[0.2em] text-gold-500/50 font-bold">Password</label>
                                        {currentView === 'signIn' && (
                                            <button type="button" onClick={() => switchView('forgotPassword')} className="text-[10px] uppercase tracking-widest text-gray-500 hover:text-gold-500 transition-colors font-bold">Forgot?</button>
                                        )}
                                    </div>
                                    <div className="relative group">
                                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gold-500 group-focus-within:scale-110 transition-transform" size={18} />
                                        <input
                                            type="password"
                                            required={currentView !== 'forgotPassword'}
                                            value={formData.password}
                                            onChange={(e) => {
                                                setFormData({ ...formData, password: e.target.value });
                                                setAuthError('');
                                            }}
                                            className="w-full bg-charcoal-950 border border-white/5 rounded-xl py-4 pl-12 pr-4 text-white text-sm focus:border-gold-500/50 outline-none transition-all"
                                            placeholder="••••••••"
                                        />
                                    </div>
                                    {(currentView === 'signUp' || currentView === 'setupAdmin') && (
                                        <p className="text-[10px] text-gray-500 ml-1">
                                            Min 8 characters with uppercase, lowercase, and a number.
                                        </p>
                                    )}
                                </motion.div>
                            )}
                        </AnimatePresence>

                        <AnimatePresence>
                            {(currentView === 'signUp' || currentView === 'setupAdmin') && (
                                <motion.div
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    exit={{ opacity: 0, height: 0 }}
                                    className="space-y-6 !mt-6"
                                >
                                    <div className="space-y-2">
                                        <label className="text-[10px] uppercase tracking-[0.2em] text-gold-500/50 font-bold ml-1">Phone Number</label>
                                        <div className="relative group">
                                            <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-gold-500 group-focus-within:scale-110 transition-transform" size={18} />
                                            <input
                                                type="tel"
                                                value={formData.phone}
                                                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                                className="w-full bg-charcoal-950 border border-white/5 rounded-xl py-4 pl-12 pr-4 text-white text-sm focus:border-gold-500/50 outline-none transition-all"
                                                placeholder="98********"
                                            />
                                        </div>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {authError && (
                            <div className="mt-2 text-center">
                                <p className="text-red-500 text-xs">{authError}</p>
                            </div>
                        )}

                        {statusMessage && (
                            <div className="mt-2 text-center">
                                <p className="text-green-400 text-xs">{statusMessage}</p>
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={isResetSent || isSubmitting || isGoogleLoading}
                            className={`w-full btn-gold !py-4 rounded-xl flex items-center justify-center gap-3 mt-4 disabled:opacity-60 ${isResetSent ? '!bg-green-500 hover:!bg-green-400 !text-white !border-green-500 shadow-green-500/30' : ''}`}
                        >
                            {isResetSent ? (
                                <><CheckCircle size={18} /> <span>Link Sent!</span></>
                            ) : isSubmitting ? (
                                <span>Please wait...</span>
                            ) : (
                                <>
                                    <span>
                                        {currentView === 'forgotPassword' ? 'Send Reset Link' :
                                            currentView === 'signUp' ? 'Create Account' :
                                                currentView === 'setupAdmin' ? 'Create Local Admin' : 'Sign In'}
                                    </span>
                                    <ArrowRight size={18} />
                                </>
                            )}
                        </button>
                    </form>

                    <div className="mt-8 pt-8 border-t border-white/5 text-center space-y-3">
                        <p className="text-gray-500 text-xs">
                            {currentView === 'signIn' ? (
                                <>
                                    Don't have an account?{' '}
                                    <button type="button" onClick={() => switchView('signUp')} className="text-gold-500 font-bold hover:underline">Register Now</button>
                                </>
                            ) : (
                                <>
                                    Already have an account?{' '}
                                    <button type="button" onClick={() => switchView('signIn')} className="text-gold-500 font-bold hover:underline">Sign In</button>
                                </>
                            )}
                        </p>
                        <p className="text-gray-500 text-xs">
                            Just want to book an appointment?{' '}
                            <Link to="/home" className="text-gold-500 font-bold hover:underline">Continue as Guest</Link>
                        </p>
                        {canSetupLocalAdmin && currentView === 'signIn' && (
                            <p className="text-gray-600 text-[11px]">
                                First time in offline dev?{' '}
                                <button type="button" onClick={() => switchView('setupAdmin')} className="text-gold-500/80 hover:text-gold-500 underline">
                                    Initialize Local Admin
                                </button>
                            </p>
                        )}
                    </div>
                </div>
            </motion.div>
        </div>
    );
};

export default Login;
