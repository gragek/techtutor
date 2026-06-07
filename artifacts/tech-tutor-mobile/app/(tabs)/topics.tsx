import { useListFaqTopics } from "@workspace/api-client-react";
import { useRouter } from "expo-router";
import React from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ScreenHeader } from "@/components/ScreenHeader";
import { TopicCard } from "@/components/TopicCard";
import { useSettings } from "@/contexts/SettingsContext";
import { useColors } from "@/hooks/useColors";

export default function TopicsScreen() {
  const colors = useColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { fontScale } = useSettings();
  const { data, isLoading, isError, refetch, isRefetching } =
    useListFaqTopics();

  const topics = data ?? [];
  const bottomPad = (Platform.OS === "web" ? 84 : 60 + insets.bottom) + 16;

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <ScreenHeader
        title="Guides"
        subtitle="Step-by-step help for common tasks"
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
            Couldn't load guides. Pull down to try again.
          </Text>
        </View>
      ) : (
        <FlatList
          data={topics}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <TopicCard
              topic={item}
              onPress={() =>
                router.push({
                  pathname: "/topic/[id]",
                  params: { id: String(item.id) },
                })
              }
            />
          )}
          ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: bottomPad },
          ]}
          onRefresh={refetch}
          refreshing={isRefetching}
          ListEmptyComponent={
            <Text
              style={[
                styles.message,
                { color: colors.mutedForeground, fontSize: 16 * fontScale },
              ]}
            >
              No guides available yet.
            </Text>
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
  },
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
