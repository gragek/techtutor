import { useRouter } from "expo-router";
import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";
import { completeOnboarding } from "@/lib/onboarding";

export default function WelcomeScreen() {
  const colors = useColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const finish = async () => {
    await completeOnboarding();
    router.replace("/(tabs)");
  };

  return (
    <ScrollView
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 },
      ]}
      style={{ backgroundColor: colors.background }}
    >
      <View style={[styles.logo, { backgroundColor: colors.primary }]}>
        <Text style={[styles.logoText, { color: colors.primaryForeground }]}>T</Text>
      </View>
      <Text style={[styles.title, { color: colors.primary }]}>Welcome to TechTutor</Text>
      <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
        Your patient companion for everyday technology questions. Ask in plain language, use photos,
        or browse step-by-step guides.
      </Text>

      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.cardTitle, { color: colors.foreground }]}>How it works</Text>
        <Text style={[styles.cardBody, { color: colors.mutedForeground }]}>
          • Tap Ask for Help and type or speak your question{"\n"}
          • Browse Guides for common topics{"\n"}
          • Sign in under Settings to sync history across devices
        </Text>
      </View>

      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.cardTitle, { color: colors.foreground }]}>Stay safe</Text>
        <Text style={[styles.cardBody, { color: colors.mutedForeground }]}>
          Never share passwords or payment codes in chat. If someone pressures you to act quickly,
          pause and talk to someone you trust.
        </Text>
      </View>

      <Pressable
        onPress={() => void finish()}
        style={({ pressed }) => [
          styles.cta,
          { backgroundColor: colors.primary, opacity: pressed ? 0.9 : 1 },
        ]}
      >
        <Text style={[styles.ctaText, { color: colors.primaryForeground }]}>Get started</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 24,
    gap: 16,
    flexGrow: 1,
    justifyContent: "center",
  },
  logo: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
  },
  logoText: {
    fontFamily: "Inter_700Bold",
    fontSize: 32,
  },
  title: {
    fontFamily: "Inter_700Bold",
    fontSize: 28,
    textAlign: "center",
  },
  subtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 17,
    lineHeight: 26,
    textAlign: "center",
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 18,
    gap: 8,
  },
  cardTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 18,
  },
  cardBody: {
    fontFamily: "Inter_400Regular",
    fontSize: 16,
    lineHeight: 24,
  },
  cta: {
    marginTop: 8,
    borderRadius: 16,
    paddingVertical: 18,
    alignItems: "center",
  },
  ctaText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 18,
  },
});
