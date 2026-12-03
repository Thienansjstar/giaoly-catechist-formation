import { useState } from 'react';
import { naturalCompare } from '../lib/sort.ts';
import { formatEventDate } from '../lib/dates.ts';
import { useCreateEvent } from '../hooks/queries.ts';
import type { Person, TrainingEvent } from '../domain/types.ts';

interface Props {
  events: readonly TrainingEvent[];
  people: readonly Person[];
  canManage: boolean;
  onOpenEvent: (event: TrainingEvent) => void;
  onToast: (message: string) => void;
}

export function EventsPanel({ events, people, canManage, onOpenEvent, onToast }: Props) {
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [description, setDescription] = useState('');
  const create = useCreateEvent();

  const knownTitles = [...new Set(people.flatMap((p) => p.training))].sort(naturalCompare);

  const submit = () => {
    if (!title.trim()) {
      onToast('Enter a training title first.');
      return;
    }
    create.mutate(
      { title: title.trim(), eventDate: eventDate || null, description: description.trim() || null },
      {
        onSuccess: () => {
          onToast(`Event created: ${title.trim()}`);
          setTitle('');
          setEventDate('');
          setDescription('');
          setShowForm(false);
        },
        onError: (e: unknown) => onToast(`Could not create event: ${(e as Error).message}`),
      },
    );
  };

  return (
    <>
      <div className="roster-top">
        <div className="roster-count-badge">
          <b>{events.length}</b> training events
        </div>
        {canManage && (
          <button
            type="button"
            className="edit-btn edit-btn-primary"
            onClick={() => setShowForm((v) => !v)}
          >
            + New Event
          </button>
        )}
      </div>

      {canManage && showForm && (
        <div className="event-new-form">
          <div
            className="edit-add-row"
            style={{ flexDirection: 'column', alignItems: 'stretch', gap: 10 }}
          >
            <input
              type="text"
              className="roster-search"
              placeholder="Training title (e.g. Co-Teaching)"
              list="trainingTitleSuggestions"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <datalist id="trainingTitleSuggestions">
              {knownTitles.map((t) => (
                <option key={t} value={t} />
              ))}
            </datalist>
            <input
              type="date"
              className="roster-search"
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              aria-label="Event date"
            />
            <input
              type="text"
              className="roster-search"
              placeholder="Description (optional)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="edit-password-row" style={{ marginTop: 10 }}>
            <button
              type="button"
              className="edit-btn edit-btn-primary"
              disabled={create.isPending}
              onClick={submit}
            >
              {create.isPending ? 'Creating…' : 'Create Event'}
            </button>
            <button type="button" className="edit-btn" onClick={() => setShowForm(false)}>
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="events-list">
        {events.length === 0 && <div className="roster-empty">No training events yet.</div>}
        {events.map((e) => (
          <button key={e.id} type="button" className="event-row" onClick={() => onOpenEvent(e)}>
            <div className="event-row-main">
              <span className="event-row-title">{e.title}</span>
              <span className="event-row-date">{formatEventDate(e.eventDate)}</span>
            </div>
            {e.description && <div className="event-row-desc">{e.description}</div>}
            <div className="event-row-count">{e.attendeeIds.length} attended</div>
          </button>
        ))}
      </div>
    </>
  );
}
