import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '@/contexts/AuthContext';
import { SeoHead } from '@/components/common/SeoHead';

const schema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});

type FormValues = z.infer<typeof schema>;

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string })?.from || '/';
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = async (values: FormValues) => {
    setServerError('');
    try {
      const user = await login(values.email, values.password);
      if (['admin', 'editor', 'author'].includes(user.role) && from === '/') {
        navigate('/admin');
      } else {
        navigate(from, { replace: true });
      }
    } catch (err: any) {
      setServerError(err.message || 'Sign in failed');
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <SeoHead title="Sign In — RASHTRAREPORT" canonicalPath="/login" />
      <div className="border border-[var(--rr-border-strong)] bg-[var(--rr-surface)] p-6 sm:p-8">
        <span className="font-brand text-xs uppercase tracking-[0.18em] text-crimson font-semibold">
          RASHTRAREPORT Account
        </span>
        <h1 className="font-serif text-3xl font-bold mt-1 mb-6">Sign In</h1>

        {serverError && (
          <div role="alert" className="mb-4 p-3 border border-crimson bg-crimson/10 text-xs text-crimson">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-xs font-brand uppercase tracking-wider mb-1">
              Email Address
            </label>
            <input
              type="email"
              {...register('email')}
              className="w-full px-3 py-2.5 bg-[var(--rr-bg)] border border-[var(--rr-border)] text-sm outline-none focus:border-crimson"
            />
            {errors.email && <p className="text-xs text-crimson mt-1">{errors.email.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-brand uppercase tracking-wider mb-1">
              Password
            </label>
            <input
              type="password"
              {...register('password')}
              className="w-full px-3 py-2.5 bg-[var(--rr-bg)] border border-[var(--rr-border)] text-sm outline-none focus:border-crimson"
            />
            {errors.password && (
              <p className="text-xs text-crimson mt-1">{errors.password.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 bg-crimson text-white text-xs font-brand font-semibold uppercase tracking-wider hover:bg-crimson-dark disabled:opacity-60"
          >
            {isSubmitting ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <p className="mt-6 text-xs text-[var(--rr-text-muted)] text-center">
          New to RASHTRAREPORT?{' '}
          <Link to="/register" className="text-crimson font-semibold hover:underline">
            Create a reader account
          </Link>
        </p>
      </div>
    </div>
  );
}
