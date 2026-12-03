import { useMemo, useState } from 'react';
import { naturalCompare } from '../lib/sort.ts';
import { hasStandards } from '../domain/standards.ts';
import { SafeEnvBadge, StandardsCell, TrainingList } from './shared/Cells.tsx';
import { ROSTER_COLUMNS, sortValue, type RosterColumnKey } from './rosterColumns.ts';
import type { Person } from '../domain/types.ts';

interface Props {
  people: readonly Person[];
  canManageStandards: boolean;
  pendingStandardsFor: string | null;
  onOpenPerson: (person: Person) => void;
  onToggleStandards: (person: Person) => void;
}

export function RosterTable({
  people,
  canManageStandards,
  pendingStandardsFor,
  onOpenPerson,
  onToggleStandards,
}: Props) {
  const [sortKey, setSortKey] = useState<RosterColumnKey>('name');
  const [sortDir, setSortDir] = useState<1 | -1>(1);
  const [query, setQuery] = useState('');

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q
      ? people.filter((p) => `${p.fullName} ${p.classes.join(', ')}`.toLowerCase().includes(q))
      : [...people];

    return filtered.sort((a, b) => {
      const av = sortValue(a, sortKey);
      const bv = sortValue(b, sortKey);
      if (typeof av === 'string' && typeof bv === 'string') {
        return naturalCompare(av, bv) * sortDir;
      }
      if (av < bv) return -sortDir;
      if (av > bv) return sortDir;
      return 0;
    });
  }, [people, query, sortKey, sortDir]);

  const toggleSort = (key: RosterColumnKey) => {
    if (key === sortKey) setSortDir((d) => (d === 1 ? -1 : 1));
    else {
      setSortKey(key);
      setSortDir(1);
    }
  };

  return (
    <>
      <div className="roster-top">
        <div className="roster-count-badge">
          <b>{people.length}</b> registered
        </div>
        <input
          type="text"
          className="roster-search"
          placeholder="Search names or class…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search the roster by name or class"
        />
      </div>

      <div className="roster-table-wrap">
        <table className="roster-table">
          <thead>
            <tr>
              {ROSTER_COLUMNS.map((c) => {
                const active = sortKey === c.key;
                return (
                  <th
                    key={c.key}
                    scope="col"
                    className={active ? 'sorted' : ''}
                    aria-sort={active ? (sortDir === 1 ? 'ascending' : 'descending') : 'none'}
                  >
                    <button type="button" onClick={() => toggleSort(c.key)}>
                      {c.label}
                      <span className="sort-arrow" aria-hidden="true">
                        {active && sortDir === -1 ? '▼' : '▲'}
                      </span>
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id}>
                <td className="col-name">
                  <button type="button" className="name-btn" onClick={() => onOpenPerson(p)}>
                    {p.fullName}
                  </button>
                </td>
                <td>{p.classes.join(', ') || '—'}</td>
                <td>{p.yearsExperience || '—'}</td>
                <td>
                  <SafeEnvBadge completed={p.safeEnvironment} />
                </td>
                <td>
                  <StandardsCell
                    signed={hasStandards(p)}
                    personName={p.fullName}
                    canManage={canManageStandards}
                    busy={pendingStandardsFor === p.id}
                    onToggle={() => onToggleStandards(p)}
                  />
                </td>
                <td className="col-training">
                  <TrainingList training={p.training} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {rows.length === 0 && <div className="roster-empty">No records match your search.</div>}
    </>
  );
}

/** Roster tab for one formation role. */
export function RosterPanel(props: Props & { roleName: string }) {
  const { roleName, ...rest } = props;
  if (!props.people.length) {
    return (
      <div className="roster-empty">
        No one on the roster is currently registered as {roleName}.
      </div>
    );
  }
  return <RosterTable {...rest} />;
}

