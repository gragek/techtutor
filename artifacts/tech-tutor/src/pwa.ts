export function registerServiceWorker(): void {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;

  const base = import.meta.env.BASE_URL;
  const swUrl = `${base}sw.js`;

  window.addEventListener("load", () => {
    void navigator.serviceWorker.register(swUrl).catch(() => {
      /* optional — app works without SW */
    });
  });
}
