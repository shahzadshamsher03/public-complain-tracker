import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { AppButton } from '../../components/ui';
import OtpInput from '../../components/auth/OtpInput';
import { useAuth } from '../../context/AuthContext';
import { CheckCircleIcon, ShieldIcon } from '../../components/icons/Icons';

export default function OtpPage() {
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [timer, setTimer] = useState(60);
  const { verifyOtp, resendOtp, pendingEmail } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const email = location.state?.email || pendingEmail;

  useEffect(() => {
    if (!email) navigate('/register');
  }, [email, navigate]);

  useEffect(() => {
    if (timer <= 0) return;
    const interval = setInterval(() => setTimer((t) => t - 1), 1000);
    return () => clearInterval(interval);
  }, [timer]);

  const handleVerify = async () => {
    if (otp.length !== 6) {
      toast.error('Please enter the complete OTP');
      return;
    }
    setLoading(true);
    try {
      const result = await verifyOtp(email, otp);
      setSuccess(true);
      toast.success('Email verified successfully!');
      setTimeout(() => {
        navigate(result.user.role === 'admin' ? '/admin/dashboard' : '/dashboard');
      }, 2000);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    try {
      await resendOtp(email);
      setTimer(60);
      toast.success('OTP resent to your email');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to resend OTP');
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 gradient-mesh relative overflow-hidden">
      {/* Decorative blurred background circles */}
      <div className="absolute inset-0 opacity-20 pointer-events-none">
        <div className="absolute -left-20 -top-20 h-96 w-96 rounded-full bg-primary-500/30 blur-3xl" />
        <div className="absolute -bottom-20 -right-20 h-96 w-96 rounded-full bg-indigo-500/30 blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-md glass-card rounded-2xl p-8 text-center relative z-10 shadow-[var(--shadow-elevated)]"
      >
        <div className="flex justify-center mb-6">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl gradient-primary text-white shadow-lg shadow-primary-500/20">
            <ShieldIcon className="h-6 w-6" />
          </div>
        </div>

        <h2 className="text-2xl font-bold text-[var(--color-text)] mb-1">Verify your email</h2>
        <p className="text-sm text-[var(--color-text-muted)] mb-8">
          We sent a 6-digit code to <span className="font-semibold text-[var(--color-text)]">{email}</span>
        </p>

        <AnimatePresence mode="wait">
          {success ? (
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="py-8"
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 200, delay: 0.1 }}
              >
                <CheckCircleIcon className="mx-auto h-20 w-20 text-emerald-500" />
              </motion.div>
              <h3 className="mt-6 text-xl font-bold text-[var(--color-text)]">Verification Successful!</h3>
              <p className="mt-2 text-sm text-[var(--color-text-muted)]">Redirecting to your dashboard...</p>
            </motion.div>
          ) : (
            <motion.div
              key="form"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-6"
            >
              <div>
                <OtpInput value={otp} onChange={setOtp} disabled={loading} />
              </div>

              <AppButton
                onClick={handleVerify}
                className="w-full"
                size="lg"
                loading={loading}
                disabled={otp.length !== 6}
              >
                Verify Email
              </AppButton>

              <div className="flex flex-col items-center gap-4 pt-2">
                <p className="text-sm text-[var(--color-text-muted)]">
                  {timer > 0 ? (
                    <>Resend OTP in <span className="font-semibold text-primary-600">{timer}s</span></>
                  ) : (
                    <button
                      type="button"
                      onClick={handleResend}
                      className="font-semibold text-primary-600 hover:text-primary-700 transition-colors"
                    >
                      Resend OTP
                    </button>
                  )}
                </p>

                <Link
                  to="/login"
                  className="text-sm font-medium text-[var(--color-text-muted)] hover:text-primary-600 transition-colors"
                >
                  Back to login
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
