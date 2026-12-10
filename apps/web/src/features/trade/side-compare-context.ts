import { createContext } from "react";

export const SideCompareContext = createContext<{ list?: string; mutual: boolean }>({
  mutual: false,
});
