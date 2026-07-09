import { create } from 'zustand';

export type SessionStatus = 'unauthenticated' | 'locked' | 'active';

interface SessionState {
  status: SessionStatus;
  userName: string | null;
  /** Epoch ms of the last time the app went to background. */
  backgroundedAt: number | null;
  signIn: (userName: string) => void;
  lock: () => void;
  unlock: () => void;
  signOut: () => void;
  setBackgroundedAt: (ts: number | null) => void;
}

export const useSessionStore = create<SessionState>((set) => ({
  status: 'unauthenticated',
  userName: null,
  backgroundedAt: null,
  signIn: (userName) => set({ status: 'active', userName }),
  lock: () => set((s) => (s.status === 'active' ? { status: 'locked' } : s)),
  unlock: () => set((s) => (s.status === 'locked' ? { status: 'active' } : s)),
  signOut: () => set({ status: 'unauthenticated', userName: null, backgroundedAt: null }),
  setBackgroundedAt: (ts) => set({ backgroundedAt: ts }),
}));
