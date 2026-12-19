import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useGetSiteMeta } from "@workspace/api-client-react";
import React from "react";
import {
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ScreenHeader } from "@/components/ScreenHeader";
import { AccountSignIn } from "@/components/AccountSignIn";
import { PlanUsageCard } from "@/components/PlanUsageCard";
import {
  FONT_SIZE_LABELS,
  useSettings,
  type FontSize,
} from "@/contexts/SettingsContext";
import { useColors } from "@/hooks/useColors";

const FONT_OPTIONS: FontSize[] = ["standard", "large", "xlarge"];

export default function SettingsScreen() {
  const colors = useColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data: siteMeta } = useGetSiteMeta();
  const { fontSize, fontScale, ttsEnabled, setFontSize, setTtsEnabled } =
    useSettings();

  const bottomPad = (Platform.OS === "web" ? 84 : 60 + insets.bottom) + 16;

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <ScreenHeader title="Settings" subtitle="Make TechTutor your own" />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: bottomPad }]}
      >
        <Text
          style={[
            styles.sectionLabel,
            { color: colors.mutedForeground, fontSize: 13 * fontScale },
          ]}
        >
          TEXT SIZE
        </Text>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          {FONT_OPTIONS.map((option, i) => {
            const active = fontSize === option;
            return (
              <Pressable
                key={option}
                onPress={() => setFontSize(option)}
                style={[
                  styles.optionRow,
                  i > 0 && {
                    borderTopWidth: StyleSheet.hairlineWidth,
                    borderTopColor: colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.optionText,
                    {
                      color: colors.foreground,
                      fontSize:
                        (option === "standard"
                          ? 16
                          : option === "large"
                            ? 18
                            : 21),
                    },
                  ]}
                >
                  {FONT_SIZE_LABELS[option]}
                </Text>
                {active ? (
                  <Feather name="check" size={22} color={colors.primary} />
                ) : null}
              </Pressable>
            );
          })}
        </View>

        <Text
          style={[
            styles.sectionLabel,
            { color: colors.mutedForeground, fontSize: 13 * fontScale },
          ]}
        >
          READING ALOUD
        </Text>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <View style={styles.switchRow}>
            <View style={styles.switchTextBlock}>
              <Text
                style={[
                  styles.optionText,
                  { color: colors.foreground, fontSize: 17 * fontScale },
                ]}
              >
                Read aloud button
              </Text>
              <Text
                style={[
                  styles.helpText,
                  {
                    color: colors.mutedForeground,
                    fontSize: 14 * fontScale,
                  },
                ]}
              >
                Show a button to hear answers spoken aloud.
              </Text>
            </View>
            <Switch
              value={ttsEnabled}
              onValueChange={setTtsEnabled}
              trackColor={{ false: colors.muted, true: colors.primary }}
              thumbColor="#ffffff"
            />
          </View>
        </View>

        <Text
          style={[
            styles.sectionLabel,
            { color: colors.mutedForeground, fontSize: 13 * fontScale },
          ]}
        >
          YOUR ACCOUNT
        </Text>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <View style={styles.aboutRow}>
            <AccountSignIn fontScale={fontScale} />
          </View>
        </View>

        <Text
          style={[
            styles.sectionLabel,
            { color: colors.mutedForeground, fontSize: 13 * fontScale },
          ]}
        >
          YOUR PLAN
        </Text>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <View style={styles.aboutRow}>
            <PlanUsageCard fontScale={fontScale} />
          </View>
        </View>

        <Text
          style={[
            styles.sectionLabel,
            { color: colors.mutedForeground, fontSize: 13 * fontScale },
          ]}
        >
          TRUST &amp; HELP
        </Text>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          {[
            { label: "Privacy", href: "/legal/privacy" as const },
            { label: "Terms", href: "/legal/terms" as const },
            { label: "Safety tips", href: "/legal/safety" as const },
          ].map((row, i) => (
            <Pressable
              key={row.href}
              onPress={() => router.push(row.href)}
              style={[
                styles.optionRow,
                i > 0 && {
                  borderTopWidth: StyleSheet.hairlineWidth,
                  borderTopColor: colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.optionText,
                  { color: colors.foreground, fontSize: 16 * fontScale },
                ]}
              >
                {row.label}
              </Text>
              <Feather name="chevron-right" size={20} color={colors.mutedForeground} />
            </Pressable>
          ))}
          {siteMeta?.supportEmail ? (
            <Pressable
              onPress={() => void Linking.openURL(`mailto:${siteMeta.supportEmail}`)}
              style={[
                styles.optionRow,
                {
                  borderTopWidth: StyleSheet.hairlineWidth,
                  borderTopColor: colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.optionText,
                  { color: colors.foreground, fontSize: 16 * fontScale },
                ]}
              >
                Contact support
              </Text>
              <Feather name="mail" size={20} color={colors.primary} />
            </Pressable>
          ) : null}
        </View>

        <Text
          style={[
            styles.sectionLabel,
            { color: colors.mutedForeground, fontSize: 13 * fontScale },
          ]}
        >
          ABOUT
        </Text>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <View style={styles.aboutRow}>
            <Text
              style={[
                styles.optionText,
                { color: colors.foreground, fontSize: 16 * fontScale },
              ]}
            >
              TechTutor
            </Text>
            <Text
              style={[
                styles.helpText,
                { color: colors.mutedForeground, fontSize: 14 * fontScale },
              ]}
            >
              Your patient companion for everyday technology questions.
            </Text>
          </View>
        </View>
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
    gap: 10,
  },
  sectionLabel: {
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.6,
    marginTop: 10,
    marginBottom: 2,
    marginLeft: 4,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
  },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
  optionText: {
    fontFamily: "Inter_600SemiBold",
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
  switchTextBlock: {
    flex: 1,
    gap: 3,
  },
  helpText: {
    fontFamily: "Inter_400Regular",
    lineHeight: 20,
  },
  aboutRow: {
    paddingHorizontal: 18,
    paddingVertical: 16,
    gap: 4,
  },
});
