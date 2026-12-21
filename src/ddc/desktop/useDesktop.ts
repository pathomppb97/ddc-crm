import { useSyncExternalStore } from "react";

const query = "(min-width: 1024px)";
function subscribe(change: () => void) {
  const media = window.matchMedia(query);
  media.addEventListener("change", change);
  return () => media.removeEventListener("change", change);
}
const matches = () => window.matchMedia(query).matches;
export function useDesktop() {
  return useSyncExternalStore(subscribe, matches, () => false);
}
