import { useMemo, useState } from 'react';
import { Modal } from '../shared/Modal.tsx';
import { formatEventDate } from '../../lib/dates.ts';
import { naturalCompare } from '../../lib/sort.ts';
import { useDeleteEvent, useSetAttendance } from '../../hooks/queries.ts';
import type { Person, TrainingEvent } from '../../domain/types.ts';

interface Props {
  event: TrainingEvent;
  people: readonly Person[];
  canManage: boolean;
  onClose: () => void;
  onToast: (message: string) => void;
  onConfirmDelete: (event: TrainingEvent) => void;
}

export function EventModal({
  event,
  people,
  canManage,
  onClose,
  onToast,
  onConfirmDelete,
}: Props) {
  const [query, setQuery] = useState('');
  const setAttendance = useSetAttendance();

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return people
      .filter((p) => !q || `${p.fullName} ${p.classes.join(', ')}`.toLowerCase().includes(q))
      .slice()
      .sort((a, b) => naturalCompare(a.fullName, b.fullName));
  }, [people, query]);

  const attendees = new Set(event.attendeeIds);

  return (
    <Modal open onClose={onClose} wide label={`Training event: ${event.title}`}>
      <div className="modal-eyebrow">Training Event</div>
      <div className="modal-header-row">
        <h3 className="modal-name serif">{event.title}</h3>
        {canManage && (
          <button
            type="button"
            className="edit-link-btn"
            onClick={() => onConfirmDelete(event)}
          >
            Delete Event
          </button>
        )}
      </div>

      <p className="edit-note">
        {formatEventDate(event.eventDate)}
        {event.description ? ` — ${event.description}` : ''}
      </p>
      <p className="edit-note">
        <b>{event.attendeeIds.length}</b> attended
        {canManage ? ' — check off who was there:' : ''}
      </p>

      <input
        type="text"
        className="roster-search"
        placeholder="Search names or class…"
        style={{ width: '100%', marginBottom: 10 }}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label="Search attendees by name or class"
      />

      {/*
        The original re-rendered this whole list on every keystroke and then
        restored the caret with setSelectionRange. Controlled input plus a
        keyed list means the field is never torn down, so no such hack.
      */}
      <div className="event-attendee-list">
        {rows.map((p) => (
          <label className="event-attendee-row" key={p.id}>
            <input
              type="checkbox"
              checked={attendees.has(p.id)}
              disabled={!canManage || setAttendance.isPending}
              onChange={(e) =>
                setAttendance.mutate(
                  { eventId: event.id, personId: p.id, attended: e.target.checked },
                  {
                    onError: (err: unknown) =>
                      onToast(`Could not update attendance: ${(err as Error).message}`),
                  },
                )
              }
            />
            <span>{p.fullName}</span>
            <span className="event-attendee-class">{p.classes.join(', ') || '—'}</span>
          </label>
        ))}
      </div>
    </Modal>
  );
}

interface ConfirmProps {
  event: TrainingEvent;
  onCancel: () => void;
  onDone: () => void;
  onToast: (message: string) => void;
}

/**
 * Deleting an event was a `confirm()` dialog. In-page confirmation matches
 * how the directory already confirms a person deletion, and avoids a native
 * modal that blocks everything else on the page.
 */
export function ConfirmDeleteEvent({ event, onCancel, onDone, onToast }: ConfirmProps) {
  const del = useDeleteEvent();
  return (
    <Modal open onClose={onCancel} top label={`Delete ${event.title}?`}>
      <div className="modal-eyebrow">Confirm</div>
      <h3 className="modal-name serif">Delete “{event.title}”?</h3>
      <p className="edit-note">
        This removes the event and everyone&apos;s attendance record for it. Their training credit
        is removed too, unless they attended another event with the same title. This cannot be
        undone.
      </p>
      <div className="edit-save-row">
        <button
          type="button"
          className="edit-btn edit-btn-danger"
          disabled={del.isPending}
          onClick={() =>
            del.mutate(event.id, {
              onSuccess: () => {
                onToast('Event deleted.');
                onDone();
              },
              onError: (e: unknown) => onToast(`Could not delete event: ${(e as Error).message}`),
            })
          }
        >
          {del.isPending ? 'Deleting…' : 'Confirm Delete'}
        </button>
        <button type="button" className="edit-btn" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </Modal>
  );
}
