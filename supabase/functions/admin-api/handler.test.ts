import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { SupabaseClient } from '@supabase/supabase-js';
import { handle } from './handler.ts';

// Who gets through the door, and who does not. Run with: npm test

interface Person {
  role: string;
  status?: string;
  twoFactor?: boolean;
}

const PEOPLE: Record<string, Person> = {
  admin: { role: 'admin' },
  careful: { role: 'admin', twoFactor: true },
  fired: { role: 'admin', status: 'suspended' },
  teacher: { role: 'teacher' },
  student: { role: 'student' },
};

const token = (name: string, aal = 'aal1') => `head.${btoa(JSON.stringify({ sub: name, aal }))}.sign`;

/** A database that knows the people above and remembers what was written to it. */
function fakeDb() {
  const written: { table: string; kind: string; values: Record<string, unknown> }[] = [];
  const db = {
    auth: {
      getUser: async (given: string) => {
        const name = Object.keys(PEOPLE).find((person) => given === token(person) || given === token(person, 'aal2'));
        if (!name) return { data: { user: null }, error: { message: 'bad token' } };
        return { data: { user: { id: name, factors: PEOPLE[name].twoFactor ? [{ status: 'verified' }] : [] } }, error: null };
      },
      admin: { updateUserById: async () => ({ data: {}, error: null }) },
    },
    from: (table: string) => {
      let id = '';
      const query = {
        select: () => query,
        eq: (_column: string, value: string) => ((id = value), query),
        maybeSingle: async () => {
          const person = PEOPLE[id];
          return { data: person ? { role: person.role, status: person.status ?? 'active' } : null, error: null };
        },
        single: async () => ({ data: { id: 1, title: 'A title', teacher_id: 'teacher' }, error: null }),
        update: (values: Record<string, unknown>) => (written.push({ table, kind: 'update', values }), query),
        insert: (values: Record<string, unknown>) => (written.push({ table, kind: 'insert', values }), query),
        then: (done: (result: object) => void) => done({ data: null, error: null }),
      };
      return query;
    },
  };
  return { db: db as unknown as SupabaseClient, written };
}

async function ask(authorization: string | null, body: unknown, method = 'POST') {
  const { db, written } = fakeDb();
  const request = new Request('https://example.test/admin-api', {
    method,
    headers: authorization ? { Authorization: `Bearer ${authorization}` } : {},
    body: method === 'POST' ? JSON.stringify(body) : undefined,
  });
  const response = await handle(request, db);
  return { status: response.status, written };
}

const suspend = { action: 'users.setStatus', params: { userId: 'someone', status: 'suspended' } };

test('no login, or a token nobody issued', async () => {
  assert.equal((await ask(null, suspend)).status, 401);
  assert.equal((await ask('made.up.token', suspend)).status, 401);
});

for (const name of ['student', 'teacher', 'fired']) {
  test(`${name} is refused and nothing is written`, async () => {
    const { status, written } = await ask(token(name), suspend);
    assert.equal(status, 403);
    assert.deepEqual(written, []);
  });
}

test('an admin with two factor login needs the second factor', async () => {
  assert.equal((await ask(token('careful'), suspend)).status, 403);
  assert.equal((await ask(token('careful', 'aal2'), suspend)).status, 200);
});

test('an admin gets through, and the log carries the name from the token', async () => {
  const { status, written } = await ask(token('admin'), { ...suspend, params: { ...suspend.params, actorId: 'student', admin_id: 'student' } });
  assert.equal(status, 200);
  assert.equal(written.find((row) => row.table === 'audit_logs')?.values.admin_id, 'admin');
});

test('approving a course is written in the log', async () => {
  const { status, written } = await ask(token('admin'), { action: 'content.decide', params: { kind: 'course', id: 6, decision: 'approved' } });
  assert.equal(status, 200);
  const line = written.find((row) => row.table === 'audit_logs')?.values;
  assert.equal(line?.action_type, 'approve_course');
  assert.equal(line?.admin_id, 'admin');
  assert.equal(line?.entity_id, '6');
});

test('columns outside the list are dropped', async () => {
  const { written } = await ask(token('admin'), {
    action: 'users.update',
    params: { userId: 'someone', values: { full_name: 'New name', role: 'admin', email: 'x@example.test' } },
  });
  const profile = written.find((row) => row.table === 'profiles')!.values;
  assert.deepEqual(Object.keys(profile).sort(), ['full_name', 'updated_at']);
});

test('an admin cannot lock their own account', async () => {
  const { status, written } = await ask(token('admin'), { action: 'users.setStatus', params: { userId: 'admin', status: 'suspended' } });
  assert.equal(status, 400);
  assert.deepEqual(written, []);
});

test('only the listed actions exist', async () => {
  for (const action of ['toString', 'constructor', '__proto__', 'users.drop', 7, undefined]) {
    assert.equal((await ask(token('admin'), { action })).status, 400);
  }
  assert.equal((await ask(token('admin'), null, 'GET')).status, 405);
});

test('a student may only log their own login', async () => {
  const { status, written } = await ask(token('student'), { action: 'auth.log', params: { event: 'login' } });
  assert.equal(status, 200);
  assert.equal(written[0].values.admin_id, 'student');
  assert.equal((await ask(token('student'), { action: 'auth.log', params: { event: 'delete_user' } })).status, 400);
});
