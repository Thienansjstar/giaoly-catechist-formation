import type { ReactNode } from 'react';
import { TAB_DEFS, type TabKey } from './tabs.ts';
import type { FrameworkRole } from '../data/framework.types.ts';


interface Props {
  role: FrameworkRole;
  activeTab: TabKey;
  onSelectTab: (key: TabKey) => void;
  children: ReactNode;
}

export function StageCard({ role, activeTab, onSelectTab, children }: Props) {
  return (
    <div className="stage-wrap">
      <div className="wrap">
        <div className="stage-card">
          <div className="stage-head">
            <div>
              <div className="stage-eyebrow">Stage {role.stage}</div>
              <h2 className="stage-title serif">{role.role}</h2>
              <p className="stage-tenure">{role.tenure}</p>
            </div>
            <div className="stage-cta">{role.learn.toUpperCase()}</div>
          </div>

          <div className="tabs" role="tablist">
            {TAB_DEFS.map((t) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={t.key === activeTab}
                className={'tab-btn' + (t.key === activeTab ? ' active' : '')}
                onClick={() => onSelectTab(t.key)}
              >
                <span className="tab-main">{t.main}</span>
                {t.sub && <span className="tab-sub">{t.sub}</span>}
              </button>
            ))}
          </div>

          {/*
            Only the active panel is rendered. The original built all six on
            every state change — including the full roster table — and then
            hid five of them.
          */}
          <div>
            <div className="tab-panel active">{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
