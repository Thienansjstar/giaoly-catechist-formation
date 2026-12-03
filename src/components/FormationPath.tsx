import { FRAMEWORK } from '../data/framework.ts';

/** Percentage positions matched to the SVG path's key points. */
const NODE_POSITIONS = [
  { x: 10, y: 40 },
  { x: 37, y: 40 },
  { x: 54, y: 75 },
  { x: 70, y: 40 },
  { x: 88, y: 40 },
] as const;

interface Props {
  selectedRole: string;
  onSelectRole: (role: string) => void;
  onOpenDirectory: () => void;
}

/**
 * The growth path across the top: a wavy line on desktop, a stacked list on
 * mobile. Both render the same five roles and select one on click.
 *
 * The nodes were built with createElement and appended once at startup, then
 * kept in step by a separate pass that toggled `.active` classes on every
 * render. Here the class follows from props, so the two cannot disagree.
 */
export function FormationPath({ selectedRole, onSelectRole, onOpenDirectory }: Props) {
  const last = FRAMEWORK.length - 1;

  return (
    <div className="path-section">
      <div className="wrap">
        <div className="path-desktop">
          <div className="path-svg-wrap" style={{ height: 160 }}>
            <svg
              viewBox="0 0 1000 200"
              preserveAspectRatio="none"
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
              aria-hidden="true"
            >
              <path
                d="M100,80 C170,32 300,32 370,80 C443.3,91.7 485.0,150.0 540,150 C595.0,150.0 673.3,91.7 700,80"
                fill="none"
                stroke="var(--sage)"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <ellipse cx="235" cy="40" rx="10" ry="4.5" fill="var(--sage)" opacity="0.65" transform="rotate(-8 235 40)" />
              <ellipse cx="470" cy="115" rx="10" ry="4.5" fill="var(--sage)" opacity="0.65" transform="rotate(35 470 115)" />
              <ellipse cx="615" cy="118" rx="9" ry="4" fill="var(--sage)" opacity="0.6" transform="rotate(-35 615 118)" />
            </svg>
            <div>
              {FRAMEWORK.map((f, i) => {
                const pos = NODE_POSITIONS[i] ?? { x: 0, y: 0 };
                const cls = [
                  'path-node',
                  f.role === selectedRole ? 'active' : '',
                  i === last ? 'mentor' : '',
                ]
                  .filter(Boolean)
                  .join(' ');
                return (
                  <div
                    key={f.role}
                    className={cls}
                    style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                    onClick={() => onSelectRole(f.role)}
                  >
                    <div className="node-ring">
                      <div className="node-dot" />
                    </div>
                    <div className="node-text">
                      <div className="node-label">{f.role}</div>
                      <div className="node-sub">{f.short}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="path-mobile">
          {FRAMEWORK.map((f, i) => (
            <div
              key={f.role}
              className={'mstep' + (f.role === selectedRole ? ' active' : '')}
              onClick={() => onSelectRole(f.role)}
            >
              <div className={'node-ring' + (i === last ? ' mentor' : '')}>
                <div
                  className="node-dot"
                  style={i === last ? { background: 'var(--maroon)' } : undefined}
                />
              </div>
              <div className="mstep-text">
                <div className="mstep-name">{f.role}</div>
                <div className="mstep-sub">{f.short}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="path-cta">
          <button type="button" className="directory-btn" onClick={onOpenDirectory}>
            View All Catechists
          </button>
        </div>
      </div>
    </div>
  );
}
