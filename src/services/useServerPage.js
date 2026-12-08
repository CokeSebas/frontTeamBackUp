import { ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

// Comparte la clave usada por AppPaginator para conservar la página al volver.
export function useServerPage() {
  const route = useRoute();
  const router = useRouter();
  const routePath = route.path;
  const storageKey = `app-paginator:${route.name || routePath || 'default'}:page`;
  const parse = (value) => {
    const raw = Array.isArray(value) ? value[0] : value;
    return /^\d+$/.test(String(raw ?? '')) && Number(raw) > 0
      ? Number(raw) : null;
  };
  const readStored = () => {
    try { return parse(sessionStorage.getItem(storageKey)); } catch { return null; }
  };
  const page = ref(parse(route.query.page) ?? readStored() ?? 1);
  const routeChange = ref(0);
  let fromRoute = false;

  const save = (value) => {
    try { sessionStorage.setItem(storageKey, String(value)); } catch { /* storage may be unavailable */ }
  };
  const syncRoute = (value) => {
    const current = parse(route.query.page) ?? 1;
    if (current === value) return;
    const query = { ...route.query };
    if (value === 1) delete query.page;
    else query.page = String(value);
    void router.replace({ query });
  };

  watch(page, (value) => {
    save(value);
    if (!fromRoute) syncRoute(value);
  }, { flush: 'sync' });

  watch(() => route.query.page, (value) => {
    if (route.path !== routePath) return;
    const next = parse(value) ?? 1;
    if (next === page.value) return;
    fromRoute = true;
    page.value = next;
    fromRoute = false;
    routeChange.value += 1;
  }, { flush: 'sync' });

  save(page.value);
  syncRoute(page.value);
  return { page, routeChange };
}
