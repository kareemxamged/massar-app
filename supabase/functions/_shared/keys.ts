// The new secret key first, then the old service role key while it still works.
// Both are handed to the function by Supabase and never leave the server.
export function secretKey(): string {
  const keys = Deno.env.get('SUPABASE_SECRET_KEYS');
  const current = keys ? (JSON.parse(keys) as Record<string, string>).default : undefined;
  const key = current ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!key) throw new Error('No secret key is set for this function');
  return key;
}
