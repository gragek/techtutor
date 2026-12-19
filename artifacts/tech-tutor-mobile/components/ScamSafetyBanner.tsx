import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { useColors } from "@/hooks/useColors";
import { detectScamConcern } from "@/lib/scam-detection";

type ScamSafetyBannerProps = {
  text: string;
  fontScale?: number;
};

export function ScamSafetyBanner({ text, fontScale = 1 }: ScamSafetyBannerProps) {
  const colors = useColors();
  const router = useRouter();

  if (!detectScamConcern(text)) return null;

  return (
    <View
      style={[
        styles.wrap,
        {
          backgroundColor: colors.card,
          borderColor: "#d97706",
        },
      ]}
    >
      <Feather name="alert-triangle" size={22} color="#d97706" />
      <View style={styles.textBlock}>
        <Text
          style={[
            styles.title,
            { color: colors.foreground, fontSize: 15 * fontScale },
          ]}
        >
          Take your time — scams often sound urgent
        </Text>
        <Text
          style={[
            styles.body,
            { color: colors.mutedForeground, fontSize: 14 * fontScale },
          ]}
        >
          TechTutor will never ask for passwords, gift cards, or remote access. If someone
          pressured you, pause and talk to someone you trust.
        </Text>
        <Pressable onPress={() => router.push("/legal/safety")}>
          <Text style={[styles.link, { color: colors.primary, fontSize: 14 * fontScale }]}>
            Read safety tips
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    gap: 12,
    marginHorizontal: 16,
    marginBottom: 8,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  textBlock: {
    flex: 1,
    gap: 4,
  },
  title: {
    fontFamily: "Inter_600SemiBold",
  },
  body: {
    fontFamily: "Inter_400Regular",
    lineHeight: 20,
  },
  link: {
    fontFamily: "Inter_600SemiBold",
    marginTop: 4,
  },
});
