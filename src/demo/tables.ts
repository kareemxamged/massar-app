import { demoRole, DEMO_DATA_KEY } from './session';
import { buildDemoData, PEOPLE } from './data';

export type Row = Record<string, unknown>;
export type Tables = Record<string, Row[]>;

/** column -> table it points to, the same links the real database has. */
export const LINKS: Record<string, Record<string, string>> = {
  student_profiles: { id: 'profiles', major_id: 'majors', level_id: 'academic_levels' },
  teacher_profiles: { id: 'profiles' },
  courses: { teacher_id: 'profiles', reviewed_by: 'profiles' },
  course_materials: { course_id: 'courses', reviewed_by: 'profiles' },
  enrollments: { course_id: 'courses', student_id: 'profiles' },
  exams: { teacher_id: 'profiles', course_id: 'courses', reviewed_by: 'profiles' },
  questions: { exam_id: 'exams' },
  submissions: { exam_id: 'exams', student_id: 'profiles' },
  question_bank: { teacher_id: 'profiles', course_id: 'courses' },
  notifications: { sender_id: 'profiles', target_id: 'profiles' },
  notification_recipients: { notification_id: 'notifications', student_id: 'profiles' },
  audit_logs: { admin_id: 'profiles' },
  content_reports: { reporter_id: 'profiles', course_id: 'courses' },
};

/** Tables that hold one row per profile, so a join returns an object and not a list. */
export const ONE_TO_ONE = new Set(['student_profiles', 'teacher_profiles']);

const NUMBERED = new Set([
  'majors', 'academic_levels', 'specialties', 'courses', 'course_materials', 'exams', 'questions', 'announcements',
]);

const DEFAULTS: Record<string, () => Row> = {
  courses: () => ({ approval_status: 'pending', visibility: 'active' }),
  course_materials: () => ({ approval_status: 'pending' }),
  enrollments: () => ({ enrolled_at: new Date().toISOString(), status: 'enrolled', enrollment_type: 'individual' }),
  exams: () => ({ approval_status: 'pending', is_published: false, teacher_id: PEOPLE.teacher.id }),
  notification_recipients: () => ({ is_read: false, read_at: null }),
  content_reports: () => ({ status: 'open' }),
};

const DAY = 24 * 60 * 60 * 1000;

interface Saved {
  savedAt: number;
  tables: Tables;
}

let savedAt = Date.now();

function load(): Tables {
  try {
    const saved = JSON.parse(sessionStorage.getItem(DEMO_DATA_KEY) ?? 'null') as Saved | null;
    // Every date is relative to when the demo opened, so an old copy is thrown away.
    if (saved && Date.now() - saved.savedAt < DAY / 2) {
      savedAt = saved.savedAt;
      return saved.tables;
    }
  } catch {
    // Unreadable copy: start again from the first data.
  }
  return buildDemoData();
}

export const tables: Tables = load();
save();

/** Kept across a refresh, so the exam clock and the answers survive one. */
export function save() {
  try {
    sessionStorage.setItem(DEMO_DATA_KEY, JSON.stringify({ savedAt, tables } satisfies Saved));
  } catch {
    // Storage is full or blocked: the demo still works until the page is refreshed.
  }
}

/** The part of the row level security rules that a visitor would notice. */
export function visibleRows(table: string): Row[] {
  const rows = tables[table] ?? [];
  const role = demoRole();
  if (role === 'student') {
    const me = PEOPLE.student.id;
    if (table === 'submissions' || table === 'enrollments' || table === 'notification_recipients') {
      return rows.filter((r) => r.student_id === me);
    }
    if (table === 'exams') return rows.filter((r) => r.approval_status === 'approved' && r.is_published);
    if (table === 'question_bank' || table === 'audit_logs') return [];
  }
  if (role === 'teacher') {
    const me = PEOPLE.teacher.id;
    if (table === 'submissions') {
      const mine = new Set((tables.exams ?? []).filter((e) => e.teacher_id === me).map((e) => e.id));
      return rows.filter((r) => mine.has(r.exam_id));
    }
    if (table === 'audit_logs') return [];
  }
  return rows;
}

export function addRow(table: string, values: Row): Row {
  tables[table] ??= [];
  const rows = tables[table];
  const now = new Date().toISOString();
  const id = NUMBERED.has(table)
    ? rows.reduce((max, r) => Math.max(max, Number(r.id) || 0), 0) + 1
    : crypto.randomUUID();
  const row: Row = { id, created_at: now, updated_at: now, ...DEFAULTS[table]?.(), ...values };
  rows.push(row);
  return row;
}

/** Deletes rows and whatever hangs from them, the way the foreign keys do. */
export function removeRows(table: string, gone: Row[]) {
  if (gone.length === 0) return;
  const set = new Set(gone);
  tables[table] = (tables[table] ?? []).filter((r) => !set.has(r));
  const ids = new Set(gone.map((r) => r.id));
  for (const [child, links] of Object.entries(LINKS)) {
    for (const [column, parent] of Object.entries(links)) {
      if (parent !== table || column === 'reviewed_by') continue;
      removeRows(child, (tables[child] ?? []).filter((r) => ids.has(r[column])));
    }
  }
}
