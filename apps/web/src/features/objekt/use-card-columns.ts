import { useElementSize } from "@/hooks/use-element-size";

const CELL_PX = 112;

export function useCardColumns<T extends HTMLElement>() {
  const [ref, { width }] = useElementSize<T>();
  return { ref, measured: width > 0, columns: Math.max(3, Math.floor(width / CELL_PX)) };
}
