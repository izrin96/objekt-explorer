import { createContext } from "react";

export const SelectionOrderContext = createContext<readonly string[] | null>(null);
