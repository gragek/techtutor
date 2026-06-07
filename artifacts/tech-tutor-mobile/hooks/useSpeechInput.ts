import { useCallback, useState } from "react";
import { Alert } from "react-native";

type SpeechModuleType = typeof import("expo-speech-recognition");

/**
 * expo-speech-recognition is a native module that is NOT available in Expo Go —
 * it requires a custom development/production build. Importing it statically
 * throws "Cannot find native module 'ExpoSpeechRecognition'" at load time and
 * crashes the whole app. We load it defensively so the app runs everywhere and
 * voice input simply degrades to unavailable when the module is missing.
 */
let SpeechModule: SpeechModuleType | null = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  SpeechModule = require("expo-speech-recognition") as SpeechModuleType;
} catch {
  SpeechModule = null;
}

export const isSpeechInputAvailable = SpeechModule != null;

export interface SpeechInput {
  available: boolean;
  isListening: boolean;
  toggleListening: () => Promise<void>;
}

function useSpeechInputNative(
  onTranscript: (text: string) => void,
): SpeechInput {
  const { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } =
    SpeechModule as SpeechModuleType;
  const [isListening, setIsListening] = useState(false);

  useSpeechRecognitionEvent("start", () => setIsListening(true));
  useSpeechRecognitionEvent("end", () => setIsListening(false));
  useSpeechRecognitionEvent("result", (event) => {
    const transcript = event.results[0]?.transcript?.trim();
    if (transcript && event.isFinal) {
      onTranscript(transcript);
    }
  });
  useSpeechRecognitionEvent("error", (event) => {
    setIsListening(false);
    if (event.error !== "no-speech" && event.error !== "aborted") {
      Alert.alert(
        "Microphone error",
        "There was a problem using the microphone. Please try typing instead.",
      );
    }
  });

  const toggleListening = useCallback(async () => {
    if (isListening) {
      ExpoSpeechRecognitionModule.stop();
      return;
    }

    const available = ExpoSpeechRecognitionModule.isRecognitionAvailable();
    if (!available) {
      Alert.alert(
        "Not supported",
        "Voice input is not available on this device.",
      );
      return;
    }

    const permission =
      await ExpoSpeechRecognitionModule.requestPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        "Microphone access needed",
        "Please allow microphone access to speak your question.",
      );
      return;
    }

    ExpoSpeechRecognitionModule.start({
      lang: "en-US",
      interimResults: true,
      continuous: false,
    });
  }, [isListening, ExpoSpeechRecognitionModule]);

  return { available: true, isListening, toggleListening };
}

function useSpeechInputUnavailable(): SpeechInput {
  return { available: false, isListening: false, toggleListening: async () => {} };
}

/**
 * Returns voice-input controls. When the native speech module is unavailable
 * (e.g. Expo Go), `available` is false and callers should hide the mic button.
 */
export const useSpeechInput: (
  onTranscript: (text: string) => void,
) => SpeechInput = isSpeechInputAvailable
  ? useSpeechInputNative
  : useSpeechInputUnavailable;
