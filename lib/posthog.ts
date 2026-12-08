import PostHog from 'posthog-react-native';
import Constants from 'expo-constants';

// Read the project token optionally from app.config.js extras; never construct PostHog
// with a placeholder token when POSTHOG_PROJECT_TOKEN is unset.
const rawProjectToken = Constants.expoConfig?.extra?.posthogProjectToken as string | undefined;
const token = rawProjectToken?.trim() || undefined;
const rawHost = Constants.expoConfig?.extra?.posthogHost as string | undefined;
const host = rawHost?.trim() || 'https://us.i.posthog.com';

if (!token && __DEV__) {
  console.error(
    'POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once POSTHOG_PROJECT_TOKEN is configured'
  );
}

/**
 * PostHog client instance. Null when POSTHOG_PROJECT_TOKEN is unset.
 * Import it directly (`import { posthog } from '@/lib/posthog'`) or use `usePostHog()` inside components.
 *
 * @see https://posthog.com/docs/libraries/react-native
 */
export const posthog: PostHog | null = token
  ? new PostHog(token, {
      host,
      captureAppLifecycleEvents: true,
      // SDK-native log capture: only lines emitted via `posthog.logger.*` are exported.
      // Existing console output is not routed to PostHog.
      logs: {
        serviceName: 'recurry',
        environment: __DEV__ ? 'development' : 'production',
        serviceVersion: Constants.expoConfig?.version,
      },
      // Global error handling: uncaught JS exceptions, unhandled promise rejections and
      // console.error output (which includes React render errors caught by expo-router's
      // route error boundaries) are sent to PostHog as $exception events.
      errorTracking: {
        autocapture: {
          uncaughtExceptions: true,
          unhandledRejections: true,
          console: ['error'],
        },
      },
    })
  : null;

if (posthog && __DEV__) {
  posthog.debug(true);
}

posthog?.logger.info('app_started');
