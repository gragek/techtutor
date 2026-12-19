import { Feather } from "@expo/vector-icons";
import { useQueryClient } from "@tanstack/react-query";
import {
  getGetAuthMeQueryKey,
  getListOpenaiConversationsQueryKey,
  useGetAuthMe,
  useLogoutAuth,
  useRequestAuthCode,
  useVerifyAuthCode,
} from "@workspace/api-client-react";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { useColors } from "@/hooks/useColors";

export function AccountSignIn(props: { fontScale?: number }) {
  const colors = useColors();
  const fontScale = props.fontScale ?? 1;
  const queryClient = useQueryClient();
  const { data: me, isLoading } = useGetAuthMe();
  const requestCode = useRequestAuthCode();
  const verifyCode = useVerifyAuthCode();
  const logout = useLogoutAuth();

  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [devHint, setDevHint] = useState<string | null>(null);

  const invalidateAuth = async () => {
    await queryClient.invalidateQueries({ queryKey: getGetAuthMeQueryKey() });
    await queryClient.invalidateQueries({
      queryKey: getListOpenaiConversationsQueryKey(),
    });
  };

  const handleRequestCode = async () => {
    const trimmed = email.trim().toLowerCase();
    if (!trimmed) return;
    try {
      const res = await requestCode.mutateAsync({ data: { email: trimmed } });
      setStep("code");
      setDevHint(res.devCode ?? null);
      Alert.alert(
        "Check your email",
        res.devCode ? `Development code: ${res.devCode}` : res.message,
      );
    } catch (e) {
      Alert.alert(
        "Could not send code",
        e instanceof Error ? e.message : "Try again.",
      );
    }
  };

  const handleVerify = async () => {
    try {
      await verifyCode.mutateAsync({
        data: { email: email.trim().toLowerCase(), code: code.trim() },
      });
      setStep("email");
      setCode("");
      setDevHint(null);
      await invalidateAuth();
      Alert.alert("Signed in", "Your chats on this device are now saved to your account.");
    } catch (e) {
      Alert.alert(
        "Sign-in failed",
        e instanceof Error ? e.message : "Check the code and try again.",
      );
    }
  };

  const handleLogout = async () => {
    try {
      await logout.mutateAsync();
      await invalidateAuth();
      Alert.alert("Signed out");
    } catch {
      Alert.alert("Could not sign out");
    }
  };

  if (isLoading) {
    return (
      <View style={styles.row}>
        <ActivityIndicator color={colors.primary} />
        <Text style={[styles.help, { color: colors.mutedForeground, fontSize: 14 * fontScale }]}>
          Loading account…
        </Text>
      </View>
    );
  }

  if (me?.user) {
    return (
      <View style={styles.block}>
        <Text style={[styles.body, { color: colors.foreground, fontSize: 16 * fontScale }]}>
          Signed in as <Text style={styles.bold}>{me.user.email}</Text>
        </Text>
        <Text style={[styles.help, { color: colors.mutedForeground, fontSize: 14 * fontScale }]}>
          Conversation history syncs when you sign in with the same email on other devices.
        </Text>
        <Pressable
          onPress={() => void handleLogout()}
          style={[styles.outlineBtn, { borderColor: colors.border }]}
        >
          <Feather name="log-out" size={18} color={colors.foreground} />
          <Text style={[styles.outlineText, { color: colors.foreground, fontSize: 16 * fontScale }]}>
            Sign out
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.block}>
      <Text style={[styles.help, { color: colors.mutedForeground, fontSize: 14 * fontScale }]}>
        Sign in with your email to keep chat history when you switch devices. No password — we send a
        short code.
      </Text>
      {step === "email" ? (
        <>
          <TextInput
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            placeholder="you@example.com"
            placeholderTextColor={colors.mutedForeground}
            style={[
              styles.input,
              {
                color: colors.foreground,
                borderColor: colors.border,
                backgroundColor: colors.background,
                fontSize: 16 * fontScale,
              },
            ]}
          />
          <Pressable
            onPress={() => void handleRequestCode()}
            disabled={requestCode.isPending || !email.trim()}
            style={[
              styles.primaryBtn,
              {
                backgroundColor: colors.primary,
                opacity: requestCode.isPending || !email.trim() ? 0.6 : 1,
              },
            ]}
          >
            {requestCode.isPending ? (
              <ActivityIndicator color={colors.primaryForeground} />
            ) : (
              <>
                <Feather name="mail" size={18} color={colors.primaryForeground} />
                <Text
                  style={[
                    styles.primaryText,
                    { color: colors.primaryForeground, fontSize: 16 * fontScale },
                  ]}
                >
                  Send sign-in code
                </Text>
              </>
            )}
          </Pressable>
        </>
      ) : (
        <>
          {devHint ? (
            <Text style={[styles.devHint, { fontSize: 13 * fontScale }]}>
              Development code: {devHint}
            </Text>
          ) : null}
          <TextInput
            value={code}
            onChangeText={setCode}
            keyboardType="number-pad"
            autoComplete="one-time-code"
            placeholder="6-digit code"
            placeholderTextColor={colors.mutedForeground}
            style={[
              styles.input,
              {
                color: colors.foreground,
                borderColor: colors.border,
                backgroundColor: colors.background,
                fontSize: 18 * fontScale,
                letterSpacing: 4,
              },
            ]}
          />
          <View style={styles.rowButtons}>
            <Pressable
              onPress={() => void handleVerify()}
              disabled={verifyCode.isPending || code.trim().length < 4}
              style={[
                styles.primaryBtn,
                styles.flexBtn,
                {
                  backgroundColor: colors.primary,
                  opacity: verifyCode.isPending || code.trim().length < 4 ? 0.6 : 1,
                },
              ]}
            >
              {verifyCode.isPending ? (
                <ActivityIndicator color={colors.primaryForeground} />
              ) : (
                <Text
                  style={[
                    styles.primaryText,
                    { color: colors.primaryForeground, fontSize: 16 * fontScale },
                  ]}
                >
                  Verify & sign in
                </Text>
              )}
            </Pressable>
            <Pressable onPress={() => setStep("email")} style={styles.backBtn}>
              <Text style={{ color: colors.primary, fontSize: 15 * fontScale }}>Back</Text>
            </Pressable>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    gap: 12,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  body: {
    fontFamily: "Inter_400Regular",
    lineHeight: 22,
  },
  bold: {
    fontFamily: "Inter_600SemiBold",
  },
  help: {
    fontFamily: "Inter_400Regular",
    lineHeight: 21,
  },
  input: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontFamily: "Inter_400Regular",
  },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 14,
    paddingVertical: 14,
  },
  primaryText: {
    fontFamily: "Inter_600SemiBold",
  },
  outlineBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignSelf: "flex-start",
  },
  outlineText: {
    fontFamily: "Inter_600SemiBold",
  },
  rowButtons: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  flexBtn: {
    flex: 1,
  },
  backBtn: {
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  devHint: {
    fontFamily: "Inter_500Medium",
    color: "#b45309",
  },
});
