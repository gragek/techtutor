import { useRouter } from "expo-router";
import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ScreenHeader } from "@/components/ScreenHeader";
import { useSettings } from "@/contexts/SettingsContext";
import { useColors } from "@/hooks/useColors";

export default function TermsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { fontScale } = useSettings();
  const router = useRouter();

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <ScreenHeader title="Terms" />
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
          TechTutor offers step-by-step technology guidance. It does not replace professional IT
          support, medical advice, or emergency services.{"\n\n"}
          You are responsible for actions you take on your devices. Do not share passwords,
          one-time codes, or banking details in chat.{"\n\n"}
          Answers are generated automatically and may be incomplete or outdated. Free plans include
          daily limits; TechTutor Plus removes those limits when billing is configured.
        </Text>
        <Pressable onPress={() => router.push("/legal/privacy")} style={styles.linkWrap}>
          <Text style={styles.link}>Privacy policy</Text>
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
  },
});
