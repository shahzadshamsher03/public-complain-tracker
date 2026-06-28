import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import AuthLayout from '../../layouts/AuthLayout';
import { AppButton, AppInput } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { EyeIcon, EyeOffIcon } from '../../components/icons/Icons';
import { fadeInUp } from '../../utils/animations';

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const { register, handleSubmit, formState: { errors } } = useForm();

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      const result = await login(data.identifier, data.password);
      toast.success('Welcome back!');
      navigate(result.user.role === 'admin' ? '/admin/dashboard' : '/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to access your complaint dashboard">
      <motion.div {...fadeInUp} className="glass-card rounded-2xl p-8">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <AppInput
            label="Username, Email or Mobile"
            placeholder="Enter your credentials"
            error={errors.identifier?.message}
            {...register('identifier', { required: 'This field is required' })}
          />

          <AppInput
            label="Password"
            type={showPassword ? 'text' : 'password'}
            placeholder="Enter your password"
            error={errors.password?.message}
            rightElement={
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="text-[var(--color-text-muted)] hover:text-[var(--color-text)]">
                {showPassword ? <EyeOffIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
              </button>
            }
            {...register('password', { required: 'Password is required' })}
          />

          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-sm text-[var(--color-text-secondary)]">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                className="h-4 w-4 rounded border-[var(--color-border)] text-primary-600 focus:ring-primary-500"
              />
              Remember me
            </label>
            <Link to="/forgot-password" className="text-sm font-semibold text-primary-600 hover:text-primary-700">
              Forgot password?
            </Link>
          </div>

          <AppButton type="submit" className="w-full" size="lg" loading={loading}>
            Sign in to Portal
          </AppButton>
        </form>

        <p className="mt-6 text-center text-sm text-[var(--color-text-secondary)]">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="font-semibold text-primary-600 hover:text-primary-700">
            Create account
          </Link>
        </p>
      </motion.div>
    </AuthLayout>
  );
}
