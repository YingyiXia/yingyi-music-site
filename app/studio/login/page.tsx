'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function Login() {
  const router = useRouter();
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="login studio"
      style={{ display: 'flex' }}
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setErr('');
        const r = await fetch('/api/studio/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password: new FormData(e.currentTarget).get('password') }) });
        if (r.ok) { router.replace('/studio'); router.refresh(); } else { setErr('Wrong password.'); setBusy(false); }
      }}
    >
      <h2 style={{ fontSize: 28, fontWeight: 500, margin: 0 }}>studio</h2>
      <div className="f"><label htmlFor="pw">password</label><input id="pw" name="password" type="password" autoFocus autoComplete="current-password" required /></div>
      {err && <p className="err" role="alert" style={{ margin: 0 }}>{err}</p>}
      <button className="btn" disabled={busy}>{busy ? 'checking…' : 'enter'}</button>
    </form>
  );
}
