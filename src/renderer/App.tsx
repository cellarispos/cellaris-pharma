import React, { useEffect, useRef } from "react";
import { LoginScreen } from "./app/auth/LoginScreen";
import { Sidebar } from "./app/layout/Sidebar";
import { Topbar } from "./app/layout/Topbar";
import { useApp } from "./app/shell/app-store";
import { ModuleRouter } from "./app/shell/ModuleRouter";
import { navEntry } from "./app/shell/nav-config";
import { useGlobalHotkeys } from "./app/shell/useGlobalHotkeys";
import { ToastHost } from "./components/ui/Toast";

const Shell: React.FC = () => {
  const screen = useApp((s) => s.screen);
  const focusId = useApp((s) => s.focusId);
  const body = useRef<HTMLDivElement>(null);
  useGlobalHotkeys();
  useEffect(() => {
    document.title = `${navEntry(screen).label} · Cellaris Pharmacy`;
    body.current?.scrollTo({ top: 0 });
  }, [screen]);
  return (
    <div className="shell">
      <Sidebar />
      <div className="shell-main">
        <Topbar />
        <main ref={body} className="shell-body" aria-label={navEntry(screen).label}>
          <ModuleRouter screen={screen} focusId={focusId} />
        </main>
      </div>
    </div>
  );
};

export const App: React.FC = () => {
  const session = useApp((s) => s.session);
  return (
    <>
      {session ? <Shell /> : <LoginScreen />}
      <ToastHost />
    </>
  );
};
