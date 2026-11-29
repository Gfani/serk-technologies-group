'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('loading');
    setErrorMessage('');

    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Authentication failed.');
      }

      router.push('/admin');
      router.refresh();
    } catch (err: any) {
      setStatus('error');
      setErrorMessage(err.message || 'Invalid credentials.');
    }
  };

  return (
    <main className="admin-login">
      <div className="admin-login-content">
        <a href="/" className="admin-wordmark"><strong>SERK</strong> <span>ADMIN</span></a>
        <h1>Sign in to SERK Admin</h1>
        <form onSubmit={handleLogin}>
          {status === 'error' && <p className="studio-error" role="alert">{errorMessage}</p>}
          <label>
            Email
            <input name="email" type="email" autoComplete="username" spellCheck={false} required value={email} onChange={event => setEmail(event.target.value)} />
          </label>
          <label>
            Password
            <input name="password" type="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} />
          </label>
          <button type="submit" className="studio-button" disabled={status === 'loading'}>
            {status === 'loading' ? 'Signing in?' : 'Sign in'}
          </button>
          <a href="/" className="inline-flex min-h-11 items-center gap-2 text-sm text-[#CCC] hover:text-white">
            <ArrowLeft size={15} aria-hidden="true" /> Back to public site
          </a>
        </form>
      </div>
      <img className="admin-login-media" src="/images/cursor-motion/a185d.png" alt="" />
    </main>
  );
}
