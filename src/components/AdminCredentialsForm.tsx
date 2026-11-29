'use client';

import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';

export default function AdminCredentialsForm() {
  const [email, setEmail] = useState('');
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetch('/api/admin/auth', { cache: 'no-store' })
      .then(async response => {
        if (!response.ok) throw new Error();
        const { user } = await response.json();
        setEmail(user.email);
        setReady(true);
      })
      .catch(() => setError('Could not load your account. Reload the page to try again.'));
  }, []);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const newPassword = fields.get('newPassword');
    setMessage('');
    if (newPassword !== fields.get('confirmPassword')) {
      setError('The new passwords do not match.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const response = await fetch('/api/admin/auth', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: fields.get('email'), currentPassword: fields.get('currentPassword'), newPassword }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Credentials could not be saved.');
      form.reset();
      setEmail(data.email);
      setMessage('Sign-in credentials updated.');
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Credentials could not be saved.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-4 border border-[#D8D8D8] bg-white p-5 sm:p-6">
      <div>
        <h2 className="text-lg font-semibold">Sign-in credentials</h2>
        <p className="mt-1 text-sm text-[#595959]">Your email is your admin username. Leave the new password fields empty to change only your email.</p>
      </div>
      <fieldset disabled={!ready || saving} className="grid min-w-0 gap-4 sm:grid-cols-2">
        <label className="studio-field">
          Sign-in email
          <input className="admin-field-input" name="email" type="email" autoComplete="username" required value={email} onChange={event => setEmail(event.target.value)} />
        </label>
        <label className="studio-field">
          Current password
          <input className="admin-field-input" name="currentPassword" type="password" autoComplete="current-password" required />
        </label>
        <div className="studio-field">
          <label htmlFor="admin-new-password">New password</label>
          <input className="admin-field-input" id="admin-new-password" name="newPassword" type="password" autoComplete="new-password" minLength={12} aria-describedby="admin-password-length" />
          <span id="admin-password-length" className="text-xs font-normal text-[#595959]">At least 12 characters.</span>
        </div>
        <label className="studio-field">
          Confirm new password
          <input className="admin-field-input" name="confirmPassword" type="password" autoComplete="new-password" />
        </label>
      </fieldset>
      {error && <p role="alert" className="studio-error">{error}</p>}
      <p role="status" className="text-sm">{message}</p>
      <button type="submit" className="studio-button studio-button-primary" disabled={!ready || saving}>
        {saving ? 'Saving…' : 'Save credentials'}
      </button>
    </form>
  );
}
