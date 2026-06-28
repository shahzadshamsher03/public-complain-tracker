import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import AuthLayout from '../../layouts/AuthLayout';
import { AppButton, AppInput } from '../../components/ui';
import OtpInput from '../../components/auth/OtpInput';
import { useAuth } from '../../context/AuthContext';
import { EyeIcon, EyeOffIcon } from '../../components/icons/Icons';

const steps = ['email', 'otp', 'password'];

export default function ForgotPasswordPage() {
  const [step, setStep] = useState(0);
  const [otp, setOtp] = useState('');
  const [email, setEmail] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const { forgotPassword, resetPassword } = useAuth();
  const navigate = useNavigate();
  const { register, handleSubmit, formState: { errors } } = useForm();

  const onEmailSubmit = async (data) => {
    setLoading(true);
    try {
      await forgotPassword(data.email);
      setEmail(data.email);
      setStep(1);
      toast.success('OTP sent to your email');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  const onOtpNext = () => {
    if (otp.length !== 6) {
      toast.error('Please enter the complete OTP');
      return;
    }
    setStep(2);
  };

  const onPasswordSubmit = async (data) => {
    setLoading(true);
    try {
      await resetPassword(email, otp, data.newPassword);
      toast.success('Password reset successful!');
      navigate('/login');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Reset failed');
    } finally {
      setLoading(false);
    }
  };

  const stepTitles = ['Forgot Password', 'Enter OTP', 'New Password'];
  const stepSubtitles = [
    'Enter your registered email to receive a reset code',
    'Enter the 6-digit code sent to your email',
    'Create a new secure password for your account',
  ];

  return (
    <AuthLayout title={stepTitles[step]} subtitle={stepSubtitles[step]}>
      <div className="glass-card rounded-2xl p-8">
        <div className="mb-6 flex justify-center gap-2">
          {steps.map((_, i) => (
            <div key={i} className={`h-1.5 w-12 rounded-full transition-all ${i <= step ? 'gradient-primary' : 'bg-[var(--color-border)]'}`} />
          ))}
        </div>

        <AnimatePresence mode="wait">
          {step === 0 && (
            <motion.form key="email" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} onSubmit={handleSubmit(onEmailSubmit)} className="space-y-5">
              <AppInput label="Email Address" type="email" placeholder="you@example.com" error={errors.email?.message}
                {...register('email', { required: 'Email is required', pattern: { value: /^\S+@\S+\.\S+$/, message: 'Invalid email' } })} />
              <AppButton type="submit" className="w-full" size="lg" loading={loading}>Send Reset Code</AppButton>
            </motion.form>
          )}

          {step === 1 && (
            <motion.div key="otp" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6 text-center">
              <OtpInput value={otp} onChange={setOtp} />
              <AppButton onClick={onOtpNext} className="w-full" size="lg" disabled={otp.length !== 6}>Continue</AppButton>
              <button type="button" onClick={() => setStep(0)} className="text-sm text-[var(--color-text-muted)] hover:text-primary-600">Change email</button>
            </motion.div>
          )}

          {step === 2 && (
            <motion.form key="password" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} onSubmit={handleSubmit(onPasswordSubmit)} className="space-y-5">
              <AppInput label="New Password" type={showPassword ? 'text' : 'password'} placeholder="Enter new password"
                error={errors.newPassword?.message}
                rightElement={
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="text-[var(--color-text-muted)]">
                    {showPassword ? <EyeOffIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
                  </button>
                }
                {...register('newPassword', { required: 'Password is required', minLength: { value: 8, message: 'Min 8 characters' } })} />
              <AppButton type="submit" className="w-full" size="lg" loading={loading}>Reset Password</AppButton>
            </motion.form>
          )}
        </AnimatePresence>

        <p className="mt-6 text-center text-sm text-[var(--color-text-secondary)]">
          Remember your password?{' '}
          <Link to="/login" className="font-semibold text-primary-600">Sign in</Link>
        </p>
      </div>
    </AuthLayout>
  );
}
