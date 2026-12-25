import { FunctionsHttpError } from '@supabase/supabase-js';
import { supabase } from './supabase';
import type { Operations } from '../../supabase/functions/admin-api/operations.ts';

type Action = keyof Operations;
type Params<A extends Action> = Parameters<Operations[A]>[1];
type Result<A extends Action> = Awaited<ReturnType<Operations[A]>>;

/**
 * Asks the server to do something only an admin may do. The browser sends the
 * login it already has, and the server checks it before touching anything.
 */
export async function callAdmin<A extends Action>(action: A, params: Params<A>): Promise<Result<A>> {
  const { data, error } = await supabase.functions.invoke('admin-api', { body: { action, params } });
  if (error instanceof FunctionsHttpError) {
    const answer = (await error.context.json().catch(() => null)) as { error?: string } | null;
    throw new Error(answer?.error ?? error.message);
  }
  if (error) throw error;
  return data.data as Result<A>;
}
