import { createContext } from "react";

import type { SelectionOrder } from "@/stores/selection";

export const SelectionOrderContext = createContext<SelectionOrder | null>(null);
