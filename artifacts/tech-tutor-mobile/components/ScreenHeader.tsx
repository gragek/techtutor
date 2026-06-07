import React from "react";
import { Platform, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useSettings } from "@/contexts/SettingsContext";
import { useColors } from "@/hooks/useColors";

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
}

export function ScreenHeader({ title, subtitle, right }: ScreenHeaderProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { fontScale } = useSettings();
  const topPad = Math.max(insets.top, Platform.OS === "web" ? 16 : 0);

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: topPad + 10,
          backgroundColor: colors.background,
          borderBottomColor: colors.border,
        },
      ]}
    >
      <View style={styles.row}>
        <View style={styles.titleBlock}>
          <Text
            style={[
              styles.title,
              { color: colors.foreground, fontSize: 28 * fontScale },
            ]}
            numberOfLines={1}
          >
            {title}
          </Text>
          {subtitle ? (
            <Text
              style={[
                styles.subtitle,
                { color: colors.mutedForeground, fontSize: 15 * fontScale },
              ]}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>
        {right ? <View style={styles.right}>{right}</View> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  titleBlock: {
    flex: 1,
  },
  title: {
    fontFamily: "Inter_700Bold",
  },
  subtitle: {
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
  right: {
    flexShrink: 0,
  },
});
