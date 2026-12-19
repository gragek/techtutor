import { Alert, Linking, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useCreateBillingCheckout, useGetAuthMe, useGetBillingPlan } from "@workspace/api-client-react";

import { useColors } from "@/hooks/useColors";

export function PlanUsageCard(props: { fontScale: number }) {
  const colors = useColors();
  const { data: me, isLoading } = useGetAuthMe();
  const { data: pricing } = useGetBillingPlan();
  const checkout = useCreateBillingCheckout();

  const openUpgrade = async () => {
    if (!me?.user) {
      Alert.alert(
        "Sign in on the web",
        "Open TechTutor in your browser, sign in with email under Settings, then upgrade to Plus.",
      );
      return;
    }
    if (!me.billingConfigured) {
      Alert.alert(
        "Coming soon",
        "Subscriptions are not available on this server yet.",
      );
      return;
    }
    try {
      const res = await checkout.mutateAsync();
      if (Platform.OS === "web" && typeof window !== "undefined") {
        window.location.href = res.url;
        return;
      }
      await Linking.openURL(res.url);
    } catch (e) {
      Alert.alert(
        "Could not start checkout",
        e instanceof Error ? e.message : "Try again later.",
      );
    }
  };

  if (isLoading) {
    return (
      <Text style={[styles.help, { color: colors.mutedForeground, fontSize: 14 * props.fontScale }]}>
        Loading plan…
      </Text>
    );
  }

  if (me?.isPremium) {
    return (
      <View style={styles.block}>
        <Text style={[styles.title, { color: colors.foreground, fontSize: 17 * props.fontScale }]}>
          TechTutor Plus
        </Text>
        <Text style={[styles.help, { color: colors.mutedForeground, fontSize: 14 * props.fontScale }]}>
          Unlimited questions and read-aloud on your account.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.block}>
      <Text style={[styles.title, { color: colors.foreground, fontSize: 17 * props.fontScale }]}>
        Free plan
      </Text>
      {me?.usage ? (
        <Text style={[styles.help, { color: colors.mutedForeground, fontSize: 14 * props.fontScale }]}>
          {me.usage.aiMessagesUsed} / {me.usage.aiMessagesLimit} questions today ·{" "}
          {me.usage.ttsUsed} / {me.usage.ttsLimit} read-aloud today
        </Text>
      ) : null}
      <Pressable
        onPress={() => void openUpgrade()}
        style={[styles.button, { backgroundColor: colors.primary }]}
      >
        <Text style={[styles.buttonText, { color: colors.primaryForeground, fontSize: 16 * props.fontScale }]}>
          {me?.billingConfigured
            ? pricing?.formatted
              ? `Upgrade — ${pricing.formatted}`
              : "Upgrade to Plus"
            : "Plus coming soon"}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    gap: 10,
  },
  title: {
    fontFamily: "Inter_600SemiBold",
  },
  help: {
    fontFamily: "Inter_400Regular",
    lineHeight: 21,
  },
  button: {
    marginTop: 4,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
  },
  buttonText: {
    fontFamily: "Inter_600SemiBold",
  },
});
