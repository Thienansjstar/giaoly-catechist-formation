import { useMemo, useState } from 'react';
import { Modal } from '../shared/Modal.tsx';
import { naturalCompare } from '../../lib/sort.ts';
import { exportRoster } from '../../lib/rosterCsv.ts';
import { useDeletePerson } from '../../hooks/queries.ts';
import type { Coordinator, Person, TrainingEvent } from '../../domain/types.ts';

interface Props {
  people: readonly Person[];
  events: readonly TrainingEvent[];
  coordinator: Coordinator | null;
  isTechAdmin: boolean;
  onClose: () => void;
  onOpenPerson: (person: Person) => void;
  onAddPerson: () => void;
  onToast: (message: string) => void;
}

export function DirectoryModal({
  people,
  events,
  coordinator,
  isTechAdmin,
  onClose,
  onOpenPerson,
  onAddPerson,
  onToast,
}: Props) {
  const [query, setQuery] = useState('');
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const del = useDeletePerson();

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return people
      .filter((p) => !q || `${p.fullName} ${p.classes.join(', ')}`.toLowerCase().includes(q))
      .slice()
      .sort((a, b) => naturalCompare(a.fullName, b.fullName));
  }, [people, query]);

  return (
    <Modal open onClose={onClose} wide label="All catechists">
      <div className="modal-eyebrow">Roster</div>
      <div className="modal-header-row" style={{ marginBottom: 10 }}>
        <h3 className="modal-name serif">All Catechists</h3>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            className="edit-btn"
            onClick={() => {
              // Exports whatever the search has narrowed the list to, so what
              // you get matches what you are looking at.
              const n = exportRoster(rows, events);
              onToast(n ? `Exported ${n} catechist${n === 1 ? '' : 's'}.` : 'Nothing to export.');
            }}
          >
            Export CSV
          </button>
          {isTechAdmin && (
            <button type="button" className="edit-btn edit-btn-primary" onClick={onAddPerson}>
              + Add Catechist
            </button>
          )}
        </div>
      </div>

      <p className="edit-note">
        <b>{people.length}</b> on the roster
        {isTechAdmin
          ? ' — as a Tech Admin you can add someone, or delete with the ✕ beside a name.'
          : ' — click a name for their details.'}
      </p>

      <input
        type="text"
        className="roster-search"
        placeholder="Search names or class…"
        style={{ width: '100%', boxSizing: 'border-box', marginBottom: 10 }}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label="Search the directory by name or class"
      />

      <div className="dir-list">
        {rows.length === 0 && (
          <div className="roster-empty">
            {people.length ? 'No one matches your search.' : 'The roster has not loaded.'}
          </div>
        )}

        {rows.map((p) =>
          isTechAdmin && pendingDelete === p.id ? (
            <div className="dir-confirm" key={p.id}>
              <span className="dir-confirm-text">
                Remove <b>{p.fullName}</b> from the roster? Their classes, roles, training and
                event attendance are deleted too. This cannot be undone.
                {coordinator?.personId === p.id && (
                  <>
                    <br />
                    <b>This is your own record — deleting it removes your admin access.</b>
                  </>
                )}
              </span>
              <button
                type="button"
                className="edit-btn edit-btn-danger"
                disabled={del.isPending}
                onClick={() =>
                  del.mutate(p, {
                    onSuccess: () => {
                      setPendingDelete(null);
                      onToast(`Removed ${p.fullName} from the roster.`);
                    },
                    onError: (e: unknown) => onToast(`Could not delete: ${(e as Error).message}`),
                  })
                }
              >
                {del.isPending ? 'Deleting…' : 'Confirm Delete'}
              </button>
              <button type="button" className="edit-btn" onClick={() => setPendingDelete(null)}>
                Cancel
              </button>
            </div>
          ) : (
            <div className="dir-row" key={p.id}>
              {isTechAdmin && (
                <button
                  type="button"
                  className="dir-delete-btn"
                  aria-label={`Delete ${p.fullName}`}
                  title={`Delete ${p.fullName}`}
                  onClick={() => setPendingDelete(p.id)}
                >
                  &#10005;
                </button>
              )}
              <button type="button" className="dir-row-name" onClick={() => onOpenPerson(p)}>
                {p.fullName}
              </button>
              <span className="dir-row-class">{p.classes.join(', ') || '—'}</span>
            </div>
          ),
        )}
      </div>
    </Modal>
  );
}
