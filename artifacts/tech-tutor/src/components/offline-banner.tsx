import { WifiOff } from "lucide-react";
import { useOnlineStatus } from "@/hooks/use-online-status";

export function OfflineBanner() {
  const online = useOnlineStatus();
  if (online) return null;

  return (
    <div
      role="status"
      className="bg-amber-600 text-white px-4 py-3 text-base md:text-lg flex items-center gap-3 justify-center text-center"
    >
      <WifiOff className="w-5 h-5 shrink-0" aria-hidden />
      <span>
        You appear to be offline. Messages cannot be sent until your connection returns.
      </span>
    </div>
  );
}
