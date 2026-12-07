import React, { useState } from "react";
import { Button } from "../../components/ui/Button";
import { Field } from "../../components/ui/Field";
import { Icon } from "../../components/ui/Icon";
import { call, friendlyError } from "../../services/api";
import { useApp } from "../shell/app-store";

const STAFF = ["Asif Khan", "Ahmed (counter)", "Bilal (night)"] as const;

export const LoginScreen: React.FC = () => {
  const signIn = useApp((s) => s.signIn);
  const [username, setUsername] = useState<string>(STAFF[0]);
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsBusy(true);
    try { signIn(await call("auth:login", { username, pin })); }
    catch (err) { setError(friendlyError(err)); }
    finally { setIsBusy(false); }
  };

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1.1fr 1fr", height: "100%" }}>
      <section style={{ background: "linear-gradient(150deg, #E8F7F3, #CDEFE6)", padding: "64px 72px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span className="brand-mark" style={{ width: 48, height: 48, borderRadius: 16 }}><Icon name="medicines" size={24} strokeWidth={2.2} /></span>
          <strong style={{ fontSize: 22 }}>Cellaris Pharmacy</strong>
        </div>
        <div>
          <h1 style={{ fontSize: 44, fontWeight: 800, letterSpacing: "-0.03em", lineHeight: 1.1 }}>Sell first what<br />expires first.</h1>
          <p className="urdu" lang="ur" style={{ fontSize: 22, marginTop: 18, color: "var(--ink-3)", lineHeight: 2 }}>پہلے وہ بیچیں جو پہلے ایکسپائر ہو</p>
        </div>
        <small className="muted">Works without internet · data stays on this PC</small>
      </section>
      <section style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: 32 }}>
        <form className="card" onSubmit={submit} style={{ width: 380, padding: 28, display: "flex", flexDirection: "column", gap: 16 }}>
          <div><h2 style={{ fontSize: 24, fontWeight: 800 }}>Sign in</h2><p className="muted">Al-Shifa Medical Store · Counter 1</p></div>
          <Field label="Who is at the counter?">
            {(id) => <select id={id} className="select" value={username} onChange={(e) => setUsername(e.target.value)}>{STAFF.map((s) => <option key={s}>{s}</option>)}</select>}
          </Field>
          <Field label="PIN" error={error} hint="Any 4 digits work in this preview">
            {(id, note) => <input id={id} aria-describedby={note} className="input" type="password" inputMode="numeric" autoComplete="current-password" maxLength={6} value={pin} onChange={(e) => { setPin(e.target.value.replace(/\D/g, "")); setError(null); }} autoFocus />}
          </Field>
          <Button type="submit" variant="primary" size="lg" isBlock disabled={isBusy || pin.length === 0}>{isBusy ? "Signing in…" : "Sign in"}</Button>
        </form>
      </section>
    </div>
  );
};
