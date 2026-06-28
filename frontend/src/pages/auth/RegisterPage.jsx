import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import AuthLayout from '../../layouts/AuthLayout';
import { AppButton, AppInput } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { getPasswordStrength } from '../../utils/passwordStrength';
import { EyeIcon, EyeOffIcon } from '../../components/icons/Icons';
import { cn } from '../../utils/cn';

export default function RegisterPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();

  const { register, handleSubmit, watch, formState: { errors } } = useForm({
    mode: 'onChange',
  });

  const password = watch('password', '');
  const strength = getPasswordStrength(password);

  const onSubmit = async (data) => {
    if (data.password !== data.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      await registerUser({
        fullName: data.fullName.trim(),
        username: data.username.trim(),
        email: data.email.trim(),
        mobile: data.mobile.trim(),
        password: data.password,
      });
      toast.success('Registration successful! Welcome.');
      navigate('/dashboard');
    } catch (err) {
      const apiErrors = err.response?.data?.errors;
      toast.error(
        apiErrors?.length ? apiErrors.join(', ') : err.response?.data?.message || 'Registration failed'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Create your account" subtitle="Join the citizen complaint portal">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="glass-card rounded-2xl p-6 sm:p-8"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-muted)] mb-3">
              Personal Information
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <AppInput
                label="Full Name"
                placeholder="John Doe"
                error={errors.fullName?.message}
                {...register('fullName', {
                  required: 'Full name is required',
                  minLength: { value: 2, message: 'Too short' },
                })}
              />
              <AppInput
                label="Username"
                placeholder="johndoe"
                error={errors.username?.message}
                {...register('username', {
                  required: 'Username is required',
                  minLength: { value: 3, message: 'Min 3 characters' },
                  pattern: {
                    value: /^[a-zA-Z0-9_]+$/,
                    message: 'Only letters, numbers, and underscores',
                  },
                })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <AppInput
              label="Email Address"
              type="email"
              placeholder="john@example.com"
              error={errors.email?.message}
              {...register('email', {
                required: 'Email is required',
                pattern: { value: /^\S+@\S+\.\S+$/, message: 'Invalid email' },
              })}
            />
            <AppInput
              label="Mobile Number"
              type="tel"
              placeholder="9876543210"
              error={errors.mobile?.message}
              {...register('mobile', {
                required: 'Mobile is required',
                pattern: { value: /^[6-9]\d{9}$/, message: 'Invalid 10-digit mobile' },
              })}
            />
          </div>

          <hr className="border-[var(--color-border)] my-2" />

          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-muted)] mb-3">
              Account Information
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <AppInput
                  label="Password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Create a strong password"
                  error={errors.password?.message}
                  rightElement={
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="text-[var(--color-text-muted)] focus:outline-none"
                    >
                      {showPassword ? <EyeOffIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
                    </button>
                  }
                  {...register('password', {
                    required: 'Password is required',
                    minLength: { value: 8, message: 'Min 8 characters' },
                  })}
                />
                {password && (
                  <div className="space-y-1">
                    <div className="flex gap-1">
                      {[1, 2, 3, 4].map((i) => (
                        <div
                          key={i}
                          className={cn(
                            'h-1.5 flex-1 rounded-full transition-all',
                            i <= strength.score ? strength.color : 'bg-[var(--color-border)]'
                          )}
                        />
                      ))}
                    </div>
                    <p className="text-[10px] text-[var(--color-text-muted)]">
                      Strength: <span className="font-semibold">{strength.label}</span>
                    </p>
                  </div>
                )}
              </div>

              <AppInput
                label="Confirm Password"
                type={showConfirmPassword ? 'text' : 'password'}
                placeholder="Re-enter password"
                error={errors.confirmPassword?.message}
                rightElement={
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="text-[var(--color-text-muted)] focus:outline-none"
                  >
                    {showConfirmPassword ? <EyeOffIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
                  </button>
                }
                {...register('confirmPassword', {
                  required: 'Please confirm password',
                  validate: (val) => {
                    if (password !== val) {
                      return 'Passwords do not match';
                    }
                  },
                })}
              />
            </div>
          </div>

          <div className="pt-4">
            <AppButton type="submit" className="w-full" size="lg" loading={loading}>
              Create Account
            </AppButton>
          </div>
        </form>

        <p className="mt-6 text-center text-sm text-[var(--color-text-secondary)]">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-primary-600 hover:text-primary-700">
            Sign in
          </Link>
        </p>
      </motion.div>
    </AuthLayout>
  );
}
