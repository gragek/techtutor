import {
  createAudioPlayer,
  setAudioModeAsync,
  type AudioPlayer,
} from "expo-audio";
import * as FileSystem from "expo-file-system/legacy";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import { getApiBaseUrl } from "@/lib/api";

type TtsPhase = "idle" | "loading" | "playing";

interface TtsState {
  id: string | null;
  phase: TtsPhase;
}

interface TtsValue {
  state: TtsState;
  toggle: (id: string, text: string) => Promise<void>;
  stop: () => void;
}

const TtsContext = createContext<TtsValue | undefined>(undefined);

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      resolve(result.includes(",") ? result.split(",")[1] : result);
    };
    reader.onerror = () => reject(new Error("Failed to read audio data"));
    reader.readAsDataURL(blob);
  });
}

async function fetchSpeechFile(text: string): Promise<string> {
  const res = await fetch(`${getApiBaseUrl()}/api/openai/tts`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ text }),
  });
  if (!res.ok) {
    throw new Error(`TTS failed (${res.status})`);
  }
  const blob = await res.blob();
  const base64 = await blobToBase64(blob);
  const fileUri = `${FileSystem.cacheDirectory}tts-${Date.now()}.mp3`;
  await FileSystem.writeAsStringAsync(fileUri, base64, {
    encoding: FileSystem.EncodingType.Base64,
  });
  return fileUri;
}

function deleteFileQuietly(uri: string | null) {
  if (!uri) return;
  void FileSystem.deleteAsync(uri, { idempotent: true }).catch(() => {
    // Best-effort cleanup; ignore failures.
  });
}

export function TtsProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<TtsState>({ id: null, phase: "idle" });
  const playerRef = useRef<AudioPlayer | null>(null);
  const fileRef = useRef<string | null>(null);
  const requestRef = useRef(0);

  const releasePlayer = useCallback(() => {
    const player = playerRef.current;
    if (player) {
      try {
        player.remove();
      } catch {
        // Player may already be released.
      }
      playerRef.current = null;
    }
    deleteFileQuietly(fileRef.current);
    fileRef.current = null;
  }, []);

  // Release the active player and any temp audio file on unmount.
  useEffect(() => releasePlayer, [releasePlayer]);

  const stop = useCallback(() => {
    requestRef.current += 1;
    releasePlayer();
    setState({ id: null, phase: "idle" });
  }, [releasePlayer]);

  const toggle = useCallback(
    async (id: string, text: string) => {
      // Tapping the active item again stops playback.
      if (state.id === id && state.phase !== "idle") {
        stop();
        return;
      }

      const request = ++requestRef.current;
      releasePlayer();
      setState({ id, phase: "loading" });

      try {
        await setAudioModeAsync({ playsInSilentMode: true });
        const fileUri = await fetchSpeechFile(text);
        if (request !== requestRef.current) {
          deleteFileQuietly(fileUri);
          return;
        }
        fileRef.current = fileUri;

        const player = createAudioPlayer({ uri: fileUri });
        playerRef.current = player;
        player.addListener("playbackStatusUpdate", (status) => {
          if (status.didJustFinish && request === requestRef.current) {
            releasePlayer();
            setState({ id: null, phase: "idle" });
          }
        });
        player.play();
        setState({ id, phase: "playing" });
      } catch {
        if (request === requestRef.current) {
          setState({ id: null, phase: "idle" });
        }
      }
    },
    [state, stop, releasePlayer],
  );

  return (
    <TtsContext.Provider value={{ state, toggle, stop }}>
      {children}
    </TtsContext.Provider>
  );
}

export function useTts(): TtsValue {
  const ctx = useContext(TtsContext);
  if (!ctx) {
    throw new Error("useTts must be used within a TtsProvider");
  }
  return ctx;
}
