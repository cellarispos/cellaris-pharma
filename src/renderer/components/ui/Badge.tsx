import React from "react";

export type Tone = "good" | "watch" | "act" | "info" | "neutral";

export const Badge: React.FC<{ readonly tone?: Tone; readonly children: React.ReactNode }> = ({ tone = "neutral", children }) => (
  <span className={`badge badge-${tone}`}>{children}</span>
);
