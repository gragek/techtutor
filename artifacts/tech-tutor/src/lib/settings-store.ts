import { useState, useEffect } from "react";

export type SkillLevel = "beginner" | "comfortable" | "advanced";
export type TonePreference = "warm" | "neutral" | "concise";
export type AnswerMode = "quick" | "detailed";

type Settings = {
  fontSize: "normal" | "large" | "extra-large";
  ttsEnabled: boolean;
  developerMode: boolean;
  customApiKey: string;
  primaryDevices: string;
  skillLevel: SkillLevel;
  accessibilityNotes: string;
  tonePreference: TonePreference;
  languageHint: string;
  shareContextWithTutor: boolean;
  answerMode: AnswerMode;
  suggestFollowUps: boolean;
  /** True after the user has landed on Home at least once (used for copy on Home). */
  hasVisitedHomeBefore: boolean;
  /** True after the first-run welcome flow is finished or skipped. */
  onboardingCompleted: boolean;
  /** Prefer fewer animations (also respects system prefers-reduced-motion). */
  reduceMotion: boolean;
};

const defaultSettings: Settings = {
  fontSize: "large",
  ttsEnabled: true,
  developerMode: false,
  customApiKey: "",
  primaryDevices: "",
  skillLevel: "beginner",
  accessibilityNotes: "",
  tonePreference: "warm",
  languageHint: "",
  shareContextWithTutor: true,
  answerMode: "detailed",
  suggestFollowUps: true,
  hasVisitedHomeBefore: false,
  onboardingCompleted: false,
  reduceMotion: false,
};

let currentSettings: Settings = { ...defaultSettings };
const listeners = new Set<() => void>();

function readSaved(): Settings {
  if (typeof window === "undefined") return { ...defaultSettings };

  let legacyReturning = false;
  try {
    legacyReturning = localStorage.getItem("techtutor_returning_user") === "1";
  } catch {
    legacyReturning = false;
  }

  const saved = localStorage.getItem("tech-tutor-settings");
  if (!saved) {
    try {
      localStorage.removeItem("techtutor_returning_user");
    } catch {
      /* ignore */
    }
    return legacyReturning
      ? { ...defaultSettings, hasVisitedHomeBefore: true }
      : { ...defaultSettings };
  }

  try {
    const o = JSON.parse(saved) as Record<string, unknown>;
    const merged: Settings = {
      ...defaultSettings,
      fontSize: (o.fontSize as Settings["fontSize"]) ?? defaultSettings.fontSize,
      ttsEnabled: o.ttsEnabled !== false,
      developerMode: Boolean(o.developerMode),
      customApiKey: String(o.customApiKey ?? ""),
      primaryDevices: String(o.primaryDevices ?? ""),
      skillLevel: (o.skillLevel as SkillLevel) ?? defaultSettings.skillLevel,
      accessibilityNotes: String(o.accessibilityNotes ?? ""),
      tonePreference: (o.tonePreference as TonePreference) ?? defaultSettings.tonePreference,
      languageHint: String(o.languageHint ?? ""),
      shareContextWithTutor: o.shareContextWithTutor !== false,
      answerMode: (o.answerMode as AnswerMode) ?? defaultSettings.answerMode,
      suggestFollowUps: o.suggestFollowUps !== false,
      hasVisitedHomeBefore:
        typeof o.hasVisitedHomeBefore === "boolean"
          ? o.hasVisitedHomeBefore
          : legacyReturning || defaultSettings.hasVisitedHomeBefore,
      onboardingCompleted:
        typeof o.onboardingCompleted === "boolean"
          ? o.onboardingCompleted
          : legacyReturning || defaultSettings.onboardingCompleted,
      reduceMotion: Boolean(o.reduceMotion),
    };
    try {
      localStorage.removeItem("techtutor_returning_user");
    } catch {
      /* ignore */
    }
    return merged;
  } catch {
    return { ...defaultSettings };
  }
}

function getSettings() {
  if (typeof window !== "undefined") {
    currentSettings = readSaved();
  }
  return currentSettings;
}

currentSettings = getSettings();
if (typeof window !== "undefined") {
  updateDocumentFontSize(currentSettings.fontSize);
}

function updateDocumentFontSize(size: "normal" | "large" | "extra-large") {
  const sizeMap = {
    normal: "16px",
    large: "18px",
    "extra-large": "22px",
  };
  document.documentElement.style.setProperty("--app-font-size", sizeMap[size]);
}

function setSettings(newSettings: Partial<Settings>) {
  currentSettings = { ...currentSettings, ...newSettings };
  localStorage.setItem("tech-tutor-settings", JSON.stringify(currentSettings));
  if (newSettings.fontSize) {
    updateDocumentFontSize(newSettings.fontSize);
  }
  listeners.forEach((l) => l());
}

export function useSettingsStore() {
  const [settings, setLocalSettings] = useState(currentSettings);

  useEffect(() => {
    const listener = () => setLocalSettings({ ...currentSettings });
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  return {
    fontSize: settings.fontSize,
    setFontSize: (fontSize: Settings["fontSize"]) => setSettings({ fontSize }),
    ttsEnabled: settings.ttsEnabled,
    setTtsEnabled: (ttsEnabled: boolean) => setSettings({ ttsEnabled }),
    developerMode: settings.developerMode,
    setDeveloperMode: (developerMode: boolean) => setSettings({ developerMode }),
    customApiKey: settings.customApiKey,
    setCustomApiKey: (customApiKey: string) => setSettings({ customApiKey }),
    primaryDevices: settings.primaryDevices,
    setPrimaryDevices: (primaryDevices: string) => setSettings({ primaryDevices }),
    skillLevel: settings.skillLevel,
    setSkillLevel: (skillLevel: SkillLevel) => setSettings({ skillLevel }),
    accessibilityNotes: settings.accessibilityNotes,
    setAccessibilityNotes: (accessibilityNotes: string) => setSettings({ accessibilityNotes }),
    tonePreference: settings.tonePreference,
    setTonePreference: (tonePreference: TonePreference) => setSettings({ tonePreference }),
    languageHint: settings.languageHint,
    setLanguageHint: (languageHint: string) => setSettings({ languageHint }),
    shareContextWithTutor: settings.shareContextWithTutor,
    setShareContextWithTutor: (shareContextWithTutor: boolean) => setSettings({ shareContextWithTutor }),
    answerMode: settings.answerMode,
    setAnswerMode: (answerMode: AnswerMode) => setSettings({ answerMode }),
    suggestFollowUps: settings.suggestFollowUps,
    setSuggestFollowUps: (suggestFollowUps: boolean) => setSettings({ suggestFollowUps }),
    hasVisitedHomeBefore: settings.hasVisitedHomeBefore,
    setHasVisitedHomeBefore: (hasVisitedHomeBefore: boolean) =>
      setSettings({ hasVisitedHomeBefore }),
    onboardingCompleted: settings.onboardingCompleted,
    setOnboardingCompleted: (onboardingCompleted: boolean) =>
      setSettings({ onboardingCompleted }),
    reduceMotion: settings.reduceMotion,
    setReduceMotion: (reduceMotion: boolean) => setSettings({ reduceMotion }),
  };
}
