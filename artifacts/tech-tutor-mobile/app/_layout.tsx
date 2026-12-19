import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from "@expo-google-fonts/inter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { setBaseUrl } from "@workspace/api-client-react";
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect, useState } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ErrorBoundary } from "@/components/ErrorBoundary";
import { SettingsProvider } from "@/contexts/SettingsContext";
import { TtsProvider } from "@/contexts/TtsContext";
import { isOnboardingComplete } from "@/lib/onboarding";
import { getApiBaseUrl } from "@/lib/api";

// Point the generated API client at the shared API server. Expo bundles run
// outside the web proxy, so they need an absolute URL.
setBaseUrl(getApiBaseUrl());

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

function RootLayoutNav() {
  const router = useRouter();
  const segments = useSegments();
  const [onboardingReady, setOnboardingReady] = useState(false);
  const [onboardingDone, setOnboardingDone] = useState(true);

  useEffect(() => {
    void isOnboardingComplete().then((done) => {
      setOnboardingDone(done);
      setOnboardingReady(true);
    });
  }, []);

  useEffect(() => {
    if (!onboardingReady) return;
    const onWelcome = segments[0] === "welcome";
    if (!onboardingDone && !onWelcome) {
      router.replace("/welcome");
    } else if (onboardingDone && onWelcome) {
      router.replace("/(tabs)");
    }
  }, [onboardingReady, onboardingDone, segments, router]);

  return (
    <Stack screenOptions={{ headerBackTitle: "Back" }}>
      <Stack.Screen name="welcome" options={{ headerShown: false }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="chat/[id]" options={{ title: "Ask for Help" }} />
      <Stack.Screen name="topic/[id]" options={{ title: "Guide" }} />
      <Stack.Screen name="legal/privacy" options={{ title: "Privacy" }} />
      <Stack.Screen name="legal/terms" options={{ title: "Terms" }} />
      <Stack.Screen name="legal/safety" options={{ title: "Safety" }} />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <SettingsProvider>
            <TtsProvider>
              <GestureHandlerRootView>
                <KeyboardProvider>
                  <RootLayoutNav />
                </KeyboardProvider>
              </GestureHandlerRootView>
            </TtsProvider>
          </SettingsProvider>
        </QueryClientProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
