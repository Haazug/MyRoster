export const PUSH_ENV = [
  'NEXT_PUBLIC_SUPABASE_URL',
  'SUPABASE_SERVICE_ROLE_KEY',
  'WEB_PUSH_VAPID_PUBLIC_KEY',
  'WEB_PUSH_VAPID_PRIVATE_KEY',
  'WEB_PUSH_VAPID_SUBJECT',
  'PUSH_CRON_SECRET',
] as const

export function cleanEnv(value?: string) {
  return (value || '').trim().replace(/^(['"])(.*)\1$/, '$2').trim()
}

export function missingPushEnv(env: Record<string, string | undefined>) {
  return PUSH_ENV.filter((name) => !cleanEnv(env[name]))
}
