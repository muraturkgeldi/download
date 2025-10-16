import * as Sentry from "@sentry/node";
export function initSentry(){
  if (!process.env.SENTRY_DSN) return;
  Sentry.init({ dsn: process.env.SENTRY_DSN, tracesSampleRate: 0.1 });
}
export function withSentry<T>(fn:any){ 
    return async (...args: any[])=>{ 
        try { 
            return await fn(...args); 
        } catch(e) { 
            Sentry.captureException(e); 
            throw e; 
        } 
    };
}
