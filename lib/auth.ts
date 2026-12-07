import type { SetActiveNavigate } from "@clerk/expo/types";
import { router, type Href } from "expo-router";

/**
 * Passed to `signIn.finalize()` / `signUp.finalize()` once an auth attempt is complete.
 * Sends the user into the app (or to a pending session task, if Clerk requires one).
 */
export const navigateAfterAuth: SetActiveNavigate = ({ session, decorateUrl }) => {
  if (session?.currentTask) {
    // No session tasks are enabled for this instance yet (e.g. forced MFA setup, org selection).
    // If you enable one, route to its screen here instead of home.
    // https://clerk.com/docs/guides/development/custom-flows/authentication/session-tasks
    console.warn("Pending Clerk session task:", session.currentTask.key);
    return;
  }

  const url = decorateUrl("/");
  if (url.startsWith("http")) {
    // Expo web: Clerk may return an absolute URL that needs a full navigation.
    window.location.href = url;
  } else {
    router.replace(url as Href);
  }
};
