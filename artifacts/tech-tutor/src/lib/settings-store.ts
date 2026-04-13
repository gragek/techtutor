import { useState, useEffect } from "react";

type Settings = {
  fontSize: "normal" | "large" | "extra-large";
  ttsEnabled: boolean;
  developerMode: boolean;
  customApiKey: string;
};

const defaultSettings: Settings = {
  fontSize: "large",
  ttsEnabled: true,
  developerMode: false,
  customApiKey: "",
};

let currentSettings: Settings = { ...defaultSettings };
const listeners = new Set<() => void>();

function getSettings() {
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem("tech-tutor-settings");
    if (saved) {
      try {
        currentSettings = JSON.parse(saved);
      } catch (e) {}
    }
  }
  return currentSettings;
}

currentSettings = getSettings();
if (typeof window !== 'undefined') {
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
  listeners.forEach(l => l());
}

export function useSettingsStore() {
  const [settings, setLocalSettings] = useState(currentSettings);

  useEffect(() => {
    const listener = () => setLocalSettings(currentSettings);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  return {
    fontSize: settings.fontSize,
    setFontSize: (fontSize: "normal" | "large" | "extra-large") => setSettings({ fontSize }),
    ttsEnabled: settings.ttsEnabled,
    setTtsEnabled: (ttsEnabled: boolean) => setSettings({ ttsEnabled }),
    developerMode: settings.developerMode,
    setDeveloperMode: (developerMode: boolean) => setSettings({ developerMode }),
    customApiKey: settings.customApiKey,
    setCustomApiKey: (customApiKey: string) => setSettings({ customApiKey }),
  };
}
