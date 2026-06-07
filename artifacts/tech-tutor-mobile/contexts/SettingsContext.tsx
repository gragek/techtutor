import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

export type FontSize = "standard" | "large" | "xlarge";

const FONT_SCALES: Record<FontSize, number> = {
  standard: 1,
  large: 1.15,
  xlarge: 1.32,
};

export const FONT_SIZE_LABELS: Record<FontSize, string> = {
  standard: "Standard",
  large: "Large",
  xlarge: "Extra Large",
};

interface SettingsValue {
  fontSize: FontSize;
  fontScale: number;
  ttsEnabled: boolean;
  setFontSize: (size: FontSize) => void;
  setTtsEnabled: (enabled: boolean) => void;
  loaded: boolean;
}

const SettingsContext = createContext<SettingsValue | undefined>(undefined);
const STORAGE_KEY = "techtutor.settings.v1";

export function SettingsProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [fontSize, setFontSizeState] = useState<FontSize>("large");
  const [ttsEnabled, setTtsEnabledState] = useState<boolean>(true);
  const [loaded, setLoaded] = useState<boolean>(false);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<{
            fontSize: FontSize;
            ttsEnabled: boolean;
          }>;
          if (parsed.fontSize && parsed.fontSize in FONT_SCALES) {
            setFontSizeState(parsed.fontSize);
          }
          if (typeof parsed.ttsEnabled === "boolean") {
            setTtsEnabledState(parsed.ttsEnabled);
          }
        }
      } catch {
        // Ignore corrupt settings — fall back to defaults.
      }
      setLoaded(true);
    })();
  }, []);

  const persist = (next: { fontSize: FontSize; ttsEnabled: boolean }) => {
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
  };

  const setFontSize = (size: FontSize) => {
    setFontSizeState(size);
    persist({ fontSize: size, ttsEnabled });
  };

  const setTtsEnabled = (enabled: boolean) => {
    setTtsEnabledState(enabled);
    persist({ fontSize, ttsEnabled: enabled });
  };

  return (
    <SettingsContext.Provider
      value={{
        fontSize,
        fontScale: FONT_SCALES[fontSize],
        ttsEnabled,
        setFontSize,
        setTtsEnabled,
        loaded,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings(): SettingsValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error("useSettings must be used within a SettingsProvider");
  }
  return ctx;
}
