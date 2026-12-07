import React from "react";
import { Icon } from "../../components/ui/Icon";
import { NAV_GROUPS } from "../shell/nav-config";
import { useApp } from "../shell/app-store";

export const Sidebar: React.FC = () => {
  const screen = useApp((s) => s.screen);
  const go = useApp((s) => s.go);
  return (
    <aside className="sidebar">
      <nav className="sidebar-card" aria-label="Main">
        <button type="button" className="brand" onClick={() => go("dashboard")}>
          <span className="brand-mark"><Icon name="medicines" size={20} strokeWidth={2.2} /></span>
          <span className="brand-text"><strong>Cellaris</strong><small>Pharmacy · Al-Shifa</small></span>
        </button>
        {NAV_GROUPS.map((group) => (
          <React.Fragment key={group.title ?? "main"}>
            {group.title && <div className="nav-group">{group.title}</div>}
            {group.items.map((item) => (
              <button key={item.key} type="button" className="nav-item" aria-current={item.key === screen ? "page" : undefined} onClick={() => go(item.key)}>
                <span className="nav-label"><Icon name={item.icon} />{item.label}</span>
                <span className="nav-meta">
                  {item.phase !== "MVP" && <span className="phase-tag">{item.phase}</span>}
                  <span className="urdu" lang="ur">{item.urdu}</span>
                </span>
              </button>
            ))}
          </React.Fragment>
        ))}
        <div className="sidebar-foot">
          <span>Less expiry loss.<br />More trust at the counter.</span>
          <span className="rule" />
          <small><span className="live-dot" />Offline ready · saved on this PC</small>
        </div>
      </nav>
    </aside>
  );
};
