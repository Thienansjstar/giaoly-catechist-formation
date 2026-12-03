import type { FrameworkDimension, FrameworkRole } from '../../data/framework.types.ts';

export function ResponsibilitiesPanel({ role }: { role: FrameworkRole }) {
  return (
    <ul className="resp-cols">
      {role.responsibilities.map((r) => (
        <li key={r}>{r}</li>
      ))}
    </ul>
  );
}

export function BeingPanel({ role }: { role: FrameworkRole }) {
  const habits = role.being.habits;
  return (
    <>
      {role.being.retreat && (
        <div className="retreat-box">
          <b>Retreat</b>
          {role.being.retreat}
        </div>
      )}
      {habits.length > 0 ? (
        <>
          <div className="know-title">Tiny Habits</div>
          <ul className="habits-list">
            {habits.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
        </>
      ) : (
        <div className="know-empty">Formed through the roles that precede it.</div>
      )}
    </>
  );
}

/** Knowing and Serving render identically; only the source differs. */
function GroupedPanel({ dimension }: { dimension: FrameworkDimension }) {
  return (
    <>
      {dimension.groups.map((g) => (
        <div className="know-block" key={g.title}>
          <div className="know-title">{g.title}</div>
          {g.items.length > 0 && (
            <ul className="know-list">
              {g.items.map((it) => (
                <li key={it}>{it}</li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </>
  );
}

export function KnowingPanel({ role }: { role: FrameworkRole }) {
  return <GroupedPanel dimension={role.knowing} />;
}

export function ServingPanel({ role }: { role: FrameworkRole }) {
  return <GroupedPanel dimension={role.serving} />;
}
