import { Feather } from "@expo/vector-icons";
import { useGetFaqTopic } from "@workspace/api-client-react";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import React from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useSettings } from "@/contexts/SettingsContext";
import { useTts } from "@/contexts/TtsContext";
import { useColors } from "@/hooks/useColors";

export default function TopicDetailScreen() {
  const colors = useColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { fontScale, ttsEnabled } = useSettings();
  const { state, toggle } = useTts();
  const { id } = useLocalSearchParams<{ id: string }>();
  const topicId = Number(id);

  const { data: topic, isLoading, isError } = useGetFaqTopic(topicId);

  const ttsId = `topic-${topicId}`;
  const isLoadingTts = state.id === ttsId && state.phase === "loading";
  const isActiveTts = state.id === ttsId && state.phase !== "idle";
  const bottomPad = (Platform.OS === "web" ? 40 : insets.bottom) + 24;

  if (isLoading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (isError || !topic) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <Text
          style={[
            styles.message,
            { color: colors.mutedForeground, fontSize: 16 * fontScale },
          ]}
        >
          Couldn't load this guide. Please go back and try again.
        </Text>
      </View>
    );
  }

  const speechText = [
    topic.title,
    topic.description,
    ...topic.steps.map((s, i) => `Step ${i + 1}. ${s}`),
  ].join(". ");

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ title: topic.title }} />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: bottomPad }]}
      >
        <Text
          style={[
            styles.title,
            { color: colors.foreground, fontSize: 26 * fontScale },
          ]}
        >
          {topic.title}
        </Text>
        <Text
          style={[
            styles.description,
            { color: colors.mutedForeground, fontSize: 17 * fontScale },
          ]}
        >
          {topic.description}
        </Text>

        {ttsEnabled ? (
          <Pressable
            onPress={() => toggle(ttsId, speechText)}
            style={({ pressed }) => [
              styles.readButton,
              {
                backgroundColor: colors.accent,
                borderColor: colors.border,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            {isLoadingTts ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <Feather
                name={isActiveTts ? "square" : "volume-2"}
                size={20}
                color={colors.primary}
              />
            )}
            <Text
              style={[
                styles.readButtonText,
                { color: colors.primary, fontSize: 16 * fontScale },
              ]}
            >
              {isActiveTts ? "Stop reading" : "Read this guide aloud"}
            </Text>
          </Pressable>
        ) : null}

        <View style={styles.steps}>
          {topic.steps.map((step, i) => (
            <View
              key={i}
              style={[
                styles.step,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <View
                style={[styles.stepNumber, { backgroundColor: colors.primary }]}
              >
                <Text
                  style={[
                    styles.stepNumberText,
                    {
                      color: colors.primaryForeground,
                      fontSize: 16 * fontScale,
                    },
                  ]}
                >
                  {i + 1}
                </Text>
              </View>
              <Text
                style={[
                  styles.stepText,
                  {
                    color: colors.foreground,
                    fontSize: 17 * fontScale,
                    lineHeight: Math.round(17 * fontScale * 1.5),
                  },
                ]}
              >
                {step}
              </Text>
            </View>
          ))}
        </View>

        <Pressable
          onPress={() =>
            router.push({
              pathname: "/chat/[id]",
              params: {
                id: "new",
                prompt: `I need help with: ${topic.title}`,
              },
            })
          }
          style={({ pressed }) => [
            styles.askButton,
            { backgroundColor: colors.primary, opacity: pressed ? 0.9 : 1 },
          ]}
        >
          <Feather
            name="message-circle"
            size={20}
            color={colors.primaryForeground}
          />
          <Text
            style={[
              styles.askButtonText,
              { color: colors.primaryForeground, fontSize: 17 * fontScale },
            ]}
          >
            Ask about this
          </Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
  },
  content: {
    padding: 20,
    gap: 16,
  },
  title: {
    fontFamily: "Inter_700Bold",
  },
  description: {
    fontFamily: "Inter_400Regular",
    lineHeight: 26,
    marginTop: -6,
  },
  readButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  readButtonText: {
    fontFamily: "Inter_600SemiBold",
  },
  steps: {
    gap: 12,
  },
  step: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 14,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
  stepNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  stepNumberText: {
    fontFamily: "Inter_700Bold",
  },
  stepText: {
    flex: 1,
    fontFamily: "Inter_400Regular",
  },
  message: {
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 24,
  },
  askButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 16,
    borderRadius: 16,
    marginTop: 4,
  },
  askButtonText: {
    fontFamily: "Inter_600SemiBold",
  },
});
