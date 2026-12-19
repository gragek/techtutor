import { useEffect, useState } from "react";
import { AppState, Platform } from "react-native";

import { getApiBaseUrl } from "@/lib/api";

export function useOnlineStatus(): boolean {
  const [online, setOnline] = useState(true);

  useEffect(() => {
    if (Platform.OS === "web" && typeof window !== "undefined") {
      const update = () => setOnline(window.navigator.onLine);
      update();
      window.addEventListener("online", update);
      window.addEventListener("offline", update);
      return () => {
        window.removeEventListener("online", update);
        window.removeEventListener("offline", update);
      };
    }

    let cancelled = false;
    const check = async () => {
      const base = getApiBaseUrl();
      if (!base) return;
      try {
        const res = await fetch(`${base}/api/healthz`);
        if (!cancelled) setOnline(res.ok || res.status === 503);
      } catch {
        if (!cancelled) setOnline(false);
      }
    };

    void check();
    const interval = setInterval(() => void check(), 30_000);
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") void check();
    });
    return () => {
      cancelled = true;
      clearInterval(interval);
      sub.remove();
    };
  }, []);

  return online;
}
