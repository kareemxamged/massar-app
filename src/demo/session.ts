import type { SupabaseClient } from '@supabase/supabase-js';

// The demo runs in one browser tab. The chosen role sits in sessionStorage, so
// it ends with the tab and never mixes with a real login in another tab.

export type DemoRole = 'student' | 'teacher' | 'admin';

const ROLE_KEY = 'massar_demo_role';
export const DEMO_DATA_KEY = 'massar_demo_data';
const PROFILE_KEY = 'user_profile';

const HOME: Record<DemoRole, string> = {
  student: '/student/dashboard',
  teacher: '/teacher/dashboard',
  admin: '/admin/dashboard',
};

let role: DemoRole | null = null;
let client: SupabaseClient | null = null;

function isAllowed(value: string | null | undefined): value is DemoRole {
  if (value === 'student' || value === 'teacher') return true;
  // The admin panel is shown to visitors as pictures only. Its demo exists in
  // development so those pictures can be taken on invented data.
  return import.meta.env.DEV && value === 'admin';
}

function clear() {
  for (const key of [ROLE_KEY, DEMO_DATA_KEY, PROFILE_KEY]) sessionStorage.removeItem(key);
}

/** Reads /demo/student, /demo/teacher and /demo/exit. Runs once, before the app loads. */
export function openDemoSession(): DemoRole | null {
  const target = window.location.pathname.match(/^\/demo\/([a-z]+)\/?$/)?.[1];

  if (target === 'exit') {
    clear();
    window.history.replaceState(null, '', '/');
  } else if (isAllowed(target)) {
    if (sessionStorage.getItem(ROLE_KEY) !== target) sessionStorage.removeItem(PROFILE_KEY);
    sessionStorage.setItem(ROLE_KEY, target);
    window.history.replaceState(null, '', HOME[target]);
  } else if (target) {
    window.history.replaceState(null, '', '/');
  }

  const saved = sessionStorage.getItem(ROLE_KEY);
  role = isAllowed(saved) ? saved : null;
  return role;
}

export const demoRole = () => role;
export const isDemo = () => role !== null;

export function leaveDemo() {
  window.location.assign('/demo/exit');
}

export function setDemoClient(next: SupabaseClient) {
  client = next;
}

export const getDemoClient = () => client;

/** A demo profile must never be read back as a real login, so it stays in the tab. */
export const profileStorage = (): Storage => (isDemo() ? sessionStorage : localStorage);
