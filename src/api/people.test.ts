import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * These assert the *shape* of the writes, not their results — specifically
 * that a save diffs instead of deleting everything and rebuilding it.
 *
 * That distinction is not cosmetic. The rebuild is what silently dropped
 * `completed_at` from person_training, erasing training completion dates on
 * every admin save. A test that only checked the final titles would have
 * passed throughout that bug's life.
 */
const h = vi.hoisted(() => {
  const calls: Array<{ table: string; ops: Array<[string, unknown, unknown]> }> = [];
  const existing: Record<string, unknown[]> = {
    class_assignments: [{ class: 'Lop 7' }],
    person_training: [{ training_title: 'Rooted In Love' }, { training_title: 'Lesson Planning' }],
    people: [{ id: 'p1' }],
  };
  return { calls, existing };
});

vi.mock('../lib/supabase.ts', () => {
  const makeBuilder = (table: string) => {
    const rec = { table, ops: [] as Array<[string, unknown, unknown]> };
    h.calls.push(rec);
    const b: Record<string, unknown> = {};
    const chain =
      (name: string) =>
      (a?: unknown, c?: unknown) => {
        rec.ops.push([name, a ?? null, c ?? null]);
        return b;
      };
    for (const m of ['select', 'eq', 'in', 'order', 'limit', 'insert', 'update', 'delete', 'upsert'])
      b[m] = chain(m);
    b['single'] = () => b;
    b['maybeSingle'] = () => b;
    b['then'] = (res: (v: unknown) => unknown) =>
      Promise.resolve({ data: h.existing[table] ?? [], error: null }).then(res);
    return b;
  };
  return {
    supabase: {
      from: makeBuilder,
      rpc: (fn: string, args: unknown) => {
        h.calls.push({ table: `rpc:${fn}`, ops: [['args', args, null]] });
        return { then: (res: (v: unknown) => unknown) => Promise.resolve({ error: null }).then(res) };
      },
    },
  };
});

const { setTraining, setClasses } = await import('./people.ts');

const opsFor = (table: string) =>
  h.calls.filter((c) => c.table === table).map((c) => c.ops.map((o) => o[0]));
const callWith = (table: string, op: string) =>
  h.calls.find((c) => c.table === table && c.ops.some((o) => o[0] === op));

beforeEach(() => {
  h.calls.length = 0;
});

describe('setTraining', () => {
  it('reads existing titles before writing anything', async () => {
    await setTraining('p1', ['Rooted In Love', 'Co-Teaching']);
    expect(opsFor('person_training')[0]).toEqual(['select', 'eq']);
  });

  it('never deletes every row for the person', async () => {
    await setTraining('p1', ['Rooted In Love', 'Co-Teaching']);
    const del = callWith('person_training', 'delete');
    // A delete scoped only by person_id is the destructive pattern.
    expect(del?.ops.map((o) => o[0])).toContain('in');
  });

  it('deletes only removed titles and inserts only added ones', async () => {
    await setTraining('p1', ['Rooted In Love', 'Co-Teaching']);

    const del = callWith('person_training', 'delete');
    expect(del?.ops.find((o) => o[0] === 'in')?.[2]).toEqual(['Lesson Planning']);

    const ins = callWith('person_training', 'insert');
    expect(ins?.ops.find((o) => o[0] === 'insert')?.[1]).toEqual([
      { person_id: 'p1', training_title: 'Co-Teaching' },
    ]);
  });

  it('writes nothing at all when the set is unchanged', async () => {
    await setTraining('p1', ['Rooted In Love', 'Lesson Planning']);
    expect(callWith('person_training', 'delete')).toBeUndefined();
    expect(callWith('person_training', 'insert')).toBeUndefined();
  });

  it('does not set completed_at on a newly added credit', async () => {
    await setTraining('p1', ['Rooted In Love', 'Lesson Planning', 'Co-Teaching']);
    const rows = callWith('person_training', 'insert')?.ops.find((o) => o[0] === 'insert')?.[1] as
      | Array<Record<string, unknown>>
      | undefined;
    expect(rows?.[0]).not.toHaveProperty('completed_at');
  });
});

describe('setClasses', () => {
  it('diffs rather than rebuilding, and no-ops when unchanged', async () => {
    await setClasses('p1', ['Lop 7']);
    expect(callWith('class_assignments', 'delete')).toBeUndefined();
    expect(callWith('class_assignments', 'insert')).toBeUndefined();
  });

  it('adds and removes only what changed', async () => {
    await setClasses('p1', ['Lop 8']);
    expect(callWith('class_assignments', 'delete')?.ops.find((o) => o[0] === 'in')?.[2]).toEqual([
      'Lop 7',
    ]);
    expect(callWith('class_assignments', 'insert')?.ops.find((o) => o[0] === 'insert')?.[1]).toEqual(
      [{ person_id: 'p1', class: 'Lop 8' }],
    );
  });
});
