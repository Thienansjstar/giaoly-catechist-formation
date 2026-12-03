import { useRef, useState } from 'react';
import { naturalCompare } from '../../lib/sort.ts';

interface Props {
  value: readonly string[];
  options: readonly string[];
  onChange: (next: string[]) => void;
  emptyText: string;
  placeholder: string;
  newPlaceholder: string;
}

/**
 * Multi-value field chosen from a dropdown rather than typed.
 *
 * Typing these free-hand is how you end up with "Lop 1", "lop 1" and "Lop1"
 * as three different classes. Options come from the data itself, so a class
 * or training title added anywhere appears here without a code change — and
 * "+ Add new…" still allows a genuinely new one the first time.
 */
export function MultiSelectPicker({
  value,
  options,
  onChange,
  emptyText,
  placeholder,
  newPlaceholder,
}: Props) {
  const [selected, setSelected] = useState('');
  const [newValue, setNewValue] = useState('');
  const newInputRef = useRef<HTMLInputElement>(null);

  const remaining = options.filter((o) => !value.includes(o));
  const addingNew = selected === '__new__';

  const add = () => {
    const next = (addingNew ? newValue : selected).trim();
    if (!next || value.includes(next)) return;
    onChange([...value, next].sort(naturalCompare));
    setSelected('');
    setNewValue('');
  };

  return (
    <div>
      <ul className="edit-training-list">
        {value.length === 0 && <li className="edit-empty-row">{emptyText}</li>}
        {value.map((v) => (
          <li key={v}>
            <span>{v}</span>
            <button
              type="button"
              className="edit-remove-btn"
              aria-label={`Remove ${v}`}
              onClick={() => onChange(value.filter((x) => x !== v))}
            >
              ×
            </button>
          </li>
        ))}
      </ul>

      <div className="edit-add-row">
        <select
          className="roster-search"
          style={{ flex: 1 }}
          aria-label={placeholder}
          value={selected}
          onChange={(e) => {
            setSelected(e.target.value);
            if (e.target.value === '__new__') queueMicrotask(() => newInputRef.current?.focus());
          }}
        >
          <option value="">{placeholder}</option>
          {remaining.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
          <option value="__new__">+ Add new…</option>
        </select>

        <input
          ref={newInputRef}
          type="text"
          className="roster-search"
          placeholder={newPlaceholder}
          style={{ flex: 1, display: addingNew ? '' : 'none' }}
          autoComplete="off"
          value={newValue}
          onChange={(e) => setNewValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              add();
            }
          }}
        />

        <button type="button" className="edit-btn" onClick={add}>
          Add
        </button>
      </div>
    </div>
  );
}
