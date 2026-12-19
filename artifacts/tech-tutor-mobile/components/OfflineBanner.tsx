import { Feather } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";

import { useOnlineStatus } from "@/hooks/useOnlineStatus";

export function OfflineBanner(props: { fontScale?: number }) {
  const online = useOnlineStatus();
  if (online) return null;

  return (
    <View style={styles.wrap} accessibilityRole="text">
      <Feather name="wifi-off" size={18} color="#ffffff" />
      <Text style={[styles.text, { fontSize: 14 * (props.fontScale ?? 1) }]}>
        You appear to be offline. Messages cannot be sent until your connection returns.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: "#d97706",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  text: {
    color: "#ffffff",
    fontFamily: "Inter_600SemiBold",
    flexShrink: 1,
    textAlign: "center",
    lineHeight: 20,
  },
});
