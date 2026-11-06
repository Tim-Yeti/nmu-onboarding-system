export function isGoogleAuthConfigured(env: Record<string, string | undefined>) {
  return [env.AUTH_GOOGLE_ID, env.AUTH_GOOGLE_SECRET, env.AUTH_SECRET].every(
    value => Boolean(value?.trim()),
  );
}
