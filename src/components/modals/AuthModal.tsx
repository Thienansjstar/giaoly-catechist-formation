import { useState, type FormEvent } from 'react';
import { Modal } from '../shared/Modal.tsx';
import { requestPasswordReset, signIn, signUp, updatePassword } from '../../api/auth.ts';

export type AuthMode = 'signin' | 'signup' | 'reset' | 'newPassword';

interface Props {
  mode: AuthMode;
  onModeChange: (mode: AuthMode) => void;
  onClose: () => void;
  onToast: (message: string) => void;
}

const TITLES: Record<AuthMode, string> = {
  signin: 'Admin Log In',
  signup: 'Create Admin Account',
  reset: 'Reset Password',
  newPassword: 'Set a New Password',
};

export function AuthModal({ mode, onModeChange, onClose, onToast }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const switchTo = (next: AuthMode) => {
    setError(null);
    onModeChange(next);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === 'reset') {
        if (!email) throw new Error('Enter your email.');
        await requestPasswordReset(email);
        onModeChange('signin');
        // Deliberately the same message either way: confirming whether an
        // address has an account would make this an oracle for which parish
        // emails hold admin roles.
        onToast('If that email has an admin account, a reset link is on its way.');
        return;
      }
      if (mode === 'newPassword') {
        if (!password) throw new Error('Enter a new password.');
        await updatePassword(password);
        onClose();
        onToast('Password updated — you are signed in.');
        return;
      }
      if (!email || !password) throw new Error('Enter both an email and a password.');
      const coordinator = mode === 'signup' ? await signUp(email, password) : await signIn(email, password);
      onClose();
      if (coordinator) {
        onToast(`${mode === 'signup' ? 'Account created — signed in' : 'Signed in'} as ${coordinator.email}`);
      } else {
        onToast('Account created. Check your email to confirm, then log in.');
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const busyLabel =
    mode === 'reset' ? 'Sending…' : mode === 'newPassword' ? 'Saving…' : mode === 'signup' ? 'Creating…' : 'Logging in…';
  const submitLabel =
    mode === 'reset'
      ? 'Send Reset Link'
      : mode === 'newPassword'
        ? 'Save Password'
        : mode === 'signup'
          ? 'Create Account'
          : 'Log In';

  return (
    <Modal open onClose={onClose} label={TITLES[mode]}>
      <form onSubmit={submit}>
        <div className="modal-eyebrow">Admin Access Only</div>
        <h3 className="modal-name serif">{TITLES[mode]}</h3>

        <p className="edit-note">
          {mode === 'reset' && "Enter your admin email and we'll send you a link to reset your password."}
          {mode === 'newPassword' && 'Choose a new password for your admin account.'}
          {mode === 'signup' &&
            'Sign-up only succeeds if this email matches a Coordinator or Admin on the roster.'}
          {mode === 'signin' && 'Log in with the email and password you used to create your admin account.'}
        </p>

        <div className="edit-password-box">
          <div
            className="edit-add-row"
            style={{ flexDirection: 'column', alignItems: 'stretch', gap: 10 }}
          >
            {mode !== 'newPassword' && (
              <input
                type="email"
                className="roster-search"
                placeholder="Email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            )}
            {mode !== 'reset' && (
              <input
                type="password"
                className="roster-search"
                placeholder={mode === 'newPassword' ? 'New password' : 'Password'}
                autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            )}
          </div>

          {error && <p className="edit-error">{error}</p>}

          <div className="edit-password-row" style={{ marginTop: 12 }}>
            <button type="submit" className="edit-btn edit-btn-primary" disabled={busy}>
              {busy ? busyLabel : submitLabel}
            </button>
            {mode !== 'newPassword' && (
              <button type="button" className="edit-btn" onClick={onClose}>
                Cancel
              </button>
            )}
          </div>

          {mode !== 'newPassword' && (
            <p className="edit-note" style={{ marginTop: 10 }}>
              {mode === 'signup' && (
                <>
                  Already have an account?{' '}
                  <button type="button" className="link-btn" onClick={() => switchTo('signin')}>
                    Log in
                  </button>
                </>
              )}
              {mode === 'reset' && (
                <>
                  Remembered your password?{' '}
                  <button type="button" className="link-btn" onClick={() => switchTo('signin')}>
                    Log in
                  </button>
                </>
              )}
              {mode === 'signin' && (
                <>
                  New admin?{' '}
                  <button type="button" className="link-btn" onClick={() => switchTo('signup')}>
                    Create an account
                  </button>
                  {' · '}
                  <button type="button" className="link-btn" onClick={() => switchTo('reset')}>
                    Forgot password?
                  </button>
                </>
              )}
            </p>
          )}
        </div>
      </form>
    </Modal>
  );
}
