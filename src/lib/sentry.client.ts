import * as Sentry from "@sentry/nextjs";

if (process.env.NEXT_PUBLIC_SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
    environment: process.env.NODE_ENV,
    tracesSampleRate: 0.1,
    replaysSessionSampleRate: 0.05,
    replaysOnErrorSampleRate: 1.0,
    ignoreErrors: [
      "ResizeObserver loop limit exceeded",
      "Non-Error promise rejection",
      "Network Error",
      "Quota exceeded", // Added from user request
    ],
    beforeSend(event) {
      if (event.message?.includes("Network request failed")) return null;
      if (event.message?.includes("Quota exceeded")) return null;
      // Gürültü azalt: kullanıcı iptal/ratelimit olaylarını düş
      const msg = (event.exception?.values?.[0]?.value || "").toString();
      if (/rate[- ]?limit|user aborted|AbortError/i.test(msg)) return null;
      return event;
    },
  });
}

export function tagUser(u?:{uid?:string; role?:string}){
  if (u?.uid) Sentry.setUser({ id: u.uid });
  else Sentry.setUser(null);
  if (u?.role) Sentry.setTag("role", u.role);
  else Sentry.setTag("role", "");
}
