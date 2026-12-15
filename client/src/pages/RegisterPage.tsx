import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '@/contexts/AuthContext';
import { SeoHead } from '@/components/common/SeoHead';

const schema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Enter a valid email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

type FormValues = z.infer<typeof schema>;

export function RegisterPage() {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = async (values: FormValues) => {
    setServerError('');
    try {
      await registerUser(values.name, values.email, values.password);
      navigate('/profile');
    } catch (err: any) {
      setServerError(err.message || 'Registration failed');
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <SeoHead title="Create Account — RASHTRAREPORT" canonicalPath="/register" />
      <div className="border border-[var(--rr-border-strong)] bg-[var(--rr-surface)] p-6 sm:p-8">
        <span className="font-brand text-xs uppercase tracking-[0.18em] text-crimson font-semibold">
          Join RASHTRAREPORT
        </span>
        <h1 className="font-serif text-3xl font-bold mt-1 mb-6">Create Account</h1>

        {serverError && (
          <div role="alert" className="mb-4 p-3 border border-crimson bg-crimson/10 text-xs text-crimson">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-xs font-brand uppercase tracking-wider mb-1">
              Full Name
            </label>
            <input
              type="text"
              {...register('name')}
              className="w-full px-3 py-2.5 bg-[var(--rr-bg)] border border-[var(--rr-border)] text-sm outline-none focus:border-crimson"
            />
            {errors.name && <p className="text-xs text-crimson mt-1">{errors.name.message}</p>}
          </div>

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
              Password (min 8 chars)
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
            {isSubmitting ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-6 text-xs text-[var(--rr-text-muted)] text-center">
          Already registered?{' '}
          <Link to="/login" className="text-crimson font-semibold hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
