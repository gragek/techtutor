import { Feather } from "@expo/vector-icons";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import type { FaqTopic } from "@workspace/api-client-react";

import { useSettings } from "@/contexts/SettingsContext";
import { useColors } from "@/hooks/useColors";

const ICON_MAP: Record<string, keyof typeof Feather.glyphMap> = {
  wifi: "wifi",
  internet: "wifi",
  network: "wifi",
  email: "mail",
  mail: "mail",
  video: "video",
  zoom: "video",
  facetime: "video",
  call: "video",
  print: "printer",
  printer: "printer",
  phone: "smartphone",
  mobile: "smartphone",
  iphone: "smartphone",
  android: "smartphone",
  photo: "image",
  photos: "image",
  picture: "image",
  camera: "camera",
  security: "shield",
  privacy: "shield",
  password: "lock",
  wallet: "credit-card",
  payment: "credit-card",
  apple: "credit-card",
  message: "message-circle",
  text: "message-circle",
  texting: "message-circle",
  update: "download-cloud",
  download: "download-cloud",
  app: "grid",
  apps: "grid",
  browser: "globe",
  web: "globe",
  search: "search",
  settings: "settings",
  storage: "hard-drive",
  battery: "battery-charging",
  bluetooth: "bluetooth",
  map: "map-pin",
  maps: "map-pin",
  calendar: "calendar",
};

function iconFor(topic: FaqTopic): keyof typeof Feather.glyphMap {
  const haystack =
    `${topic.icon ?? ""} ${topic.category} ${topic.title}`.toLowerCase();
  for (const key of Object.keys(ICON_MAP)) {
    if (haystack.includes(key)) return ICON_MAP[key];
  }
  return "help-circle";
}

interface TopicCardProps {
  topic: FaqTopic;
  onPress: () => void;
}

export function TopicCard({ topic, onPress }: TopicCardProps) {
  const colors = useColors();
  const { fontScale } = useSettings();

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          opacity: pressed ? 0.85 : 1,
        },
      ]}
    >
      <View style={[styles.iconBadge, { backgroundColor: colors.accent }]}>
        <Feather name={iconFor(topic)} size={24} color={colors.primary} />
      </View>
      <View style={styles.body}>
        <Text
          style={[
            styles.title,
            { color: colors.foreground, fontSize: 18 * fontScale },
          ]}
        >
          {topic.title}
        </Text>
        <Text
          style={[
            styles.description,
            { color: colors.mutedForeground, fontSize: 15 * fontScale },
          ]}
          numberOfLines={2}
        >
          {topic.description}
        </Text>
      </View>
      <Feather name="chevron-right" size={22} color={colors.mutedForeground} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
  },
  iconBadge: {
    width: 52,
    height: 52,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  body: {
    flex: 1,
    gap: 3,
  },
  title: {
    fontFamily: "Inter_600SemiBold",
  },
  description: {
    fontFamily: "Inter_400Regular",
    lineHeight: 21,
  },
});
