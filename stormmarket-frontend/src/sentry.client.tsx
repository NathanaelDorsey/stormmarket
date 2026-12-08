// Sentry client-side instrumentation.
// Imported as the FIRST import in main.tsx (before App) so the SDK
// initializes before any other code can throw.
import * as Sentry from "@sentry/react";

Sentry.init({
  dsn: import.meta.env.VITE_SENTRY_DSN,
  enabled: Boolean(import.meta.env.VITE_SENTRY_DSN),
  integrations: [
    // Automatic instrumentation for React Router v7
    Sentry.reactRouterV7BrowserTracingIntegration(),
    // Session Replay
    Sentry.replayIntegration(),
    // User Feedback Widget
    Sentry.feedbackIntegration({
      colorScheme: "system",
    }),
  ],
  // 100% of traces locally so verification errors are visible.
  // Reduce in production.
  tracesSampleRate: 1.0,
  tracePropagationTargets: [/^\//],
  // Capture replays for 10% of all sessions, plus 100% of sessions with an error.
  replaysSessionSampleRate: 0.1,
  replaysOnErrorSampleRate: 1.0,
});
