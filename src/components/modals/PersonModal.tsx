import { useState } from 'react';
import { Modal } from '../shared/Modal.tsx';
import { MultiSelectPicker } from '../shared/MultiSelectPicker.tsx';
import { RoleList, SafeEnvBadge, StandardsCell, TrainingList } from '../shared/Cells.tsx';
import {
  ALL_ROLE_OPTIONS,
  canEdit,
  PRIVILEGED_ROLE_OPTIONS,
} from '../../domain/roles.ts';
import { hasStandards, withoutStandards, withStandards } from '../../domain/standards.ts';
import { useSavePerson } from '../../hooks/queries.ts';
import type { Coordinator, Person, TrainingEvent } from '../../domain/types.ts';

interface Props {
  /**
   * Required, and the parent keys this component by `person.id`. Remounting
   * is what resets edit state between records — doing it with an effect that
   * calls setState triggers a cascading render, and React's lint rule is
   * right to object.
   */
  person: Person;
  coordinator: Coordinator | null;
  people: readonly Person[];
  events: readonly TrainingEvent[];
  onClose: () => void;
  onRequestSignIn: () => void;
  onToast: (message: string) => void;
}

export function PersonModal({
  person,
  coordinator,
  people,
  events,
  onClose,
  onRequestSignIn,
  onToast,
}: Props) {
  const [editing, setEditing] = useState(false);
  const [classes, setClasses] = useState<string[]>([]);
  const [training, setTraining] = useState<string[]>([]);
  const [roles, setRoles] = useState<string[]>([]);
  const [safeEnv, setSafeEnv] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = useSavePerson();
  const unrestricted = Boolean(coordinator?.unrestricted);

  const beginEdit = () => {
    setClasses([...person.classes]);
    setTraining(withoutStandards(person.training));
    setRoles([...person.roles]);
    setSafeEnv(person.safeEnvironment);
    setError(null);
    setEditing(true);
  };

  const knownClasses = [...new Set(people.flatMap((p) => p.classes))].sort();
  const knownTrainings = withoutStandards([
    ...new Set([...people.flatMap((p) => p.training), ...events.map((e) => e.title)]),
  ]).sort();

  const onSave = () => {
    setError(null);
    save.mutate(
      {
        personId: person.id,
        edits: {
          classes,
          safeEnvironment: safeEnv,
          roles,
          // The version this record was loaded with. If someone else saved in
          // the meantime the database refuses rather than overwriting them.
          expectedUpdatedAt: person.updatedAt,
          // Training is editable only by Program Coordinators / Tech Admins —
          // it is meant to flow from Events attendance. Sending it for anyone
          // else would just fail on RLS and abort an otherwise good save.
          training: unrestricted ? withStandards(training, person) : undefined,
        },
      },
      {
        onSuccess: () => {
          setEditing(false);
          onToast(`Saved ${person.fullName}.`);
        },
        // Stay in edit mode so the work can be retried rather than lost.
        onError: (e: unknown) => setError((e as Error).message),
      },
    );
  };

  const trainingLocked = !unrestricted;

  return (
    <Modal open onClose={onClose} label={`Details for ${person.fullName}`}>
      <div className="modal-eyebrow">Roster</div>
      <div className="modal-header-row">
        <h3 className="modal-name serif">{person.fullName}</h3>
        {!editing && (
          <button
            type="button"
            className="edit-link-btn"
            onClick={() => {
              if (!coordinator) onRequestSignIn();
              else if (canEdit(coordinator, person)) beginEdit();
              else
                onToast(
                  `You can only edit people in your own class (${
                    coordinator.classes.join(', ') || 'no class'
                  }).`,
                );
            }}
          >
            {!coordinator ? 'Log in to Edit' : canEdit(coordinator, person) ? 'Edit' : 'Outside your class'}
          </button>
        )}
      </div>

      {editing && (
        <p className="edit-note">
          Editing all fields below — changes are shared and visible to everyone.
        </p>
      )}

      <div className="modal-grid">
        <div className="modal-field">
          <span className="mf-label">Years of Experience</span>
          <span className="mf-value">{person.yearsExperience || '—'}</span>
        </div>

        <div className={'modal-field modal-field-wide'}>
          <span className="mf-label">Class</span>
          {editing ? (
            <div className="edit-training-box">
              <MultiSelectPicker
                value={classes}
                options={knownClasses}
                onChange={setClasses}
                emptyText="No classes assigned yet."
                placeholder="Choose a class…"
                newPlaceholder="New class name…"
              />
            </div>
          ) : (
            <span className="mf-value">{person.classes.join(', ') || '—'}</span>
          )}
        </div>

        <div className={'modal-field' + (editing ? ' modal-field-wide' : '')}>
          <span className="mf-label">Safe Environment</span>
          {editing ? (
            <div className="edit-training-box">
              <div className="se-toggle-row">
                <label className="se-radio">
                  <input
                    type="radio"
                    name="seRadio"
                    checked={safeEnv}
                    onChange={() => setSafeEnv(true)}
                  />{' '}
                  Completed
                </label>
                <label className="se-radio">
                  <input
                    type="radio"
                    name="seRadio"
                    checked={!safeEnv}
                    onChange={() => setSafeEnv(false)}
                  />{' '}
                  Not Completed
                </label>
              </div>
            </div>
          ) : (
            <span className="mf-value">
              <SafeEnvBadge completed={person.safeEnvironment} />
            </span>
          )}
        </div>

        {/* Always read-only here: it is set from the roster column or Events. */}
        <div className="modal-field">
          <span className="mf-label">Standards of Conduct</span>
          <span className="mf-value">
            <StandardsCell
              signed={hasStandards(person)}
              personName={person.fullName}
              canManage={false}
            />
          </span>
          {editing && (
            <p className="edit-note" style={{ margin: '6px 0 0', fontSize: 12 }}>
              Set from the Standards of Conduct column on the roster, or from Events attendance.
            </p>
          )}
        </div>

        <div className="modal-field modal-field-wide">
          <span className="mf-label">Giao Ly Role</span>
          {editing ? (
            <div className="edit-training-box">
              <div className="role-checkbox-list">
                {ALL_ROLE_OPTIONS.map((r) => {
                  // Mirrors set_person_roles: a Class Coordinator cannot add or
                  // remove an admin role. Shown disabled rather than hidden —
                  // the role is still a fact about the person. A disabled box
                  // still submits its checked state, so an unchanged admin role
                  // round-trips and the database's diff sees no change.
                  const locked = !unrestricted && PRIVILEGED_ROLE_OPTIONS.includes(r);
                  return (
                    <label
                      key={r}
                      className={'role-checkbox' + (locked ? ' role-checkbox-locked' : '')}
                      {...(locked
                        ? { title: 'Only a Program Coordinator or Tech Admin can change this role' }
                        : {})}
                    >
                      <input
                        type="checkbox"
                        value={r}
                        checked={roles.includes(r)}
                        disabled={locked}
                        onChange={(e) =>
                          setRoles((prev) =>
                            e.target.checked ? [...prev, r] : prev.filter((x) => x !== r),
                          )
                        }
                      />{' '}
                      {r}
                    </label>
                  );
                })}
              </div>
              {!unrestricted && (
                <p className="edit-note" style={{ margin: '6px 0 0', fontSize: 12 }}>
                  Coordinator and Admin roles can only be changed by a Program Coordinator or Tech
                  Admin.
                </p>
              )}
            </div>
          ) : (
            <span className="mf-value">
              <RoleList roles={person.roles} />
            </span>
          )}
        </div>

        <div className="modal-field modal-field-wide">
          <span className="mf-label">Catechetical Training</span>
          {editing && !trainingLocked ? (
            <div className="edit-training-box">
              <MultiSelectPicker
                value={training}
                options={knownTrainings}
                onChange={setTraining}
                emptyText="No training items yet."
                placeholder="Choose a training…"
                newPlaceholder="New training title…"
              />
            </div>
          ) : (
            <>
              <span className="mf-value">
                <TrainingList training={person.training} />
              </span>
              {editing && trainingLocked && (
                <p className="edit-note" style={{ margin: '6px 0 0', fontSize: 12 }}>
                  Only Program Coordinators / Tech Admins can edit training — it&apos;s meant to
                  come from Events attendance.
                </p>
              )}
            </>
          )}
        </div>
      </div>

      {error && (
        <p className="edit-error">
          {/changed this record while you were editing/i.test(error)
            ? 'Someone else changed this record while you had it open. Your changes were NOT saved. Close this and reopen it to see their version, then make your change again.'
            : `Save failed: ${error} Your changes were NOT saved — staying in edit mode so you can retry.`}
        </p>
      )}

      {editing && (
        <div className="edit-save-row">
          <button
            type="button"
            className="edit-btn edit-btn-primary"
            disabled={save.isPending}
            onClick={onSave}
          >
            {save.isPending ? 'Saving…' : 'Save Changes'}
          </button>
          <button type="button" className="edit-btn" onClick={() => setEditing(false)}>
            Cancel
          </button>
        </div>
      )}
    </Modal>
  );
}
