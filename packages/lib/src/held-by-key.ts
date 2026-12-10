import { Addresses } from "./index";

export const heldKey = (addr: string) => `held-by:v3:${addr}`;

export const spinHeldKey = () => heldKey(Addresses.SPIN);
