import type { SupabaseClient } from '@supabase/supabase-js';
import { operations, type Operations } from '../../supabase/functions/admin-api/operations.ts';
import { PEOPLE } from './data';
import { json } from './rest';
import { getDemoClient } from './session';

/** Runs the server's own admin code on the demo data. Development only. */
export async function answerAdmin(body: unknown): Promise<Response> {
  const { action, params } = body as { action: keyof Operations; params: unknown };
  const run = operations[action] as (ctx: { db: SupabaseClient; actorId: string }, params: unknown) => Promise<unknown>;
  try {
    const data = await run({ db: getDemoClient() as SupabaseClient, actorId: PEOPLE.admin.id }, params);
    return json({ data: data ?? null });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : 'Something went wrong' }, 400);
  }
}
