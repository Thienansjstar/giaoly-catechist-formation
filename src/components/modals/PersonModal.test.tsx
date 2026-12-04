import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

/**
 * The role-gating tests. This is the UI half of the privilege-escalation fix
 * (migration 20261123103644); the database half lives in
 * supabase/tests/rls_boundaries.sql.
 *
 * The case worth protecting is the fourth one. Admin checkboxes render
 * disabled rather than hidden, and a disabled-but-checked box still reports
 * `checked`, so an unchanged admin role round-trips through the save and the
 * database's diff sees no change. Hide those boxes instead and a Class
 * Coordinator saving an admin would look like they were REMOVING the role —
 * which the database would, correctly, refuse. The whole save would fail.
 */
const h = vi.hoisted(() => ({ saved: [] as unknown[] }));

vi.mock('../../hooks/queries.ts', () => ({
  useSavePerson: () => ({
    isPending: false,
    mutate: (vars: unknown, opts?: { onSuccess?: () => void }) => {
      h.saved.push(vars);
      opts?.onSuccess?.();
    },
  }),
}));

const { PersonModal } = await import('./PersonModal.tsx');
const { STANDARDS_TITLE } = await import('../../domain/standards.ts');
import { makeCoordinator, makePerson } from '../../test/fixtures.ts';
import type { Coordinator, Person } from '../../domain/types.ts';

const person = (over: Partial<Person> = {}) =>
  makePerson({ classes: ['Lop 7'], training: ['Lesson Planning', STANDARDS_TITLE],
               yearsExperience: '2', ...over });
const coordinator = makeCoordinator;

function show(p: Person, c: Coordinator | null) {
  return render(
    <PersonModal
      person={p}
      coordinator={c}
      people={[p]}
      events={[]}
      onClose={() => {}}
      onRequestSignIn={() => {}}
      onToast={() => {}}
    />,
  );
}

const box = (name: string) => screen.getByRole('checkbox', { name });

beforeEach(() => {
  h.saved.length = 0;
});

describe('PersonModal role gating', () => {
  it('offers no Edit button at all when signed out', () => {
    show(person(), null);
    expect(screen.getByRole('button', { name: /log in to edit/i })).toBeInTheDocument();
  });

  it('refuses a coordinator editing outside their class', () => {
    show(person({ classes: ['Lop 3'] }), coordinator());
    expect(screen.getByRole('button', { name: /outside your class/i })).toBeInTheDocument();
  });

  it('disables only the admin roles for a restricted coordinator', async () => {
    const user = userEvent.setup();
    show(person(), coordinator());
    await user.click(screen.getByRole('button', { name: 'Edit' }));

    for (const r of ['Class Coordinator', 'Program Coordinator', 'Tech Admin']) {
      expect(box(r)).toBeDisabled();
    }
    for (const r of ['Assistant Catechist', 'Catechist', 'Catechist Mentor']) {
      expect(box(r)).toBeEnabled();
    }
    expect(screen.getByText(/only be changed by a Program Coordinator/i)).toBeInTheDocument();
  });

  it('round-trips an admin role the person already holds', async () => {
    const user = userEvent.setup();
    // A Class Coordinator editing someone who is also a Class Coordinator.
    show(person({ roles: ['Catechist', 'Class Coordinator'] }), coordinator());
    await user.click(screen.getByRole('button', { name: 'Edit' }));

    const admin = box('Class Coordinator');
    expect(admin).toBeDisabled();
    expect(admin).toBeChecked(); // disabled does not clear `checked`

    await user.click(screen.getByRole('button', { name: /save changes/i }));

    const edits = (h.saved[0] as { edits: { roles: string[] } }).edits;
    expect(edits.roles).toContain('Class Coordinator');
    expect(edits.roles).toContain('Catechist');
  });

  it('enables every role for an unrestricted admin, with no warning note', async () => {
    const user = userEvent.setup();
    show(person(), coordinator({ unrestricted: true, roles: ['Tech Admin'] }));
    await user.click(screen.getByRole('button', { name: 'Edit' }));

    for (const r of ['Class Coordinator', 'Program Coordinator', 'Tech Admin']) {
      expect(box(r)).toBeEnabled();
    }
    expect(screen.queryByText(/only be changed by a Program Coordinator/i)).toBeNull();
  });
});

describe('PersonModal concurrency', () => {
  it('sends the version the record was loaded with', async () => {
    const user = userEvent.setup();
    show(person({ updatedAt: '2026-05-05T12:00:00Z' }), coordinator());
    await user.click(screen.getByRole('button', { name: 'Edit' }));
    await user.click(screen.getByRole('button', { name: /save changes/i }));

    // Without this the database cannot tell a fresh edit from one made
    // against a copy someone else has since overwritten.
    expect((h.saved[0] as { edits: { expectedUpdatedAt: string } }).edits.expectedUpdatedAt).toBe(
      '2026-05-05T12:00:00Z',
    );
  });
});

describe('PersonModal training', () => {
  it('is read-only for a restricted coordinator, and not sent on save', async () => {
    const user = userEvent.setup();
    show(person(), coordinator());
    await user.click(screen.getByRole('button', { name: 'Edit' }));
    expect(screen.getByText(/meant to come from Events attendance/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /save changes/i }));
    // Omitted entirely rather than sent and refused, which would abort an
    // otherwise good save.
    expect((h.saved[0] as { edits: { training?: unknown } }).edits.training).toBeUndefined();
  });

  it('puts Standards of Conduct back before saving, for an admin', async () => {
    const user = userEvent.setup();
    show(person(), coordinator({ unrestricted: true }));
    await user.click(screen.getByRole('button', { name: 'Edit' }));
    await user.click(screen.getByRole('button', { name: /save changes/i }));

    const edits = (h.saved[0] as { edits: { training?: string[] } }).edits;
    // The picker never shows it, so without withStandards() the save would
    // read as "remove this person's Standards credit".
    expect(edits.training).toContain(STANDARDS_TITLE);
    expect(edits.training).toContain('Lesson Planning');
  });

  it('never offers Standards of Conduct as an editable field', async () => {
    const user = userEvent.setup();
    show(person(), coordinator({ unrestricted: true }));
    await user.click(screen.getByRole('button', { name: 'Edit' }));

    const section = screen.getByText('Standards of Conduct').closest('.modal-field');
    expect(within(section as HTMLElement).queryByRole('checkbox')).toBeNull();
    expect(within(section as HTMLElement).queryByRole('switch')).toBeNull();
  });
});
