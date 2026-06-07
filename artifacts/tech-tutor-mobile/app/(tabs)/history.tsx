import { Feather } from "@expo/vector-icons";
import {
  getListOpenaiConversationsQueryKey,
  useDeleteAllOpenaiConversations,
  useDeleteOpenaiConversation,
  useListOpenaiConversations,
  type OpenaiConversation,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import React from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ScreenHeader } from "@/components/ScreenHeader";
import { useSettings } from "@/contexts/SettingsContext";
import { useColors } from "@/hooks/useColors";
import { formatRelativeDate } from "@/lib/api";

export default function HistoryScreen() {
  const colors = useColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { fontScale } = useSettings();
  const queryClient = useQueryClient();

  const { data, isLoading, isError, refetch, isRefetching } =
    useListOpenaiConversations();
  const invalidate = () =>
    queryClient.invalidateQueries({
      queryKey: getListOpenaiConversationsQueryKey(),
    });
  const { mutate: deleteOne } = useDeleteOpenaiConversation({
    mutation: { onSuccess: invalidate },
  });
  const { mutate: deleteAll } = useDeleteAllOpenaiConversations({
    mutation: { onSuccess: invalidate },
  });

  const conversations = data ?? [];
  const bottomPad = (Platform.OS === "web" ? 84 : 60 + insets.bottom) + 16;

  const confirmDelete = (conv: OpenaiConversation) =>
    Alert.alert("Delete conversation", `Remove "${conv.title}"?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => deleteOne({ id: conv.id }),
      },
    ]);

  const confirmClearAll = () =>
    Alert.alert(
      "Clear all history",
      "This permanently deletes every conversation. This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear all",
          style: "destructive",
          onPress: () => deleteAll(),
        },
      ],
    );

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <ScreenHeader
        title="History"
        subtitle="Your past conversations"
        right={
          conversations.length > 0 ? (
            <Pressable onPress={confirmClearAll} hitSlop={8}>
              <Text
                style={[
                  styles.clearAll,
                  { color: colors.destructive, fontSize: 15 * fontScale },
                ]}
              >
                Clear all
              </Text>
            </Pressable>
          ) : undefined
        }
      />

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : isError ? (
        <View style={styles.center}>
          <Text
            style={[
              styles.message,
              { color: colors.mutedForeground, fontSize: 16 * fontScale },
            ]}
          >
            Couldn't load history. Pull down to try again.
          </Text>
        </View>
      ) : (
        <FlatList
          data={conversations}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <Pressable
              onPress={() =>
                router.push({
                  pathname: "/chat/[id]",
                  params: { id: String(item.id) },
                })
              }
              style={({ pressed }) => [
                styles.row,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <View style={[styles.rowIcon, { backgroundColor: colors.accent }]}>
                <Feather
                  name="message-circle"
                  size={20}
                  color={colors.primary}
                />
              </View>
              <View style={styles.rowBody}>
                <Text
                  style={[
                    styles.rowTitle,
                    { color: colors.foreground, fontSize: 17 * fontScale },
                  ]}
                  numberOfLines={1}
                >
                  {item.title}
                </Text>
                <Text
                  style={[
                    styles.rowDate,
                    {
                      color: colors.mutedForeground,
                      fontSize: 14 * fontScale,
                    },
                  ]}
                >
                  {formatRelativeDate(item.createdAt)}
                </Text>
              </View>
              <Pressable
                onPress={() => confirmDelete(item)}
                hitSlop={10}
                style={styles.deleteButton}
              >
                <Feather name="trash-2" size={20} color={colors.mutedForeground} />
              </Pressable>
            </Pressable>
          )}
          ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
          contentContainerStyle={[styles.list, { paddingBottom: bottomPad }]}
          onRefresh={refetch}
          refreshing={isRefetching}
          ListEmptyComponent={
            <View style={styles.empty}>
              <View
                style={[styles.emptyIcon, { backgroundColor: colors.accent }]}
              >
                <Feather name="clock" size={30} color={colors.primary} />
              </View>
              <Text
                style={[
                  styles.message,
                  { color: colors.mutedForeground, fontSize: 16 * fontScale },
                ]}
              >
                No conversations yet. Your questions will appear here.
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  list: {
    padding: 20,
    flexGrow: 1,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
  },
  clearAll: {
    fontFamily: "Inter_600SemiBold",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  rowIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  rowBody: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    fontFamily: "Inter_600SemiBold",
  },
  rowDate: {
    fontFamily: "Inter_400Regular",
  },
  deleteButton: {
    padding: 6,
  },
  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 80,
    gap: 16,
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  message: {
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 24,
    paddingHorizontal: 24,
  },
});
