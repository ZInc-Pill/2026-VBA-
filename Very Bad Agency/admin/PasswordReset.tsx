import React, { useEffect, useRef, useState } from 'react';
import { client, projectRef } from './client';
import { parseRecoveryLink } from './recoveryLink';

export function PasswordReset({ initialEmail, arrivalLink, onClose }: { initialEmail: string; arrivalLink: string; onClose: (message: string) => void }) {
  const [step, setStep] = useState<'email' | 'link' | 'password'>('email');
  const [email, setEmail] = useState(initialEmail), [link, setLink] = useState('');
  const [password, setPassword] = useState(''), [repeat, setRepeat] = useState('');
  const [message, setMessage] = useState(''), [busy, setBusy] = useState(false);
  const submit = (task: () => Promise<void>) => async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true); setMessage('');
    try { await task(); } catch (e) { setMessage(e instanceof Error ? e.message : 'Something went wrong. Try again.'); }
    finally { setBusy(false); }
  };
  const send = submit(async () => {
    const { error } = await client!.auth.resetPasswordForEmail(email);
    if (error) throw error;
    setStep('link');
  });
  const accept = async (value: string) => {
    if (/[#&]error_code=/.test(value)) throw new Error('This link has expired or was already used. Send a new reset email.');
    const recovery = parseRecoveryLink(value, projectRef);
    if (!recovery) throw new Error('That is not a reset link from this CMS. Copy the whole link from the email.');
    const { error } = 'tokenHash' in recovery
      ? await client!.auth.verifyOtp({ token_hash: recovery.tokenHash, type: 'recovery' })
      : await client!.auth.setSession({ access_token: recovery.accessToken, refresh_token: recovery.refreshToken });
    if (error) throw new Error('This link has expired or was already used. Send a new reset email.');
    setLink(''); setStep('password');
  };
  const verify = submit(() => accept(link));
  const arrived = useRef(false);
  useEffect(() => {
    if (!arrivalLink || arrived.current) return;
    arrived.current = true; setBusy(true);
    accept(arrivalLink).catch(e => setMessage((e as Error).message)).finally(() => setBusy(false));
  }, []);
  const save = submit(async () => {
    if (password !== repeat) throw new Error('The two passwords do not match.');
    const { error } = await client!.auth.updateUser({ password });
    if (error) throw error;
    setPassword(''); setRepeat(''); onClose('New password saved. You are signed in.');
  });
  const cancel = async () => {
    // Never leave a recovery session open without a new password.
    if (step === 'password') await client!.auth.signOut({ scope: 'local' });
    onClose('');
  };
  return <form className="cms-login" onSubmit={step === 'email' ? send : step === 'link' ? verify : save}>
    <h1>Reset your password</h1>
    {message && <p role="alert" className="cms-message">{message}</p>}
    {step === 'email' && <>
      <p>We will email a reset link to your administrator address.</p>
      <label>Email<input autoFocus autoComplete="username" type="email" required value={email} onChange={e => setEmail(e.target.value)}/></label>
      <button disabled={busy} type="submit">Send reset email</button>
    </>}
    {step === 'link' && <>
      <p>If this address has an account, an email is on its way. Open the newest one on this computer and click its reset link once. If that does not bring you to a new password screen, send a new email, copy the link’s address without clicking it, and paste it here.</p>
      <label>Reset link<input autoFocus autoComplete="off" required value={link} onChange={e => setLink(e.target.value)}/></label>
      <button disabled={busy} type="submit">Continue</button> <button disabled={busy} type="button" onClick={() => { setMessage(''); setStep('email'); }}>Send again</button>
    </>}
    {step === 'password' && <>
      <label>New password<input autoFocus autoComplete="new-password" type="password" minLength={12} required value={password} onChange={e => setPassword(e.target.value)}/></label>
      <label>Repeat new password<input autoComplete="new-password" type="password" minLength={12} required value={repeat} onChange={e => setRepeat(e.target.value)}/></label>
      <p className="cms-muted">At least 12 characters.</p>
      <button disabled={busy} type="submit">Save new password</button>
    </>}
    {' '}<button disabled={busy} type="button" onClick={() => void cancel()}>Cancel</button>
  </form>;
}
