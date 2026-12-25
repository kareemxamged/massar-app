import { createClient } from '@supabase/supabase-js';
import { secretKey } from '../_shared/keys.ts';
import { handle } from './handler.ts';

const db = createClient(Deno.env.get('SUPABASE_URL')!, secretKey(), {
  auth: { autoRefreshToken: false, persistSession: false },
});

Deno.serve((request: Request) => handle(request, db));
