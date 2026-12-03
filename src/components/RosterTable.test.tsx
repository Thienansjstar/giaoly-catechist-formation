import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RosterTable } from './RosterTable.tsx';
import { STANDARDS_TITLE } from '../domain/standards.ts';
import type { Person } from '../domain/types.ts';

const p = (over: Partial<Person>): Person => ({
  id: over.id ?? 'x', legacyNum: 1, firstName: 'A', middleName: null, lastName: 'B',
  fullName: 'A B', roles: ['Catechist'], classes: [], training: [],
  safeEnvironment: false, yearsExperience: null, ...over,
});

const people = [
  p({ id: '1', fullName: 'Chau Nguyen', classes: ['Lop 10'], training: ['Co-Teaching'] }),
  p({ id: '2', fullName: 'An Tran', classes: ['Lop 2'], safeEnvironment: true,
      training: [STANDARDS_TITLE] }),
  p({ id: '3', fullName: 'Binh Le', classes: ['Lop 9'] }),
];

const show = (over: Partial<Parameters<typeof RosterTable>[0]> = {}) =>
  render(
    <RosterTable
      people={people}
      canManageStandards={false}
      pendingStandardsFor={null}
      onOpenPerson={() => {}}
      onToggleStandards={() => {}}
      {...over}
    />,
  );

const names = () =>
  screen.getAllByRole('button', { name: /Nguyen|Tran|Le$/ }).map((b) => b.textContent);

describe('RosterTable', () => {
  it('sorts by name ascending by default', () => {
    show();
    expect(names()).toEqual(['An Tran', 'Binh Le', 'Chau Nguyen']);
  });

  it('reverses on a second click of the same column', async () => {
    const user = userEvent.setup();
    show();
    await user.click(screen.getByRole('button', { name: /^Name/ }));
    expect(names()).toEqual(['Chau Nguyen', 'Binh Le', 'An Tran']);
  });

  it('sorts classes naturally, so Lop 9 comes before Lop 10', async () => {
    const user = userEvent.setup();
    show();
    await user.click(screen.getByRole('button', { name: /^Class/ }));
    expect(names()).toEqual(['An Tran', 'Binh Le', 'Chau Nguyen']); // Lop 2, 9, 10
  });

  it('filters on name or class', async () => {
    const user = userEvent.setup();
    show();
    await user.type(screen.getByLabelText(/search the roster/i), 'Lop 10');
    expect(names()).toEqual(['Chau Nguyen']);

    await user.clear(screen.getByLabelText(/search the roster/i));
    await user.type(screen.getByLabelText(/search the roster/i), 'binh');
    expect(names()).toEqual(['Binh Le']);
  });

  it('says so when nothing matches', async () => {
    const user = userEvent.setup();
    show();
    await user.type(screen.getByLabelText(/search the roster/i), 'zzz');
    expect(screen.getByText(/no records match/i)).toBeInTheDocument();
  });

  it('exposes sortable headers as buttons with aria-sort', async () => {
    const user = userEvent.setup();
    show();
    // Bare <th> with a click handler is unreachable by keyboard; these are
    // real buttons inside a th that reports the sort state.
    const header = screen.getByRole('button', { name: /^Name/ });
    expect(header.closest('th')).toHaveAttribute('aria-sort', 'ascending');
    await user.click(header);
    expect(header.closest('th')).toHaveAttribute('aria-sort', 'descending');
    expect(screen.getByRole('button', { name: /^Class/ }).closest('th')).toHaveAttribute(
      'aria-sort',
      'none',
    );
  });

  it('shows Standards as a switch only for someone who may change it', () => {
    const { unmount } = show();
    expect(screen.queryAllByRole('switch')).toHaveLength(0);
    unmount();

    show({ canManageStandards: true });
    expect(screen.getAllByRole('switch')).toHaveLength(3);
    // An Tran holds the credit; the other two do not.
    expect(screen.getAllByRole('switch').filter((s) => s.getAttribute('aria-checked') === 'true'))
      .toHaveLength(1);
  });

  it('reports the toggled person back to the caller', async () => {
    const user = userEvent.setup();
    const onToggleStandards = vi.fn();
    show({ canManageStandards: true, onToggleStandards });
    await user.click(screen.getAllByRole('switch')[0]!);
    expect(onToggleStandards).toHaveBeenCalledOnce();
  });
});
