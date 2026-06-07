import { useEffect } from "react";
import { useLocation } from "wouter";
import { useSettingsStore } from "@/lib/settings-store";

const ALLOWED_BEFORE_ONBOARDING = ["/welcome"];

export function OnboardingGate({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();
  const { onboardingCompleted } = useSettingsStore();

  useEffect(() => {
    if (!onboardingCompleted && !ALLOWED_BEFORE_ONBOARDING.includes(location)) {
      setLocation("/welcome");
    } else if (onboardingCompleted && location === "/welcome") {
      setLocation("/");
    }
  }, [onboardingCompleted, location, setLocation]);

  if (!onboardingCompleted && !ALLOWED_BEFORE_ONBOARDING.includes(location)) {
    return null;
  }
  if (onboardingCompleted && location === "/welcome") {
    return null;
  }

  return <>{children}</>;
}
