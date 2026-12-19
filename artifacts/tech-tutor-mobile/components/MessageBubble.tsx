import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import React from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useTts } from "@/contexts/TtsContext";
import { useColors } from "@/hooks/useColors";
import type { ChatMessage } from "@/lib/api";
import { Markdown } from "@/lib/markdown";

function toPlainText(markdown: string): string {
  return markdown
    .replace(/`{1,3}/g, "")
    .replace(/[*_#>]/g, "")
    .replace(/^\s*\d+\.\s+/gm, "")
    .replace(/^\s*[-*]\s+/gm, "")
    .replace(/\n{2,}/g, ". ")
    .trim();
}

interface MessageBubbleProps {
  message: ChatMessage;
  fontScale: number;
  ttsEnabled: boolean;
  onFeedback?: (serverId: number, rating: 1 | -1) => void;
}

export function MessageBubble({
  message,
  fontScale,
  ttsEnabled,
  onFeedback,
}: MessageBubbleProps) {
  const colors = useColors();
  const { state, toggle } = useTts();

  const isUser = message.role === "user";
  const fontSize = Math.round(17 * fontScale);
  const lineHeight = Math.round(fontSize * 1.5);
  const hasImages = !!message.images && message.images.length > 0;
  const hasText = message.content.trim().length > 0;

  const isLoadingTts = state.id === message.id && state.phase === "loading";
  const isActiveTts = state.id === message.id && state.phase !== "idle";

  return (
    <View
      style={[styles.wrap, isUser ? styles.wrapUser : styles.wrapAssistant]}
    >
      <View
        style={[
          styles.bubble,
          isUser
            ? {
                backgroundColor: colors.primary,
                borderTopRightRadius: 4,
              }
            : {
                backgroundColor: colors.card,
                borderColor: colors.border,
                borderWidth: 1,
                borderTopLeftRadius: 4,
              },
        ]}
      >
        {hasImages
          ? message.images!.map((uri, i) => (
              <Image
                key={i}
                source={{ uri }}
                style={[
                  styles.image,
                  { marginBottom: hasText || i < message.images!.length - 1 ? 10 : 0 },
                ]}
                contentFit="cover"
                transition={150}
              />
            ))
          : null}

        {hasText ? (
          isUser ? (
            <Text
              style={[
                styles.userText,
                {
                  color: colors.primaryForeground,
                  fontSize,
                  lineHeight,
                },
              ]}
            >
              {message.content}
            </Text>
          ) : (
            <Markdown
              content={message.content}
              color={colors.cardForeground}
              mutedColor={colors.mutedForeground}
              accentColor={colors.primary}
              fontSize={fontSize}
            />
          )
        ) : null}
      </View>

      {!isUser && ttsEnabled && hasText ? (
        <Pressable
          onPress={() => toggle(message.id, toPlainText(message.content))}
          style={({ pressed }) => [
            styles.ttsButton,
            { borderColor: colors.border, opacity: pressed ? 0.7 : 1 },
          ]}
          hitSlop={6}
        >
          {isLoadingTts ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <Feather
              name={isActiveTts ? "square" : "volume-2"}
              size={17}
              color={colors.primary}
            />
          )}
          <Text
            style={[
              styles.ttsLabel,
              { color: colors.primary, fontSize: 14 * fontScale },
            ]}
          >
            {isActiveTts ? "Stop" : "Read aloud"}
          </Text>
        </Pressable>
      ) : null}

      {!isUser && message.serverId != null && onFeedback ? (
        <View style={styles.feedbackRow}>
          <Text
            style={[
              styles.feedbackLabel,
              { color: colors.mutedForeground, fontSize: 13 * fontScale },
            ]}
          >
            Helpful?
          </Text>
          <Pressable
            onPress={() => onFeedback(message.serverId!, 1)}
            style={[
              styles.feedbackBtn,
              {
                borderColor: colors.border,
                backgroundColor:
                  message.userFeedback === 1 ? colors.primary : colors.card,
              },
            ]}
            accessibilityLabel="Helpful"
          >
            <Feather
              name="thumbs-up"
              size={16}
              color={
                message.userFeedback === 1
                  ? colors.primaryForeground
                  : colors.primary
              }
            />
          </Pressable>
          <Pressable
            onPress={() => onFeedback(message.serverId!, -1)}
            style={[
              styles.feedbackBtn,
              {
                borderColor: colors.border,
                backgroundColor:
                  message.userFeedback === -1 ? "#dc2626" : colors.card,
              },
            ]}
            accessibilityLabel="Not helpful"
          >
            <Feather
              name="thumbs-down"
              size={16}
              color={message.userFeedback === -1 ? "#ffffff" : colors.primary}
            />
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginVertical: 6,
    maxWidth: "92%",
  },
  wrapUser: {
    alignSelf: "flex-end",
    alignItems: "flex-end",
  },
  wrapAssistant: {
    alignSelf: "flex-start",
    alignItems: "flex-start",
  },
  bubble: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
  },
  userText: {
    fontFamily: "Inter_400Regular",
  },
  image: {
    width: 240,
    maxWidth: "100%",
    height: 200,
    borderRadius: 12,
  },
  ttsButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  ttsLabel: {
    fontFamily: "Inter_600SemiBold",
  },
  feedbackRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 6,
  },
  feedbackLabel: {
    fontFamily: "Inter_400Regular",
  },
  feedbackBtn: {
    borderWidth: 1,
    borderRadius: 999,
    padding: 8,
  },
});
