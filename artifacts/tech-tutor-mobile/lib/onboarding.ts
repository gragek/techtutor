import AsyncStorage from "@react-native-async-storage/async-storage";

const ONBOARDING_KEY = "techtutor.onboarding.v1";

export async function isOnboardingComplete(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(ONBOARDING_KEY)) === "done";
  } catch {
    return false;
  }
}

export async function completeOnboarding(): Promise<void> {
  await AsyncStorage.setItem(ONBOARDING_KEY, "done");
}
