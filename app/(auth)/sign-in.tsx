import { useSignIn } from "@clerk/expo";
import { Link } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { AuthButton, AuthDivider, AuthField, AuthScreen, GoogleSignInButton } from "@/components/AuthForm";
import { navigateAfterAuth } from "@/lib/auth";
import { posthog } from "@/lib/posthog";

const SignIn = () => {
  const { signIn, errors, fetchStatus } = useSignIn();

  const [emailAddress, setEmailAddress] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [needsCode, setNeedsCode] = useState(false);
  const [ssoError, setSsoError] = useState<string | null>(null);

  const isFetching = fetchStatus === "fetching";
  const globalError = ssoError ?? errors.global?.[0]?.message ?? null;

  const handleSignIn = async () => {
    setSsoError(null);
    const { error } = await signIn.password({ emailAddress: emailAddress.trim(), password });
    if (error) {
      posthog?.logger.warn("sign_in_failed", { method: "password" });
      return; // Field and global errors render from `errors`.
    }

    if (signIn.status === "complete") {
      posthog?.capture("user_signed_in", { method: "password" });
      posthog?.logger.info("sign_in_succeeded", { method: "password" });
      await signIn.finalize({ navigate: navigateAfterAuth });
      return;
    }

    // New device (client trust) or second factor: confirm with a code sent to the user's email.
    if (signIn.status === "needs_client_trust" || signIn.status === "needs_second_factor") {
      const hasEmailCode = signIn.supportedSecondFactors?.some((f) => f.strategy === "email_code");
      if (hasEmailCode) {
        const { error: sendError } = await signIn.mfa.sendEmailCode();
        if (!sendError) setNeedsCode(true);
        return;
      }
    }

    setSsoError("This account needs a verification step this app doesn't support yet.");
  };

  const handleVerify = async () => {
    const { error } = await signIn.mfa.verifyEmailCode({ code: code.trim() });
    if (error) return;
    if (signIn.status === "complete") {
      posthog?.capture("user_signed_in", { method: "email_code" });
      await signIn.finalize({ navigate: navigateAfterAuth });
    }
  };

  const handleStartOver = async () => {
    await signIn.reset();
    setCode("");
    setNeedsCode(false);
  };

  if (needsCode) {
    return (
      <AuthScreen title="Check your email" subtitle={`We sent a verification code to ${emailAddress}`}>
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
          <Pressable onPress={() => signIn.mfa.sendEmailCode()} disabled={isFetching}>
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
    <AuthScreen title="Welcome back" subtitle="Sign in to continue managing your subscriptions">
      <AuthField
        label="Email"
        value={emailAddress}
        onChangeText={setEmailAddress}
        placeholder="Enter your email"
        keyboardType="email-address"
        autoComplete="email"
        textContentType="emailAddress"
        error={errors.fields.identifier?.message}
      />

      <AuthField
        label="Password"
        value={password}
        onChangeText={setPassword}
        placeholder="Enter your password"
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
        error={errors.fields.password?.message}
      />

      {globalError ? <Text className="auth-error">{globalError}</Text> : null}

      <AuthButton
        title="Sign in"
        onPress={handleSignIn}
        loading={isFetching}
        disabled={!emailAddress.trim() || !password}
      />

      <AuthDivider />
      <GoogleSignInButton onError={setSsoError} />

      <View className="auth-footer">
        <Text className="auth-footer-text">New to Recurly?</Text>
        <Link href="/(auth)/sign-up" replace>
          <Text className="auth-link">Create an account</Text>
        </Link>
      </View>
    </AuthScreen>
  );
};

export default SignIn;
