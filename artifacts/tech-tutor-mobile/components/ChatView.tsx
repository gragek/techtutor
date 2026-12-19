import { Feather } from "@expo/vector-icons";
import { useHeaderHeight } from "@react-navigation/elements";
import { useQueryClient } from "@tanstack/react-query";
import {
  getListOpenaiConversationsQueryKey,
  submitOpenaiMessageFeedback,
  useCreateOpenaiConversation,
  type OpenaiImagePart,
} from "@workspace/api-client-react";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { TypingIndicator } from "@/components/TypingIndicator";
import { MessageBubble } from "@/components/MessageBubble";
import { ScamSafetyBanner } from "@/components/ScamSafetyBanner";
import { useSettings } from "@/contexts/SettingsContext";
import { useColors } from "@/hooks/useColors";
import { useSpeechInput } from "@/hooks/useSpeechInput";
import {
  generateId,
  getApiBaseUrl,
  streamAssistantReply,
  type AnswerMode,
  type ChatMessage,
} from "@/lib/api";
import { detectScamConcern } from "@/lib/scam-detection";

const STARTER_QUESTIONS = [
  "How do I make the text bigger on my phone?",
  "How do I connect to my Wi-Fi?",
  "How do I video call my family?",
  "How do I send a photo in a text message?",
];

interface ChatViewProps {
  conversationId?: number;
  initialMessages?: ChatMessage[];
  autoPrompt?: string;
}

export function ChatView({
  conversationId,
  initialMessages,
  autoPrompt,
}: ChatViewProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const { fontScale, ttsEnabled } = useSettings();
  const queryClient = useQueryClient();
  const { mutateAsync: createConversation } = useCreateOpenaiConversation();

  const [messages, setMessages] = useState<ChatMessage[]>(
    initialMessages ?? [],
  );
  const [input, setInput] = useState("");
  const [attachment, setAttachment] = useState<OpenaiImagePart | null>(null);
  const [answerMode, setAnswerMode] = useState<AnswerMode>("quick");
  const [isStreaming, setIsStreaming] = useState(false);
  const [showTyping, setShowTyping] = useState(false);
  const [followUps, setFollowUps] = useState<string[]>([]);
  const [attachMenuOpen, setAttachMenuOpen] = useState(false);

  const appendTranscript = useCallback((transcript: string) => {
    setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
  }, []);
  const {
    available: speechAvailable,
    isListening,
    toggleListening,
  } = useSpeechInput(appendTranscript);

  const convIdRef = useRef<number | null>(conversationId ?? null);
  const autoSentRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(
    () => () => {
      abortRef.current?.abort();
    },
    [],
  );

  const ensureConversation = useCallback(
    async (firstText: string): Promise<number> => {
      if (convIdRef.current != null) return convIdRef.current;
      const title = firstText.trim().slice(0, 80) || "New question";
      const conv = await createConversation({ data: { title } });
      convIdRef.current = conv.id;
      return conv.id;
    },
    [createConversation],
  );

  const syncServerMessageIds = useCallback(async (convId: number) => {
    const base = getApiBaseUrl();
    if (!base) return;
    try {
      const res = await fetch(`${base}/api/openai/conversations/${convId}/messages`, {
        credentials: "include",
      });
      if (!res.ok) return;
      const serverMsgs = (await res.json()) as Array<{
        id: number;
        role: string;
        userFeedback?: number | null;
      }>;
      const assistants = serverMsgs.filter((m) => m.role === "assistant");
      setMessages((prev) => {
        let aiIdx = 0;
        return prev.map((m) => {
          if (m.role !== "assistant") return m;
          const sm = assistants[aiIdx++];
          if (!sm) return m;
          return { ...m, serverId: sm.id, userFeedback: sm.userFeedback ?? null };
        });
      });
    } catch {
      /* ignore sync failures */
    }
  }, []);

  const sendFeedback = useCallback(async (serverId: number, rating: 1 | -1) => {
    try {
      await submitOpenaiMessageFeedback(
        serverId,
        { rating },
        { headers: { "Content-Type": "application/json" } },
      );
      setMessages((prev) =>
        prev.map((m) =>
          m.serverId === serverId ? { ...m, userFeedback: rating } : m,
        ),
      );
    } catch {
      Alert.alert("Could not save feedback");
    }
  }, []);

  const send = useCallback(
    async (rawText: string, image: OpenaiImagePart | null) => {
      const text = rawText.trim();
      if ((!text && !image) || isStreaming) return;

      setFollowUps([]);
      setInput("");
      setAttachment(null);
      setIsStreaming(true);
      setShowTyping(true);

      const userMessage: ChatMessage = {
        id: generateId("user"),
        role: "user",
        content: text,
        images: image
          ? [`data:${image.mediaType};base64,${image.data}`]
          : undefined,
      };
      setMessages((prev) => [...prev, userMessage]);

      const assistantId = generateId("assistant");
      let assistantAdded = false;
      let fullText = "";

      const ensureAssistant = (patch: Partial<ChatMessage>) => {
        if (!assistantAdded) {
          assistantAdded = true;
          setShowTyping(false);
          setMessages((prev) => [
            ...prev,
            { id: assistantId, role: "assistant", content: "", ...patch },
          ]);
        } else {
          setMessages((prev) =>
            prev.map((m) => (m.id === assistantId ? { ...m, ...patch } : m)),
          );
        }
      };

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const convId = await ensureConversation(text || "Photo question");
        await streamAssistantReply(
          convId,
          {
            content: text,
            images: image ? [image] : undefined,
            answerMode,
            suggestFollowUps: true,
          },
          {
            onText: (chunk) => {
              fullText += chunk;
              ensureAssistant({ content: fullText });
            },
            onImage: (img) => {
              setShowTyping(false);
              if (!assistantAdded) {
                ensureAssistant({ content: fullText, images: [img] });
              } else {
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantId
                      ? { ...m, images: [...(m.images ?? []), img] }
                      : m,
                  ),
                );
              }
            },
            onDone: (fu) => setFollowUps(fu),
          },
          controller.signal,
        );
        if (!assistantAdded) {
          ensureAssistant({
            content:
              "I wasn't able to find an answer this time. Please try asking again.",
          });
        }
      } catch (err) {
        if (controller.signal.aborted) return;
        setShowTyping(false);
        const code = (err as Error & { code?: string }).code;
        const message =
          code === "usage_limit_exceeded" && err instanceof Error
            ? err.message
            : "Sorry, something went wrong. Please check your internet connection and try again.";
        if (code === "usage_limit_exceeded") {
          Alert.alert("Daily limit reached", message, [
            { text: "OK", style: "default" },
          ]);
          return;
        }
        setMessages((prev) => [
          ...prev,
          {
            id: generateId("error"),
            role: "assistant",
            content: message,
          },
        ]);
      } finally {
        if (abortRef.current === controller) abortRef.current = null;
        if (!controller.signal.aborted) {
          setIsStreaming(false);
          setShowTyping(false);
          queryClient.invalidateQueries({
            queryKey: getListOpenaiConversationsQueryKey(),
          });
          if (convIdRef.current != null) {
            void syncServerMessageIds(convIdRef.current);
          }
        }
      }
    },
    [answerMode, ensureConversation, isStreaming, queryClient, syncServerMessageIds],
  );

  useEffect(() => {
    if (autoPrompt && !autoSentRef.current) {
      autoSentRef.current = true;
      void send(autoPrompt, null);
    }
  }, [autoPrompt, send]);

  const pickImage = useCallback(async (useCamera: boolean) => {
    try {
      if (useCamera) {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          Alert.alert(
            "Camera access needed",
            "Please allow camera access to take a photo.",
          );
          return;
        }
      }
      const options: ImagePicker.ImagePickerOptions = {
        mediaTypes: ["images"],
        base64: true,
        quality: 0.7,
        allowsEditing: false,
      };
      const result = useCamera
        ? await ImagePicker.launchCameraAsync(options)
        : await ImagePicker.launchImageLibraryAsync(options);

      const asset = result.canceled ? null : result.assets[0];
      if (asset?.base64) {
        setAttachment({
          mediaType: asset.mimeType ?? "image/jpeg",
          data: asset.base64,
        });
      }
    } catch {
      Alert.alert("Could not add photo", "Please try again.");
    }
  }, []);

  const hasContent = input.trim().length > 0 || !!attachment;
  const canSend = hasContent && !isStreaming;
  const onPrimaryPress = useCallback(() => {
    setAttachMenuOpen(false);
    if (isStreaming) return;
    if (isListening) {
      void toggleListening();
      return;
    }
    if (hasContent) {
      send(input, attachment);
      return;
    }
    if (speechAvailable) void toggleListening();
  }, [
    isStreaming,
    isListening,
    hasContent,
    speechAvailable,
    toggleListening,
    send,
    input,
    attachment,
  ]);
  const primaryDisabled =
    isStreaming || (!isListening && !hasContent && !speechAvailable);
  const ordered = [...messages].reverse();
  const bottomInset = Platform.OS === "web" ? 16 : insets.bottom;
  const scamWatchText =
    input.trim() ||
    [...messages].reverse().find((m) => m.role === "user")?.content ||
    "";

  const composer = (
    <View
      style={[
        styles.composer,
        {
          backgroundColor: colors.background,
          borderTopColor: colors.border,
          paddingBottom: bottomInset + 10,
        },
      ]}
    >
      <View style={styles.modeRow}>
        {(["quick", "detailed"] as AnswerMode[]).map((mode) => {
          const active = answerMode === mode;
          return (
            <Pressable
              key={mode}
              onPress={() => setAnswerMode(mode)}
              style={[
                styles.modeChip,
                {
                  backgroundColor: active ? colors.primary : colors.muted,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.modeText,
                  {
                    color: active
                      ? colors.primaryForeground
                      : colors.mutedForeground,
                    fontSize: 13 * fontScale,
                  },
                ]}
              >
                {mode === "quick" ? "Quick answer" : "Step by step"}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {attachment ? (
        <View style={styles.attachmentRow}>
          <Image
            source={{
              uri: `data:${attachment.mediaType};base64,${attachment.data}`,
            }}
            style={styles.attachmentPreview}
            contentFit="cover"
          />
          <Text
            style={[
              styles.attachmentLabel,
              { color: colors.mutedForeground, fontSize: 14 * fontScale },
            ]}
          >
            Photo attached
          </Text>
          <Pressable onPress={() => setAttachment(null)} hitSlop={8}>
            <Feather name="x-circle" size={22} color={colors.mutedForeground} />
          </Pressable>
        </View>
      ) : null}

      {attachMenuOpen ? (
        <View
          style={[
            styles.attachMenu,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Pressable
            onPress={() => {
              setAttachMenuOpen(false);
              void pickImage(true);
            }}
            style={styles.attachMenuItem}
            accessibilityLabel="Take a photo"
          >
            <Feather name="camera" size={24} color={colors.primary} />
            <Text
              style={[
                styles.attachMenuText,
                { color: colors.foreground, fontSize: 16 * fontScale },
              ]}
            >
              Take a photo
            </Text>
          </Pressable>
          <View style={[styles.attachMenuDivider, { backgroundColor: colors.border }]} />
          <Pressable
            onPress={() => {
              setAttachMenuOpen(false);
              void pickImage(false);
            }}
            style={styles.attachMenuItem}
            accessibilityLabel="Choose a photo"
          >
            <Feather name="image" size={24} color={colors.primary} />
            <Text
              style={[
                styles.attachMenuText,
                { color: colors.foreground, fontSize: 16 * fontScale },
              ]}
            >
              Choose a photo
            </Text>
          </Pressable>
        </View>
      ) : null}

      <View style={styles.inputRow}>
        <Pressable
          onPress={() => setAttachMenuOpen((open) => !open)}
          style={[
            styles.iconButton,
            {
              backgroundColor: attachMenuOpen ? colors.primary : colors.muted,
            },
          ]}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel="Add a photo"
        >
          <Feather
            name={attachMenuOpen ? "x" : "plus"}
            size={24}
            color={attachMenuOpen ? colors.primaryForeground : colors.primary}
          />
        </Pressable>

        <TextInput
          value={input}
          onChangeText={setInput}
          onFocus={() => setAttachMenuOpen(false)}
          placeholder={isListening ? "Listening…" : "Type your question…"}
          placeholderTextColor={colors.mutedForeground}
          multiline
          style={[
            styles.input,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              color: colors.foreground,
              fontSize: 16 * fontScale,
              maxHeight: 120,
            },
          ]}
        />

        <Pressable
          onPress={onPrimaryPress}
          disabled={primaryDisabled}
          style={[
            styles.sendButton,
            {
              backgroundColor: isListening
                ? colors.destructive
                : primaryDisabled
                  ? colors.muted
                  : colors.primary,
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel={
            isListening
              ? "Stop listening"
              : hasContent
                ? "Send"
                : speechAvailable
                  ? "Speak your question"
                  : "Send"
          }
        >
          {isStreaming ? (
            <ActivityIndicator size="small" color={colors.primaryForeground} />
          ) : isListening ? (
            <Feather
              name="square"
              size={20}
              color={colors.destructiveForeground}
            />
          ) : hasContent ? (
            <Feather name="send" size={20} color={colors.primaryForeground} />
          ) : speechAvailable ? (
            <Feather name="mic" size={22} color={colors.primaryForeground} />
          ) : (
            <Feather name="send" size={20} color={colors.mutedForeground} />
          )}
        </Pressable>
      </View>
    </View>
  );

  const followUpFooter =
    !isStreaming && followUps.length > 0 ? (
      <View style={styles.followUps}>
        <Text
          style={[
            styles.followUpHeading,
            { color: colors.mutedForeground, fontSize: 13 * fontScale },
          ]}
        >
          You might also ask
        </Text>
        {followUps.map((q, i) => (
          <Pressable
            key={i}
            onPress={() => send(q, null)}
            style={[
              styles.followUpChip,
              { backgroundColor: colors.accent, borderColor: colors.border },
            ]}
          >
            <Text
              style={[
                styles.followUpText,
                { color: colors.accentForeground, fontSize: 15 * fontScale },
              ]}
            >
              {q}
            </Text>
            <Feather name="arrow-up-right" size={18} color={colors.primary} />
          </Pressable>
        ))}
      </View>
    ) : null;

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={headerHeight}
    >
      {messages.length === 0 ? (
        <ScrollView
          contentContainerStyle={styles.emptyScroll}
          keyboardShouldPersistTaps="handled"
        >
          <View
            style={[styles.emptyIcon, { backgroundColor: colors.accent }]}
          >
            <Feather name="message-circle" size={34} color={colors.primary} />
          </View>
          <Text
            style={[
              styles.emptyTitle,
              { color: colors.foreground, fontSize: 24 * fontScale },
            ]}
          >
            How can I help?
          </Text>
          <Text
            style={[
              styles.emptySubtitle,
              { color: colors.mutedForeground, fontSize: 16 * fontScale },
            ]}
          >
            Ask anything about your phone, computer, or apps. You can also
            attach a photo of your screen.
          </Text>
          <View style={styles.starterList}>
            {STARTER_QUESTIONS.map((q) => (
              <Pressable
                key={q}
                onPress={() => send(q, null)}
                style={[
                  styles.starterChip,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Feather
                  name="help-circle"
                  size={20}
                  color={colors.primary}
                />
                <Text
                  style={[
                    styles.starterText,
                    { color: colors.foreground, fontSize: 16 * fontScale },
                  ]}
                >
                  {q}
                </Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>
      ) : (
        <FlatList
          data={ordered}
          inverted
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <MessageBubble
              message={item}
              fontScale={fontScale}
              ttsEnabled={ttsEnabled}
              onFeedback={(serverId, rating) => void sendFeedback(serverId, rating)}
            />
          )}
          ListHeaderComponent={
            <View>
              {showTyping ? <TypingIndicator /> : null}
              {followUpFooter}
            </View>
          }
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
        />
      )}
      <ScamSafetyBanner text={scamWatchText} fontScale={fontScale} />
      {composer}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  emptyScroll: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingVertical: 32,
    gap: 8,
  },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  emptyTitle: {
    fontFamily: "Inter_700Bold",
    textAlign: "center",
  },
  emptySubtitle: {
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 24,
    marginBottom: 12,
  },
  starterList: {
    width: "100%",
    gap: 10,
  },
  starterChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
  starterText: {
    flex: 1,
    fontFamily: "Inter_500Medium",
    lineHeight: 22,
  },
  composer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    paddingTop: 10,
    gap: 10,
  },
  modeRow: {
    flexDirection: "row",
    gap: 8,
  },
  modeChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  modeText: {
    fontFamily: "Inter_600SemiBold",
  },
  attachmentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  attachmentPreview: {
    width: 44,
    height: 44,
    borderRadius: 10,
  },
  attachmentLabel: {
    flex: 1,
    fontFamily: "Inter_500Medium",
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
  },
  iconButton: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  input: {
    flex: 1,
    minHeight: 46,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingTop: Platform.OS === "ios" ? 12 : 8,
    paddingBottom: Platform.OS === "ios" ? 12 : 8,
    fontFamily: "Inter_400Regular",
  },
  sendButton: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  attachMenu: {
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 10,
    overflow: "hidden",
  },
  attachMenuItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 16,
    paddingHorizontal: 18,
  },
  attachMenuText: {
    fontFamily: "Inter_600SemiBold",
  },
  attachMenuDivider: {
    height: 1,
  },
  followUps: {
    gap: 8,
    marginVertical: 10,
  },
  followUpHeading: {
    fontFamily: "Inter_600SemiBold",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  followUpChip: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  followUpText: {
    flex: 1,
    fontFamily: "Inter_500Medium",
  },
});
