import { withoutStandards } from '../../domain/standards.ts';

export function SafeEnvBadge({ completed }: { completed: boolean }) {
  return (
    <span className={'se-badge ' + (completed ? 'se-yes' : 'se-no')}>
      {completed ? 'Completed' : 'Not Completed'}
    </span>
  );
}

interface StandardsProps {
  signed: boolean;
  personName: string;
  /** Program Coordinators and Tech Admins get the mark as a toggle. */
  canManage: boolean;
  busy?: boolean;
  onToggle?: () => void;
}

/**
 * Standards of Conduct reads as a yes/no rather than a session attended, so
 * it gets its own roster column. A plain mark for everyone; the same mark as
 * a switch for whoever may change it.
 */
export function StandardsCell({ signed, personName, canManage, busy, onToggle }: StandardsProps) {
  const label = signed ? 'Signed' : 'Not signed';
  const mark = signed ? '✓' : '—';
  const tone = signed ? 'sc-yes' : 'sc-no';

  if (!canManage) {
    return (
      <span className={`sc-mark ${tone}`} title={label} aria-label={label}>
        {mark}
      </span>
    );
  }
  return (
    <button
      type="button"
      className={`sc-mark sc-toggle ${tone}`}
      role="switch"
      aria-checked={signed}
      disabled={busy ?? false}
      title={`${label} — click to ${signed ? 'clear' : 'mark signed'}`}
      aria-label={`Standards of Conduct for ${personName}: ${label}`}
      onClick={onToggle}
    >
      {mark}
    </button>
  );
}

/** Collapsed count of a person's training, Standards of Conduct excluded. */
export function TrainingList({ training }: { training: readonly string[] }) {
  const list = withoutStandards(training);
  if (!list.length) return <span className="mf-empty">No training recorded yet</span>;
  return (
    <details className="training-details">
      <summary>
        {list.length} Training{list.length === 1 ? '' : 's'}
      </summary>
      <ul className="role-list">
        {list.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </details>
  );
}

export function RoleList({ roles }: { roles: readonly string[] }) {
  if (!roles.length) return <>—</>;
  if (roles.length === 1) return <>{roles[0]}</>;
  return (
    <ul className="role-list">
      {roles.map((r) => (
        <li key={r}>{r}</li>
      ))}
    </ul>
  );
}
