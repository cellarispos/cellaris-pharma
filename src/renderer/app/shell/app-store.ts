import { create } from "zustand";
import type { StaffRole } from "@shared/contracts/api";
import type { ScreenKey } from "./nav-config";

export interface Session {
  readonly displayName: string;
  readonly role: StaffRole;
}

interface AppState {
  readonly session: Session | null;
  readonly screen: ScreenKey;
  /** Optional context handed to the next screen, e.g. the batch to highlight. */
  readonly focusId: string | null;
  signIn: (session: Session) => void;
  signOut: () => void;
  go: (screen: ScreenKey, focusId?: string | null) => void;
}

export const useApp = create<AppState>((set) => ({
  session: null,
  screen: "dashboard",
  focusId: null,
  signIn: (session) => set({ session, screen: "dashboard", focusId: null }),
  signOut: () => set({ session: null }),
  go: (screen, focusId = null) => set({ screen, focusId })
}));
