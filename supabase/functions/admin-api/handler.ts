import type { SupabaseClient } from '@supabase/supabase-js';
import { operations, type Operations } from './operations.ts';

// Every admin action goes through here. The browser says what it wants, and
// this file decides whether the person asking is allowed to have it.

const HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Content-Type': 'application/json',
};

/** Anyone signed in may record their own login and logout. The rest is for admins. */
const OPEN_TO_ALL = new Set<string>(['auth.log']);

const answer = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: HEADERS });
const refuse = (status: number, error: string) => answer({ error }, status);

/** The level is inside the token, and getUser has already checked the token itself. */
function usedSecondFactor(token: string): boolean {
  const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
  return (JSON.parse(atob(payload)) as { aal?: string }).aal === 'aal2';
}

export async function handle(request: Request, db: SupabaseClient): Promise<Response> {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: HEADERS });
  if (request.method !== 'POST') return refuse(405, 'Use POST');

  const token = request.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) return refuse(401, 'Sign in first');
  const { data: login, error: loginError } = await db.auth.getUser(token);
  if (loginError || !login.user) return refuse(401, 'Sign in first');
  const { user } = login;

  const body = (await request.json().catch(() => null)) as { action?: unknown; params?: unknown } | null;
  const action = body?.action;
  if (typeof action !== 'string' || !Object.hasOwn(operations, action)) return refuse(400, 'Unknown action');

  // The role is read from the database on every call, never from the request.
  const { data: profile } = await db.from('profiles').select('role, status').eq('id', user.id).maybeSingle();
  if (!profile || profile.status === 'suspended') return refuse(403, 'This account is not active');

  if (!OPEN_TO_ALL.has(action)) {
    if (profile.role !== 'admin') return refuse(403, 'Admins only');
    const hasSecondFactor = user.factors?.some((factor) => factor.status === 'verified');
    if (hasSecondFactor && !usedSecondFactor(token)) return refuse(403, 'Enter your two factor code first');
  }

  try {
    const run = operations[action as keyof Operations] as (ctx: unknown, params: unknown) => Promise<unknown>;
    const data = await run({ db, actorId: user.id }, body?.params ?? {});
    return answer({ data: data ?? null });
  } catch (error) {
    const message = (error as { message?: string } | null)?.message ?? 'Something went wrong';
    console.error(action, message);
    return refuse(400, message);
  }
}
