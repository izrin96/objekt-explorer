import { create } from "zustand";

export const useUserSocketLive = create<{ live: boolean }>(() => ({ live: false }));

export const pollUnlessLive = (live: boolean) => (live ? false : 60_000);
