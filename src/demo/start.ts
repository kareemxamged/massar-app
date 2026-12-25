import { createClient, type Session, type User } from '@supabase/supabase-js';
import { answerRest, json, type DemoRequest } from './rest';
import { demoRole, setDemoClient, type DemoRole } from './session';
import { tables } from './tables';
import { PEOPLE } from './data';
import { inCurrentLanguage, t2 } from './text';

// The app keeps its normal client and its normal code. Only the address behind
// it changes: every request is answered here, inside the page.

// ".invalid" is reserved and can never exist, so a request that slipped past
// this file would fail instead of reaching a real server.
const DEMO_URL = 'https://demo.invalid';

const NOT_IN_DEMO = t2('هذه الخطوة مغلقة في النسخة التجريبية.', 'This step is turned off in the demo.');

const turnedOff = (status = 403) => {
  const message = inCurrentLanguage(NOT_IN_DEMO);
  return json({ message, msg: message, error: message, code: 'demo' }, status);
};

function demoUser(role: DemoRole): User {
  const person = PEOPLE[role];
  return {
    id: person.id,
    aud: 'authenticated',
    role: 'authenticated',
    email: person.email,
    app_metadata: { provider: 'email' },
    user_metadata: {},
    factors: [],
    created_at: new Date().toISOString(),
  };
}

function demoSession(role: DemoRole): Session {
  const part = (value: object) => btoa(JSON.stringify(value)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  const lifetime = 7 * 24 * 60 * 60;
  const expires_at = Math.floor(Date.now() / 1000) + lifetime;
  const claims = { sub: PEOPLE[role].id, role: 'authenticated', aal: 'aal1', amr: [], exp: expires_at };
  return {
    // Unsigned on purpose: it opens nothing outside this page.
    access_token: `${part({ alg: 'none', typ: 'JWT' })}.${part(claims)}.${part({ demo: true })}`,
    refresh_token: 'demo',
    token_type: 'bearer',
    expires_in: lifetime,
    expires_at,
    user: demoUser(role),
  };
}

function answerAuth(request: DemoRequest, role: DemoRole): Response {
  const { path, method, body } = request;
  if (path === 'user' && method === 'GET') return json(demoUser(role));
  if (path === 'user' && method === 'PUT') {
    return (body as { password?: string }).password ? turnedOff(422) : json(demoUser(role));
  }
  if (path === 'logout') return new Response(null, { status: 204 });
  if (path === 'token' && request.params.get('grant_type') === 'refresh_token') return json(demoSession(role));
  return turnedOff();
}

async function answerFunction(request: DemoRequest, role: DemoRole): Promise<Response> {
  if (import.meta.env.DEV && role === 'admin' && request.path === 'admin-api') {
    const { answerAdmin } = await import('./admin');
    return answerAdmin(request.body);
  }
  // Login and logout are logged on the real site. In the demo there is nothing to log.
  if (request.path === 'admin-api') return json({ data: null });
  return turnedOff();
}

async function answer(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const source = input instanceof Request ? new Request(input, init) : null;
  const url = new URL(source?.url ?? input.toString());
  const [, area, , ...rest] = url.pathname.split('/');
  const text = source ? await source.text() : init?.body;
  let body: unknown = null;
  if (typeof text === 'string' && text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = text;
    }
  }
  const request: DemoRequest = {
    method: (source?.method ?? init?.method ?? 'GET').toUpperCase(),
    path: rest.join('/'),
    params: url.searchParams,
    headers: new Headers(source?.headers ?? init?.headers),
    body,
  };
  const role = demoRole() ?? 'student';

  if (area === 'rest') return answerRest(request);
  if (area === 'auth') return answerAuth(request, role);
  if (area === 'functions') return answerFunction(request, role);
  return turnedOff();
}

/** Nothing pushes updates in the demo, so channels accept listeners and stay quiet. */
function quietChannel() {
  const channel = {
    on: () => channel,
    subscribe: () => channel,
    unsubscribe: () => Promise.resolve('ok'),
  };
  return channel;
}

export function startDemo(role: DemoRole) {
  const memory = new Map([['demo', JSON.stringify(demoSession(role))]]);
  const client = createClient(DEMO_URL, 'demo', {
    global: { fetch: answer },
    auth: {
      storageKey: 'demo',
      autoRefreshToken: false,
      detectSessionInUrl: false,
      storage: {
        getItem: (key) => memory.get(key) ?? null,
        setItem: (key, value) => void memory.set(key, value),
        removeItem: (key) => void memory.delete(key),
      },
    },
  });
  client.channel = quietChannel as unknown as typeof client.channel;
  client.removeChannel = () => Promise.resolve('ok');
  setDemoClient(client);

  // Second lock on the same door: code that calls fetch by itself is answered
  // here too. Only this site's own files may still travel.
  const realFetch = window.fetch.bind(window);
  window.fetch = (input, init) => {
    const url = new URL(input instanceof Request ? input.url : input.toString(), window.location.href);
    const own = url.origin === window.location.origin || url.protocol === 'blob:' || url.protocol === 'data:';
    return own ? realFetch(input, init) : answer(input instanceof Request ? input : url, init);
  };

  if (import.meta.env.DEV) Object.assign(window, { demoTables: tables });
}
