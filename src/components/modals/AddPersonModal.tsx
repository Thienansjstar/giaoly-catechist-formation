import { useState } from 'react';
import { Modal } from '../shared/Modal.tsx';
import { MultiSelectPicker } from '../shared/MultiSelectPicker.tsx';
import { ALL_ROLE_OPTIONS } from '../../domain/roles.ts';
import { withoutStandards } from '../../domain/standards.ts';
import { useCreatePerson } from '../../hooks/queries.ts';
import type { Person, TrainingEvent } from '../../domain/types.ts';

interface Props {
  people: readonly Person[];
  events: readonly TrainingEvent[];
  onClose: () => void;
  onToast: (message: string) => void;
}

export function AddPersonModal({ people, events, onClose, onToast }: Props) {
  const [first, setFirst] = useState('');
  const [middle, setMiddle] = useState('');
  const [last, setLast] = useState('');
  const [years, setYears] = useState('');
  const [safeEnv, setSafeEnv] = useState(false);
  const [classes, setClasses] = useState<string[]>([]);
  const [training, setTraining] = useState<string[]>([]);
  const [roles, setRoles] = useState<string[]>(['Catechist']);
  const [error, setError] = useState<string | null>(null);

  const create = useCreatePerson();

  const knownClasses = [...new Set(people.flatMap((p) => p.classes))].sort();
  const knownTrainings = withoutStandards([
    ...new Set([...people.flatMap((p) => p.training), ...events.map((e) => e.title)]),
  ]).sort();

  const submit = () => {
    if (!first.trim() || !last.trim()) {
      setError('Enter both a first and a last name.');
      return;
    }
    setError(null);
    create.mutate(
      {
        firstName: first.trim(),
        middleName: middle.trim() || null,
        lastName: last.trim(),
        yearsExperience: years.trim() || null,
        safeEnvironment: safeEnv,
        classes,
        training,
        roles,
      },
      {
        onSuccess: () => {
          onToast(`Added ${[first.trim(), middle.trim(), last.trim()].filter(Boolean).join(' ')} to the roster.`);
          onClose();
        },
        onError: (e: unknown) => setError(`Could not add this person: ${(e as Error).message}`),
      },
    );
  };

  return (
    <Modal open onClose={onClose} wide top label="Add a catechist">
      <div className="modal-eyebrow">Roster</div>
      <h3 className="modal-name serif">Add a Catechist</h3>
      <p className="edit-note">First and last name are required; everything else is optional.</p>

      <div className="add-form-grid">
        <div className="add-field-row">
          <div className="add-field">
            <span className="mf-label">First Name *</span>
            <input className="roster-search" autoComplete="off" value={first}
                   onChange={(e) => setFirst(e.target.value)} />
          </div>
          <div className="add-field">
            <span className="mf-label">Middle Name</span>
            <input className="roster-search" autoComplete="off" value={middle}
                   onChange={(e) => setMiddle(e.target.value)} />
          </div>
          <div className="add-field">
            <span className="mf-label">Last Name *</span>
            <input className="roster-search" autoComplete="off" value={last}
                   onChange={(e) => setLast(e.target.value)} />
          </div>
        </div>

        <div className="add-field">
          <span className="mf-label">Years of Experience</span>
          <input className="roster-search" placeholder="e.g. 3" autoComplete="off" value={years}
                 onChange={(e) => setYears(e.target.value)} />
        </div>

        <div className="add-field">
          <span className="mf-label">Class</span>
          <div className="edit-training-box">
            <MultiSelectPicker
              value={classes} options={knownClasses} onChange={setClasses}
              emptyText="No classes assigned yet." placeholder="Choose a class…"
              newPlaceholder="New class name…" />
          </div>
        </div>

        <div className="add-field">
          <span className="mf-label">Safe Environment</span>
          <div className="se-toggle-row">
            <label className="se-radio">
              <input type="radio" name="addSeRadio" checked={safeEnv}
                     onChange={() => setSafeEnv(true)} /> Completed
            </label>
            <label className="se-radio">
              <input type="radio" name="addSeRadio" checked={!safeEnv}
                     onChange={() => setSafeEnv(false)} /> Not Completed
            </label>
          </div>
        </div>

        <div className="add-field">
          <span className="mf-label">Giao Ly Role</span>
          <div className="role-checkbox-list">
            {ALL_ROLE_OPTIONS.map((r) => (
              <label className="role-checkbox" key={r}>
                <input type="checkbox" value={r} checked={roles.includes(r)}
                       onChange={(e) =>
                         setRoles((prev) => (e.target.checked ? [...prev, r] : prev.filter((x) => x !== r)))
                       } /> {r}
              </label>
            ))}
          </div>
        </div>

        <div className="add-field">
          <span className="mf-label">Catechetical Training</span>
          <div className="edit-training-box">
            <MultiSelectPicker
              value={training} options={knownTrainings} onChange={setTraining}
              emptyText="No training items yet." placeholder="Choose a training…"
              newPlaceholder="New training title…" />
          </div>
          <p className="edit-note" style={{ margin: '4px 0 0', fontSize: 12 }}>
            Training normally comes from Events attendance — only fill this in for training already
            completed.
          </p>
        </div>
      </div>

      {error && <p className="edit-error">{error}</p>}

      <div className="edit-save-row">
        <button type="button" className="edit-btn edit-btn-primary" disabled={create.isPending}
                onClick={submit}>
          {create.isPending ? 'Adding…' : 'Add Catechist'}
        </button>
        <button type="button" className="edit-btn" onClick={onClose}>Cancel</button>
      </div>
    </Modal>
  );
}
