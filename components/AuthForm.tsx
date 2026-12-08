import { useSSO } from "@clerk/expo";
import Ionicons from "@expo/vector-icons/Ionicons";
import clsx from "clsx";
import { router } from "expo-router";
import { styled } from "nativewind";
import { useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";
import { SafeAreaView as RNSafeAreaView } from "react-native-safe-area-context";

import { colors } from "@/constants/theme";
import { posthog } from "@/lib/posthog";

const SafeAreaView = styled(RNSafeAreaView);

export const AuthBrand = () => (
  <View className="auth-brand" accessibilityRole="header" accessibilityLabel="Recurly, smart billing">
    <View className="auth-logo">
      <Text className="auth-logo-text">R</Text>
    </View>
    <View>
      <Text className="auth-wordmark">Recurly</Text>
      <Text className="auth-wordmark-tagline">Smart billing</Text>
    </View>
  </View>
);

type AuthScreenProps = {
  title: string;
  subtitle: string;
  children: ReactNode;
};

/** Shared auth layout: brand mark, centered heading, and the form card. */
export const AuthScreen = ({ title, subtitle, children }: AuthScreenProps) => (
  <SafeAreaView className="auth-screen">
    <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerClassName="auth-content" keyboardShouldPersistTaps="handled">
        <AuthBrand />

        <View className="auth-heading">
          <Text className="auth-title">{title}</Text>
          <Text className="auth-subtitle">{subtitle}</Text>
        </View>

        <View className="auth-card">{children}</View>
      </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>
);

type AuthFieldProps = TextInputProps & {
  label: string;
  error?: string | null;
};

export const AuthField = ({ label, error, ...inputProps }: AuthFieldProps) => (
  <View className="auth-field">
    <Text className="auth-label">{label}</Text>
    <TextInput
      className="auth-input"
      placeholderTextColor={colors.mutedForeground}
      autoCapitalize="none"
      autoCorrect={false}
      {...inputProps}
    />
    {error ? <Text className="auth-error">{error}</Text> : null}
  </View>
);

type AuthButtonProps = {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
};

export const AuthButton = ({ title, onPress, loading, disabled }: AuthButtonProps) => {
  const isDisabled = disabled || loading;
  return (
    <Pressable
      className={clsx("auth-button", isDisabled && "auth-button-disabled")}
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
    >
      {loading ? <ActivityIndicator color="#fff" /> : <Text className="auth-button-text">{title}</Text>}
    </Pressable>
  );
};

export const AuthDivider = () => (
  <View className="auth-divider">
    <View className="auth-divider-line" />
    <Text className="auth-divider-text">or</Text>
    <View className="auth-divider-line" />
  </View>
);

/**
 * Browser-based Google sign-in. Works in Expo Go, dev builds and web.
 * Clerk transfers between sign-in and sign-up automatically, so this button serves both screens.
 */
export const GoogleSignInButton = ({ onError }: { onError: (message: string | null) => void }) => {
  const { startSSOFlow } = useSSO();
  const [loading, setLoading] = useState(false);

  const handlePress = async () => {
    onError(null);
    setLoading(true);
    try {
      const { createdSessionId, setActive, authSessionResult, signIn, signUp } = await startSSOFlow({
        strategy: "oauth_google",
      });
      if (createdSessionId && setActive) {
        await setActive({ session: createdSessionId });
        posthog?.capture(signUp?.status === "complete" ? "user_signed_up" : "user_signed_in", {
          method: "google",
        });
        router.replace("/");
        return;
      }

      // The user closed the browser: nothing to show.
      if (authSessionResult?.type === "cancel" || authSessionResult?.type === "dismiss") return;

      // Signed in with Google but Clerk needs another step (e.g. second factor, missing sign-up fields)
      // that this app doesn't handle yet, or Clerk wasn't ready / the browser couldn't open.
      const needsMoreSteps =
        signIn?.status === "needs_second_factor" ||
        signIn?.status === "needs_client_trust" ||
        signUp?.status === "missing_requirements";
      onError(
        needsMoreSteps
          ? "This account needs a verification step this app doesn't support yet."
          : "Google sign-in couldn't be completed. Please try again."
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : "Google sign-in failed. Please try again.";
      onError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Pressable
      className={clsx("auth-button-secondary", loading && "auth-button-disabled")}
      onPress={handlePress}
      disabled={loading}
      accessibilityRole="button"
    >
      {loading ? (
        <ActivityIndicator color={colors.primary} />
      ) : (
        <>
          <Ionicons name="logo-google" size={20} color={colors.primary} />
          <Text className="auth-button-secondary-text">Continue with Google</Text>
        </>
      )}
    </Pressable>
  );
};
