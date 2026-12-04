import { hasStandards, STANDARDS_TITLE, withoutStandards, withStandards } from './standards.ts';
import { canEdit, isUnrestricted, PRIVILEGED_ROLE_OPTIONS, toRoleIds } from './roles.ts';
import { makeCoordinator, makePerson } from '../test/fixtures.ts';

const person = makePerson;

describe('Standards of Conduct', () => {
  it('is kept out of every training list, or it would show twice', () => {
    const p = person({ training: ['Lesson Planning', STANDARDS_TITLE] });
    expect(hasStandards(p)).toBe(true);
    expect(withoutStandards(p.training)).toEqual(['Lesson Planning']);
  });

  it('is put back before saving, so an edit does not silently clear it', () => {
    const p = person({ training: ['Lesson Planning', STANDARDS_TITLE] });
    // The picker hands back a list with Standards already stripped.
    expect(withStandards(['Lesson Planning', 'Co-Teaching'], p)).toContain(STANDARDS_TITLE);
  });

  it('is not added to someone who never had it', () => {
    const p = person({ training: ['Lesson Planning'] });
    expect(withStandards(['Lesson Planning'], p)).not.toContain(STANDARDS_TITLE);
  });
});

describe('role gating', () => {
  it('treats every admin-granting role as privileged', () => {
    // Must match the `privileged` array in set_person_roles (20261123103644).
    expect([...PRIVILEGED_ROLE_OPTIONS].sort()).toEqual(
      ['Class Coordinator', 'Program Coordinator', 'Tech Admin'].sort(),
    );
  });

  it('maps display names to the slugs the database stores', () => {
    expect(toRoleIds(['Tech Admin', 'Catechist'])).toEqual(['tech_admin', 'catechist']);
    expect(toRoleIds(['Not A Role'])).toEqual([]);
  });

  it('counts only Program Coordinator and Tech Admin as unrestricted', () => {
    expect(isUnrestricted(['Class Coordinator'])).toBe(false);
    expect(isUnrestricted(['Catechist', 'Tech Admin'])).toBe(true);
    expect(isUnrestricted(['Program Coordinator'])).toBe(true);
  });
});

describe('canEdit', () => {
  const coord = makeCoordinator;

  it('is false when signed out', () => {
    expect(canEdit(null, person({ classes: ['Lop 7'] }))).toBe(false);
  });

  it('allows a coordinator only within their own class', () => {
    expect(canEdit(coord(), person({ classes: ['Lop 7'] }))).toBe(true);
    expect(canEdit(coord(), person({ classes: ['Lop 3'] }))).toBe(false);
    expect(canEdit(coord(), person({ classes: [] }))).toBe(false);
  });

  it('allows an unrestricted admin anywhere', () => {
    expect(canEdit(coord({ unrestricted: true }), person({ classes: ['Lop 3'] }))).toBe(true);
  });
});
