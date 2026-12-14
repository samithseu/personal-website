const REFRESH_COOLDOWN_MS = 15_000;
const CHECK_THROTTLE_MS = 60_000;
const STORAGE_KEY = "app_last_build_reload";

function joinAssetsUrl(base: string, dir: string, path: string): string {
  const cleanBase = base.replace(/\/+$/, "");
  const cleanDir = dir.replace(/^\/+|\/+$/g, "");
  return `${cleanBase}/${cleanDir}/${path}`;
}

export default defineNuxtPlugin((nuxtApp) => {
  if (!import.meta.client || import.meta.dev) {
    return;
  }

  let isReloading = false;
  let lastCheck = Date.now();

  const safeReload = () => {
    if (isReloading) return;

    const now = Date.now();
    try {
      const last = sessionStorage.getItem(STORAGE_KEY);
      if (last && now - Number(last) < REFRESH_COOLDOWN_MS) {
        return;
      }
      sessionStorage.setItem(STORAGE_KEY, String(now));
    } catch {
      // Ignore storage access errors in restricted privacy/iframe contexts
    }

    isReloading = true;
    window.location.reload();
  };

  nuxtApp.hook("app:manifest:update", () => {
    safeReload();
  });

  const config = useRuntimeConfig();
  const latestJsonUrl = joinAssetsUrl(
    config.app.baseURL || "/",
    config.app.buildAssetsDir || "/_nuxt/",
    "builds/latest.json",
  );

  const checkForUpdate = async (force = false) => {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      return;
    }

    const now = Date.now();
    if (!force && now - lastCheck < CHECK_THROTTLE_MS) {
      return;
    }
    lastCheck = now;

    try {
      const currentManifest = await getAppManifest();
      const response = await fetch(`${latestJsonUrl}?t=${now}`, {
        cache: "no-store",
        priority: "low",
      } as RequestInit);
      if (!response.ok) return;

      const latest = (await response.json()) as { id?: string };
      if (latest?.id && currentManifest?.id && latest.id !== currentManifest.id) {
        safeReload();
      }
    } catch {
      // Ignore transient network or offline errors
    }
  };

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      void checkForUpdate(false);
    }
  });

  window.addEventListener("pageshow", (event) => {
    if (event.persisted) {
      void checkForUpdate(true);
    }
  });
});
