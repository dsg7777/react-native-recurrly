import { ClerkProvider, useUser } from '@clerk/expo';
import { tokenCache } from '@clerk/expo/token-cache';
import "@/global.css";
import { useFonts } from "expo-font";
import { SplashScreen, Stack, useGlobalSearchParams, usePathname } from "expo-router";
import { useEffect, useRef } from "react";
import { PostHogProvider } from "posthog-react-native";
import { posthog } from "@/lib/posthog";

const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY ?? "";

if (!publishableKey) {
  throw new Error("Missing EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY. Add your key to .env.\nRun: 1) clerk auth login  2) clerk link  3) clerk env pull — then restart the dev server.");
}

SplashScreen.preventAutoHideAsync();

// Identifies the Clerk user in PostHog once they are signed in (email, SSO or sign-up all land here)
// and resets PostHog when they sign out. The distinct id is Clerk's stable user id; email and name
// are person properties, never event properties.
function PostHogIdentity() {
  const { isLoaded, isSignedIn, user } = useUser();
  const identifiedId = useRef<string | null>(null);
  const userId = isSignedIn ? user?.id : undefined;
  const email = user?.primaryEmailAddress?.emailAddress;
  const name = user?.fullName;

  useEffect(() => {
    if (!posthog || !isLoaded) return;
    if (userId) {
      if (identifiedId.current === userId) return;
      identifiedId.current = userId;
      posthog.identify(userId, {
        ...(email ? { email } : {}),
        ...(name ? { name } : {}),
      });
    } else if (identifiedId.current) {
      identifiedId.current = null;
      posthog.reset();
    }
  }, [isLoaded, userId, email, name]);

  return null;
}

// Manual screen tracking for expo-router: one $screen event per route change.
function PostHogScreenTracking() {
  const pathname = usePathname();
  const params = useGlobalSearchParams();

  useEffect(() => {
    if (!posthog) return;
    posthog.screen(pathname, params);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  return null;
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    'sans-regular': require('../assets/fonts/PlusJakartaSans-Regular.ttf'),
    'sans-bold': require('../assets/fonts/PlusJakartaSans-Bold.ttf'),
    'sans-medium': require('../assets/fonts/PlusJakartaSans-Medium.ttf'),
    'sans-semibold': require('../assets/fonts/PlusJakartaSans-SemiBold.ttf'),
    'sans-extrabold': require('../assets/fonts/PlusJakartaSans-ExtraBold.ttf'),
    'sans-light': require('../assets/fonts/PlusJakartaSans-Light.ttf'),
  })

  useEffect(() => {
    if(fontsLoaded) {
      SplashScreen.hideAsync()
    }
  }, [fontsLoaded])

 if (!fontsLoaded) return null;

  const appTree = (
    <>
      <PostHogIdentity />
      <PostHogScreenTracking />
      <Stack screenOptions={{ headerShown: false }} />
    </>
  );

  return (
    <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}>
      {posthog ? <PostHogProvider client={posthog}>{appTree}</PostHogProvider> : appTree}
    </ClerkProvider>
  );
}
