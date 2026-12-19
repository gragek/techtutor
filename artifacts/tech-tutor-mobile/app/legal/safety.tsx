import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ScreenHeader } from "@/components/ScreenHeader";
import { useSettings } from "@/contexts/SettingsContext";
import { useColors } from "@/hooks/useColors";

export default function SafetyScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { fontScale } = useSettings();

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <ScreenHeader title="Safety" />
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
          TechTutor uses AI to suggest steps. It cannot see your screen or control your device.{"\n\n"}
          We will never ask for your password, bank codes, or gift cards. Real companies do not
          demand payment in gift cards.{"\n\n"}
          If a message feels urgent or frightening, pause. Call a family member, friend, or local
          library for help before sending money or installing remote-access software.{"\n\n"}
          For billing or account questions, contact support from Settings when available.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 20 },
  body: { fontFamily: "Inter_400Regular" },
});
