import {
  useGetOpenaiConversation,
  type OpenaiImagePart,
  type OpenaiMessage,
} from "@workspace/api-client-react";
import { Stack, useLocalSearchParams } from "expo-router";
import React from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

import { ChatView } from "@/components/ChatView";
import { useSettings } from "@/contexts/SettingsContext";
import { useColors } from "@/hooks/useColors";
import type { ChatMessage } from "@/lib/api";

function mapMessages(messages: OpenaiMessage[]): ChatMessage[] {
  return messages
    .filter((m) => m.role === "user" || m.role === "assistant")
    .map((m) => {
      const images: string[] = [];
      for (const attachment of m.attachments ?? []) {
        const img = attachment as OpenaiImagePart;
        if (img.data && attachment.mediaType?.startsWith("image")) {
          images.push(`data:${img.mediaType};base64,${img.data}`);
        }
      }
      return {
        id: `srv-${m.id}`,
        serverId: m.id,
        role: m.role === "assistant" ? "assistant" : "user",
        content: m.content,
        images: images.length ? images : undefined,
        userFeedback: m.userFeedback ?? null,
      };
    });
}

function ExistingChat({ id }: { id: number }) {
  const colors = useColors();
  const { fontScale } = useSettings();
  const { data, isLoading, isError } = useGetOpenaiConversation(id);

  if (isLoading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (isError || !data) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <Text
          style={[
            styles.message,
            { color: colors.mutedForeground, fontSize: 16 * fontScale },
          ]}
        >
          Couldn't load this conversation. Please go back and try again.
        </Text>
      </View>
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: data.title }} />
      <ChatView
        conversationId={id}
        initialMessages={mapMessages(data.messages)}
      />
    </>
  );
}

export default function ChatScreen() {
  const { id, prompt } = useLocalSearchParams<{
    id: string;
    prompt?: string;
  }>();
  const isNew = !id || id === "new";

  if (isNew) {
    return (
      <ChatView
        autoPrompt={typeof prompt === "string" && prompt ? prompt : undefined}
      />
    );
  }

  return <ExistingChat id={Number(id)} />;
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
  },
  message: {
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 24,
  },
});
