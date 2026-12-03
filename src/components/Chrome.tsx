import type { Coordinator } from '../domain/types.ts';

export function CoordinatorBar({
  coordinator,
  onLogin,
  onLogout,
}: {
  coordinator: Coordinator | null;
  onLogin: () => void;
  onLogout: () => void;
}) {
  return (
    <div className="coord-bar">
      {coordinator ? (
        <div className="coord-status" style={{ display: 'flex' }}>
          <span className="coord-status-text" title={coordinator.email}>
            {coordinator.email}
          </span>
          <button type="button" className="coord-logout-btn" onClick={onLogout}>
            Log Out
          </button>
        </div>
      ) : (
        <button type="button" className="coord-login-btn" onClick={onLogin}>
          Admin Login
        </button>
      )}
    </div>
  );
}

/** Fades after a few seconds; for things the user does not need to act on. */
export function Toast({ message }: { message: string | null }) {
  return (
    <div className={'toast' + (message ? ' show' : '')} role="status" aria-live="polite">
      {message}
    </div>
  );
}

/** Persistent, for failures the user cannot act past. */
export function FatalError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className="fatal-error" role="alert" style={{ display: 'block' }}>
      {message}
    </div>
  );
}

export function Footer() {
  return (
    <footer>
      <div className="wrap">
        <p>THE CATECHIST&apos;S PATH — GIÁO LÝ CATECHIST FORMATION FRAMEWORK &amp; 2026 ROSTER</p>
      </div>
    </footer>
  );
}
