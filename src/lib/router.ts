import { useSyncExternalStore } from 'react';

export const ROUTES = ['', 'officer', 'traveller', 'atlas', 'futures', 'library', 'about'] as const;
export type Route = (typeof ROUTES)[number];
const read = () => location.hash.replace(/^#\/?/, '');
/** Hash routes: "#/atlas?node=abc". */
export function useRoute(): { route: Route; params: URLSearchParams } {
  const raw = useSyncExternalStore((f) => { addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, read);
  const [path, qs] = raw.split('?');
  return { route: (ROUTES as readonly string[]).includes(path) ? (path as Route) : '', params: new URLSearchParams(qs) };
}
export const go = (route: Route, params?: Record<string, string>) => {
  location.hash = `/${route}${params ? `?${new URLSearchParams(params)}` : ''}`;
};
