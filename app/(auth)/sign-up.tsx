import { useSignUp } from "@clerk/expo";
import { Link } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { AuthButton, AuthDivider, AuthField, AuthScreen, GoogleSignInButton } from "@/components/AuthForm";
import { navigateAfterAuth } from "@/lib/auth";
import { posthog } from "@/lib/posthog";

// Matches the instance's password policy (Clerk Dashboard → User & authentication → Password).
const MIN_PASSWORD_LENGTH = 15;

const SignUp = () => {
  const { signUp, errors, fetchStatus } = useSignUp();

  const [emailAddress, setEmailAddress] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [ssoError, setSsoError] = useState<string | null>(null);

  const isFetching = fetchStatus === "fetching";
  const globalError = ssoError ?? errors.global?.[0]?.message ?? null;
  const needsEmailCode =
    signUp.status === "missing_requirements" && signUp.unverifiedFields.includes("email_address");

  const handleSignUp = async () => {
    setSsoError(null);
    const { error } = await signUp.password({ emailAddress: emailAddress.trim(), password });
    if (error) return; // Field and global errors render from `errors`.

    if (signUp.status === "complete") {
      posthog?.capture("user_signed_up", { method: "password" });
      await signUp.finalize({ navigate: navigateAfterAuth });
      return;
    }
    await signUp.verifications.sendEmailCode();
  };

  const handleVerify = async () => {
    const { error } = await signUp.verifications.verifyEmailCode({ code: code.trim() });
    if (error) return;
    if (signUp.status === "complete") {
      posthog?.capture("user_signed_up", { method: "password" });
      await signUp.finalize({ navigate: navigateAfterAuth });
    }
  };

  const handleStartOver = async () => {
    await signUp.reset();
    setCode("");
  };

  if (needsEmailCode) {
    return (
      <AuthScreen title="Verify your email" subtitle={`We sent a verification code to ${emailAddress}`}>
        <AuthField
          label="Verification code"
          value={code}
          onChangeText={setCode}
          placeholder="Enter the 6-digit code"
          keyboardType="number-pad"
          autoComplete="one-time-code"
          textContentType="oneTimeCode"
          error={errors.fields.code?.message}
        />

        {globalError ? <Text className="auth-error">{globalError}</Text> : null}

        <AuthButton title="Verify" onPress={handleVerify} loading={isFetching} disabled={!code.trim()} />

        <View className="auth-footer">
          <Pressable onPress={() => signUp.verifications.sendEmailCode()} disabled={isFetching}>
            <Text className="auth-link">Resend code</Text>
          </Pressable>
          <Text className="auth-footer-text">·</Text>
          <Pressable onPress={handleStartOver}>
            <Text className="auth-link">Start over</Text>
          </Pressable>
        </View>
      </AuthScreen>
    );
  }

  return (
    <AuthScreen title="Create your account" subtitle="Track every subscription and never miss a renewal">
      <AuthField
        label="Email"
        value={emailAddress}
        onChangeText={setEmailAddress}
        placeholder="Enter your email"
        keyboardType="email-address"
        autoComplete="email"
        textContentType="emailAddress"
        error={errors.fields.emailAddress?.message}
      />

      <AuthField
        label="Password"
        value={password}
        onChangeText={setPassword}
        placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        error={errors.fields.password?.message}
      />

      {globalError ? <Text className="auth-error">{globalError}</Text> : null}

      <AuthButton
        title="Create account"
        onPress={handleSignUp}
        loading={isFetching}
        disabled={!emailAddress.trim() || password.length < MIN_PASSWORD_LENGTH}
      />

      <AuthDivider />
      <GoogleSignInButton onError={setSsoError} />

      {/* Wrapped so the empty captcha view doesn't add an extra gap at the bottom of the card. */}
      <View>
        <View className="auth-footer">
          <Text className="auth-footer-text">Already have an account?</Text>
          <Link href="/(auth)/sign-in" replace>
            <Text className="auth-link">Sign in</Text>
          </Link>
        </View>

        {/* Bot-protection mount point (used on Expo web; harmless on native). */}
        <View nativeID="clerk-captcha" />
      </View>
    </AuthScreen>
  );
};

export default SignUp;
