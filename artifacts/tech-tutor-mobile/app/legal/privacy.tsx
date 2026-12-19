import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ScreenHeader } from "@/components/ScreenHeader";
import { useSettings } from "@/contexts/SettingsContext";
import { useColors } from "@/hooks/useColors";

export default function PrivacyScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { fontScale } = useSettings();
  const router = useRouter();

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <ScreenHeader title="Privacy" />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 24 },
        ]}
      >
        <Text
          style={[
            styles.body,
            { color: colors.mutedForeground, fontSize: 16 * fontScale, lineHeight: 24 * fontScale },
          ]}
        >
          Questions and answers in Ask are saved on the server so you can reopen them from History.
          When you sign in with email, chats are linked to your account. Preferences such as text size
          stay on your device unless you choose to share context with the tutor.
        </Text>
        <Pressable onPress={() => router.push("/legal/terms")} style={styles.linkWrap}>
          <Text style={styles.link}>Read terms of use</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 20 },
  body: { fontFamily: "Inter_400Regular" },
  linkWrap: { marginTop: 16 },
  link: {
    fontFamily: "Inter_600SemiBold",
    color: "#2563eb",
    marginTop: 12,
  },
});
