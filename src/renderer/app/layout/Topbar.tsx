import React, { useState } from "react";
import { Icon } from "../../components/ui/Icon";
import { useApp } from "../shell/app-store";

const EXPIRY_ALERTS = 3;

function initials(name: string): string {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join("");
}

export const Topbar: React.FC = () => {
  const session = useApp((s) => s.session);
  const go = useApp((s) => s.go);
  const signOut = useApp((s) => s.signOut);
  const [query, setQuery] = useState("");
  if (!session) return null;
  const submit = (e: React.FormEvent) => { e.preventDefault(); if (query.trim()) go("medicines", query.trim()); };
  return (
    <div className="topbar">
      <form className="topbar-search" role="search" onSubmit={submit}>
        <Icon name="search" />
        <label htmlFor="global-search" className="sr-only">Search medicines</label>
        <input id="global-search" placeholder="Search medicines by brand or salt…  (Ctrl+K)" value={query} onChange={(e) => setQuery(e.target.value)} />
      </form>
      <span className="topbar-spacer" />
      <button type="button" className="icon-button" aria-label={`${EXPIRY_ALERTS} expiry alerts`} onClick={() => go("expiry")}>
        <Icon name="bell" size={20} /><span className="dot">{EXPIRY_ALERTS}</span>
      </button>
      <button type="button" className="user-chip" onClick={signOut} title="Sign out" style={{ cursor: "pointer" }}>
        <span className="avatar">{initials(session.displayName)}</span>
        <span className="user-chip-text"><strong>{session.displayName}</strong><small>{session.role === "OWNER" ? "Owner" : session.role === "MANAGER" ? "Manager" : "Salesman"}</small></span>
      </button>
    </div>
  );
};
