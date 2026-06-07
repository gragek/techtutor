import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ScreenHeader } from "@/components/ScreenHeader";
import { useSettings } from "@/contexts/SettingsContext";
import { useColors } from "@/hooks/useColors";

const SUGGESTIONS = [
  "How do I make the text bigger?",
  "How do I connect to Wi-Fi?",
  "How do I video call family?",
];

export default function HomeScreen() {
  const colors = useColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { fontScale } = useSettings();

  const bottomPad = (Platform.OS === "web" ? 84 : 60 + insets.bottom) + 16;

  const openChat = (prompt?: string) =>
    router.push({
      pathname: "/chat/[id]",
      params: prompt ? { id: "new", prompt } : { id: "new" },
    });

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <ScreenHeader title="TechTutor" subtitle="Your patient tech helper" />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: bottomPad }]}
      >
        <Pressable
          onPress={() => openChat()}
          style={({ pressed }) => [
            styles.cta,
            { backgroundColor: colors.primary, opacity: pressed ? 0.9 : 1 },
          ]}
        >
          <View style={styles.ctaIcon}>
            <Feather name="message-circle" size={30} color={colors.primary} />
          </View>
          <View style={styles.ctaBody}>
            <Text
              style={[
                styles.ctaTitle,
                { color: colors.primaryForeground, fontSize: 22 * fontScale },
              ]}
            >
              Ask for help
            </Text>
            <Text
              style={[
                styles.ctaSubtitle,
                {
                  color: colors.primaryForeground,
                  fontSize: 15 * fontScale,
                },
              ]}
            >
              Type or speak your question
            </Text>
          </View>
          <Feather
            name="arrow-right"
            size={24}
            color={colors.primaryForeground}
          />
        </Pressable>

        <Text
          style={[
            styles.sectionTitle,
            { color: colors.foreground, fontSize: 18 * fontScale },
          ]}
        >
          Try asking
        </Text>
        <View style={styles.suggestions}>
          {SUGGESTIONS.map((q) => (
            <Pressable
              key={q}
              onPress={() => openChat(q)}
              style={({ pressed }) => [
                styles.suggestion,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <Feather name="help-circle" size={22} color={colors.primary} />
              <Text
                style={[
                  styles.suggestionText,
                  { color: colors.foreground, fontSize: 16 * fontScale },
                ]}
              >
                {q}
              </Text>
            </Pressable>
          ))}
        </View>

        <Pressable
          onPress={() => router.push("/(tabs)/topics")}
          style={({ pressed }) => [
            styles.topicsLink,
            {
              backgroundColor: colors.accent,
              borderColor: colors.border,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <Feather name="book-open" size={22} color={colors.primary} />
          <Text
            style={[
              styles.topicsLinkText,
              { color: colors.accentForeground, fontSize: 16 * fontScale },
            ]}
          >
            Browse step-by-step guides
          </Text>
          <Feather name="chevron-right" size={22} color={colors.mutedForeground} />
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    padding: 20,
    gap: 20,
  },
  cta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 18,
    borderRadius: 22,
  },
  ctaIcon: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
  },
  ctaBody: {
    flex: 1,
    gap: 2,
  },
  ctaTitle: {
    fontFamily: "Inter_700Bold",
  },
  ctaSubtitle: {
    fontFamily: "Inter_400Regular",
    opacity: 0.9,
  },
  sectionTitle: {
    fontFamily: "Inter_600SemiBold",
    marginBottom: -8,
  },
  suggestions: {
    gap: 10,
  },
  suggestion: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
  suggestionText: {
    flex: 1,
    fontFamily: "Inter_500Medium",
    lineHeight: 22,
  },
  topicsLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
  topicsLinkText: {
    flex: 1,
    fontFamily: "Inter_600SemiBold",
  },
});
