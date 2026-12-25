import type { SupabaseClient } from '@supabase/supabase-js';

// What an admin can do. Each action names the columns it may write, so a
// request cannot slip in a column that the action was not made for.

export interface Context {
  db: SupabaseClient;
  /** The signed in person, taken from their token. */
  actorId: string;
}

type Approval = 'pending' | 'approved' | 'rejected';
type Values = Record<string, unknown>;

const PAGE_SIZE = 25;
const DAY = 24 * 60 * 60 * 1000;
const now = () => new Date().toISOString();

/** Gives the data, or throws the database's own message. */
function take<R extends { data: unknown; error: { message: string } | null }>(result: R): NonNullable<R['data']> {
  if (result.error) throw new Error(result.error.message);
  return result.data as NonNullable<R['data']>;
}

const only = (values: Values, columns: readonly string[]): Values =>
  Object.fromEntries(Object.entries(values).filter(([key, value]) => columns.includes(key) && value !== undefined));

const PROFILE_COLUMNS = ['full_name', 'mobile', 'date_of_birth'] as const;
const STUDENT_COLUMNS = ['major_id', 'level_id', 'student_code'] as const;
const TEACHER_COLUMNS = ['department', 'specialization', 'headline', 'bio', 'academic_degree', 'years_experience'] as const;
const SETTINGS_COLUMNS = [
  'site_name', 'site_logo_url', 'favicon_url', 'maintenance_mode', 'maintenance_message', 'contact_email', 'support_phone',
  'social_links', 'enable_student_chat', 'show_exam_results_immediately', 'broadcast_message',
] as const;

/** A failed log line must not undo the action it describes. */
async function log({ db, actorId }: Context, action: string, entity: string, entityId: string, before: Values | null, after: Values | null) {
  const { error } = await db.from('audit_logs').insert({
    admin_id: actorId, action_type: action, entity_affected: entity, entity_id: entityId, old_data: before, new_data: after,
  });
  if (error) console.error('audit log:', error.message);
}

// ─── Reviewing courses, exams and material ───────────────────────────────────

/** Tells the teacher. The text is a translation key, so each reader sees their own language. */
async function tellTeacher(
  { db, actorId }: Context, teacherId: string | null, kind: 'course' | 'exam' | 'material', contentTitle: string, decision: Approval, notes?: string,
) {
  if (!teacherId) return;
  const key = `notifications.system.${kind}${decision === 'approved' ? 'Approved' : 'Rejected'}`;
  const params = decision === 'approved' ? { contentTitle } : { contentTitle, notes: notes ?? '' };
  const { data, error } = await db
    .from('notifications')
    .insert({
      sender_id: actorId, target_type: 'individual', target_id: teacherId,
      title: JSON.stringify({ key: `${key}Title`, params: { contentTitle } }),
      message: JSON.stringify({ key: `${key}Msg`, params }),
    })
    .select('id')
    .single();
  if (error) {
    console.error('notification:', error.message);
    return;
  }
  await db.from('notification_recipients').insert({ notification_id: data.id, student_id: teacherId });
}

const TABLES = { course: 'courses', exam: 'exams', material: 'course_materials' } as const;

/** Exams also open or close for students, and courses keep the time they changed. */
function extraFor(kind: keyof typeof TABLES, decision: Approval): Values {
  if (kind === 'exam') return { is_published: decision === 'approved' };
  if (kind === 'course') return { updated_at: now() };
  return {};
}

async function decide(ctx: Context, kind: keyof typeof TABLES, id: number, decision: Approval, notes?: string) {
  const { db, actorId } = ctx;
  const back = decision === 'pending';
  take(
    await db
      .from(TABLES[kind])
      .update({
        approval_status: decision,
        review_notes: back ? null : (notes ?? null),
        reviewed_by: back ? null : actorId,
        reviewed_at: back ? null : now(),
        ...extraFor(kind, decision),
      })
      .eq('id', id),
  );
  const verb = { approved: 'approve', rejected: 'reject', pending: 'update' }[decision];
  await log(ctx, `${verb}_${kind}`, TABLES[kind], String(id), null, { approval_status: decision, review_notes: back ? null : (notes ?? null) });
  if (back) return;

  if (kind === 'material') {
    const { data } = await db.from('course_materials').select('title, course_id').eq('id', id).single();
    if (!data?.course_id) return;
    const { data: course } = await db.from('courses').select('teacher_id').eq('id', data.course_id).single();
    await tellTeacher(ctx, course?.teacher_id ?? null, kind, data.title ?? 'Material', decision, notes);
    return;
  }
  const { data } = await db.from(TABLES[kind]).select('teacher_id, title').eq('id', id).single();
  if (data) await tellTeacher(ctx, data.teacher_id, kind, data.title, decision, notes);
}

function countBy(rows: { course_id: number }[] | null): Record<number, number> {
  const counts: Record<number, number> = {};
  for (const row of rows ?? []) counts[row.course_id] = (counts[row.course_id] ?? 0) + 1;
  return counts;
}

const COURSE_COLUMNS = `
  id, code, title, description, department, semester, credits, visibility, approval_status, review_notes,
  reviewed_by, reviewed_at, created_at, updated_at, teacher_id,
  teacher:profiles!courses_teacher_id_fkey(full_name, email),
  reviewer:profiles!courses_reviewed_by_fkey(full_name, email)
`;

// ─── The numbers on the first page ───────────────────────────────────────────

/** One point per day for the last 30 days, including the days when nobody joined. */
function perDay(dates: string[]): { day: string; users: number }[] {
  const counts = new Map<string, number>();
  for (const date of dates) counts.set(date.slice(0, 10), (counts.get(date.slice(0, 10)) ?? 0) + 1);
  return Array.from({ length: 30 }, (_, i) => {
    const day = new Date(Date.now() - (29 - i) * DAY);
    return {
      day: day.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      users: counts.get(day.toISOString().slice(0, 10)) ?? 0,
    };
  });
}

function perDepartment(departments: (string | null)[]): { name: string; value: number }[] {
  const counts = new Map<string, number>();
  for (const department of departments) {
    const name = department?.trim() || 'Uncategorised';
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1]).map(([name, value]) => ({ name, value }));
}

// ─── The list ────────────────────────────────────────────────────────────────

export const operations = {
  'auth.log': async (ctx: Context, p: { event: 'login' | 'logout' }) => {
    if (p.event !== 'login' && p.event !== 'logout') throw new Error('Unknown event');
    await log(ctx, p.event, 'auth', ctx.actorId, null, null);
  },

  // Accounts

  'users.create': async (
    ctx: Context,
    p: { email: string; password: string; role: 'admin' | 'teacher' | 'student'; profile: Values; student?: Values; teacher?: Values },
  ) => {
    const { db } = ctx;
    if (!['admin', 'teacher', 'student'].includes(p.role)) throw new Error('Unknown role');
    const { user } = take(
      await db.auth.admin.createUser({
        email: p.email,
        password: p.password,
        email_confirm: true,
        user_metadata: { full_name: p.profile.full_name },
        // Only the server can write app_metadata, so the role is safe to keep here.
        app_metadata: { role: p.role },
      }),
    );
    const id = user!.id;
    take(await db.from('profiles').update({ ...only(p.profile, PROFILE_COLUMNS), role: p.role }).eq('id', id));
    if (p.role === 'student') take(await db.from('student_profiles').upsert({ id, ...only(p.student ?? {}, STUDENT_COLUMNS) }, { onConflict: 'id' }));
    if (p.role === 'teacher') take(await db.from('teacher_profiles').upsert({ id, ...only(p.teacher ?? {}, TEACHER_COLUMNS) }, { onConflict: 'id' }));
    await log(ctx, 'create_user', 'profiles', id, null, { id, email: p.email, full_name: p.profile.full_name, role: p.role });
    return { id, created_at: user!.created_at, updated_at: user!.updated_at ?? user!.created_at };
  },

  'users.setStatus': async (ctx: Context, p: { userId: string; status: 'active' | 'suspended' | 'inactive' }) => {
    if (p.userId === ctx.actorId) throw new Error('You cannot change the status of your own account');
    take(await ctx.db.from('profiles').update({ status: p.status, updated_at: now() }).eq('id', p.userId));
    // Also stop the login itself. 876000 hours is about a hundred years.
    take(await ctx.db.auth.admin.updateUserById(p.userId, { ban_duration: p.status === 'suspended' ? '876000h' : 'none' }));
    await log(ctx, p.status === 'suspended' ? 'suspend_user' : 'update_user', 'profiles', p.userId, null, { status: p.status });
  },

  'users.update': async (ctx: Context, p: { userId: string; values: Values }) => {
    const values = only(p.values, PROFILE_COLUMNS);
    take(await ctx.db.from('profiles').update({ ...values, updated_at: now() }).eq('id', p.userId));
    await log(ctx, 'update_user', 'profiles', p.userId, null, values);
  },

  'users.updateStudent': async ({ db }: Context, p: { userId: string; values: Values }) => {
    take(await db.from('student_profiles').upsert({ id: p.userId, ...only(p.values, STUDENT_COLUMNS), updated_at: now() }, { onConflict: 'id' }));
  },

  'users.updateTeacher': async ({ db }: Context, p: { userId: string; values: Values }) => {
    take(await db.from('teacher_profiles').upsert({ id: p.userId, ...only(p.values, TEACHER_COLUMNS), updated_at: now() }, { onConflict: 'id' }));
  },

  'users.remove': async (ctx: Context, p: { userId: string }) => {
    if (p.userId === ctx.actorId) throw new Error('You cannot delete your own account');
    const { data: before } = await ctx.db.from('profiles').select('id, email, full_name, role, status').eq('id', p.userId).maybeSingle();
    take(await ctx.db.from('profiles').delete().eq('id', p.userId));
    await log(ctx, 'delete_user', 'profiles', p.userId, before, null);
  },

  'users.lastSignIn': async ({ db }: Context, p: { userId: string }) => {
    const { user } = take(await db.auth.admin.getUserById(p.userId));
    return { last_sign_in_at: user?.last_sign_in_at ?? null };
  },

  // Content review

  'courses.list': async ({ db }: Context, p: { status?: Approval }) => {
    let query = db.from('courses').select(COURSE_COLUMNS).order('created_at', { ascending: false });
    if (p.status) query = query.eq('approval_status', p.status);
    const courses = take(await query);
    const ids = courses.length ? courses.map((course) => course.id as number) : [0];
    const [materials, exams] = await Promise.all([
      db.from('course_materials').select('course_id').in('course_id', ids),
      db.from('exams').select('course_id').in('course_id', ids),
    ]);
    const [materialCount, examCount] = [countBy(materials.data), countBy(exams.data)];
    return courses.map((course) => ({
      ...course,
      materials_count: materialCount[course.id as number] ?? 0,
      exams_count: examCount[course.id as number] ?? 0,
    }));
  },

  'courses.details': async ({ db }: Context, p: { courseId: number }) => {
    const course = take(await db.from('courses').select(COURSE_COLUMNS).eq('id', p.courseId).single());
    const [materials, exams] = await Promise.all([
      db.from('course_materials').select('id, title, type, url, week').eq('course_id', p.courseId),
      db.from('exams').select('id, title, status, total_questions, duration_minutes').eq('course_id', p.courseId),
    ]);
    return {
      ...course,
      materials: materials.data ?? [],
      exams: exams.data ?? [],
      materials_count: materials.data?.length ?? 0,
      exams_count: exams.data?.length ?? 0,
    };
  },

  'exams.list': async ({ db }: Context, p: { status?: Approval }) => {
    let query = db
      .from('exams')
      .select(`
        id, title, subject, description, duration_minutes, total_questions, total_marks, approval_status, review_notes,
        reviewed_by, reviewed_at, is_published, created_at, teacher_id, course_id,
        teacher:profiles!exams_teacher_id_fkey(full_name, email),
        course:courses!exams_course_id_fkey(title, code),
        reviewer:profiles!exams_reviewed_by_fkey(full_name, email)
      `)
      .order('created_at', { ascending: false });
    if (p.status) query = query.eq('approval_status', p.status);
    return take(await query);
  },

  'materials.list': async ({ db }: Context, p: { status?: Approval }) => {
    let query = db
      .from('course_materials')
      .select(`
        id, title, type, url, week, approval_status, review_notes, reviewed_by, reviewed_at, created_at, course_id,
        course:courses!course_materials_course_id_fkey(title, code, teacher_id,
          teacher:profiles!courses_teacher_id_fkey(full_name, email)
        ),
        reviewer:profiles!course_materials_reviewed_by_fkey(full_name, email)
      `)
      .order('created_at', { ascending: false });
    if (p.status) query = query.eq('approval_status', p.status);
    return take(await query);
  },

  'content.decide': async (ctx: Context, p: { kind: 'course' | 'exam' | 'material'; id: number; decision: Approval; notes?: string }) => {
    if (!Object.keys(TABLES).includes(p.kind) || !['pending', 'approved', 'rejected'].includes(p.decision)) throw new Error('Unknown decision');
    await decide(ctx, p.kind, p.id, p.decision, p.notes);
  },

  'reports.list': async ({ db }: Context, p: { status?: 'open' | 'resolved' }) => {
    let query = db
      .from('content_reports')
      .select(`
        id, reporter_id, course_id, reason, status, created_at,
        reporter:profiles!content_reports_reporter_id_fkey(full_name, email),
        course:courses!content_reports_course_id_fkey(title, code)
      `)
      .order('created_at', { ascending: false });
    if (p.status) query = query.eq('status', p.status);
    return take(await query);
  },

  'reports.resolve': async ({ db }: Context, p: { reportId: string }) => {
    take(await db.from('content_reports').update({ status: 'resolved' }).eq('id', p.reportId));
  },

  'reports.create': async ({ db, actorId }: Context, p: { courseId: number; reason: string }) => {
    take(await db.from('content_reports').insert({ reporter_id: actorId, course_id: p.courseId, reason: p.reason }));
  },

  // Specialties and academic levels

  'specialties.list': async ({ db }: Context, _p: object) => take(await db.from('specialties').select('*').order('name')),

  'specialties.create': async ({ db }: Context, p: { name: string; code: string | null; description: string | null }) =>
    take(await db.from('specialties').insert({ name: p.name, code: p.code, description: p.description }).select().single()),

  'specialties.update': async ({ db }: Context, p: { id: number; name: string; code: string | null; description: string | null }) => {
    take(await db.from('specialties').update({ name: p.name, code: p.code, description: p.description, updated_at: now() }).eq('id', p.id));
  },

  'specialties.remove': async ({ db }: Context, p: { id: number }) => {
    take(await db.from('specialties').delete().eq('id', p.id));
  },

  'levels.list': async ({ db }: Context, _p: object) =>
    take(await db.from('academic_levels').select('id, name, code, display_order').order('display_order')),

  'levels.create': async ({ db }: Context, p: { name: string; code: string | null; display_order: number }) =>
    take(await db.from('academic_levels').insert({ name: p.name, code: p.code, display_order: p.display_order }).select().single()),

  'levels.update': async ({ db }: Context, p: { id: number; name: string; code: string | null; display_order: number }) => {
    take(await db.from('academic_levels').update({ name: p.name, code: p.code, display_order: p.display_order }).eq('id', p.id));
  },

  'levels.remove': async ({ db }: Context, p: { id: number }) => {
    take(await db.from('academic_levels').delete().eq('id', p.id));
  },

  // The log

  'audit.list': async ({ db }: Context, p: { page: number; actionType?: string; dateFrom?: string; dateTo?: string }) => {
    const from = p.page * PAGE_SIZE;
    let query = db
      .from('audit_logs')
      .select('*, admin:profiles!audit_logs_admin_id_fkey(full_name, email)', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(from, from + PAGE_SIZE - 1);
    if (p.actionType) query = query.eq('action_type', p.actionType);
    if (p.dateFrom) query = query.gte('created_at', p.dateFrom);
    if (p.dateTo) query = query.lte('created_at', `${p.dateTo}T23:59:59Z`);
    const result = await query;
    return { data: take(result), count: result.count ?? 0 };
  },

  'audit.stats': async ({ db }: Context, p: { startOfToday: string }) => {
    const lastDay = new Date(Date.now() - DAY).toISOString();
    const deletions = ['delete_user', 'delete_course', 'delete_exam', 'delete_material'];
    const roles = ['change_role', 'suspend_user'];
    const count = async (since: string, actions?: string[]) => {
      let query = db.from('audit_logs').select('*', { count: 'exact', head: true }).gte('created_at', since);
      if (actions) query = query.in('action_type', actions);
      return (await query).count ?? 0;
    };
    const [today, sensitive, deleted, changed] = await Promise.all([
      count(p.startOfToday), count(lastDay, [...deletions, ...roles]), count(lastDay, deletions), count(lastDay, roles),
    ]);
    return { totalLogsToday: today, sensitiveActionsLast24h: sensitive, deletionsLast24h: deleted, roleChangesLast24h: changed };
  },

  'audit.admins': async ({ db }: Context, p: { startOfToday: string }) => {
    const admins = take(await db.from('profiles').select('id, full_name, email').eq('role', 'admin'));
    return Promise.all(
      admins.map(async (admin) => {
        const [{ data: last }, { count }] = await Promise.all([
          db.from('audit_logs').select('created_at, action_type').eq('admin_id', admin.id).order('created_at', { ascending: false }).limit(1).maybeSingle(),
          db.from('audit_logs').select('*', { count: 'exact', head: true }).eq('admin_id', admin.id).gte('created_at', p.startOfToday),
        ]);
        return { ...admin, last_action_at: last?.created_at ?? null, last_action_type: last?.action_type ?? null, actions_today: count ?? 0 };
      }),
    );
  },

  // Settings

  'settings.get': async ({ db }: Context, _p: object) => take(await db.from('system_settings').select('*').eq('id', 1).single()),

  'settings.update': async ({ db }: Context, p: { values: Values }) =>
    take(await db.from('system_settings').update({ ...only(p.values, SETTINGS_COLUMNS), updated_at: now() }).eq('id', 1).select().single()),

  /** A one time address for the logo file, so the file itself does not pass through here. */
  'settings.logoUpload': async ({ db }: Context, p: { extension: string }) => {
    if (!/^(png|jpe?g|svg)$/i.test(p.extension)) throw new Error('Only PNG, JPEG or SVG');
    const files = db.storage.from('site-assets');
    const { path, token } = take(await files.createSignedUploadUrl(`logos/site-logo.${p.extension}`, { upsert: true }));
    return { path, token, publicUrl: files.getPublicUrl(path).data.publicUrl };
  },

  // First page

  'stats.dashboard': async ({ db }: Context, _p: object) => {
    const since = (days: number) => new Date(Date.now() - days * DAY).toISOString();
    const total = (table: string) => db.from(table).select('*', { count: 'exact', head: true });
    const [profiles, courses, exams, materials, enrollments, submissions, finished, lastDay, recent] = await Promise.all([
      db.from('profiles').select('role, created_at'),
      db.from('courses').select('approval_status, department'),
      total('exams'),
      total('course_materials'),
      total('enrollments'),
      total('submissions'),
      total('submissions').eq('status', 'submitted'),
      total('audit_logs').gte('created_at', since(1)),
      db.from('audit_logs').select('id, action_type, entity_affected, created_at, admin:profiles!audit_logs_admin_id_fkey(full_name)')
        .order('created_at', { ascending: false }).limit(10),
    ]);
    const people = take(profiles) as { role: string; created_at: string }[];
    const allCourses = take(courses) as { approval_status: Approval; department: string | null }[];
    const month = people.filter((person) => person.created_at >= since(30));
    const log = take(recent) as unknown as { id: string; action_type: string; entity_affected: string; created_at: string; admin: { full_name: string } | null }[];
    return {
      users: {
        total_students: people.filter((person) => person.role === 'student').length,
        total_teachers: people.filter((person) => person.role === 'teacher').length,
        new_users_week: people.filter((person) => person.created_at >= since(7)).length,
        new_users_month: month.length,
      },
      content: {
        courses_approved: allCourses.filter((course) => course.approval_status === 'approved').length,
        courses_pending: allCourses.filter((course) => course.approval_status === 'pending').length,
        courses_total: allCourses.length,
        total_exams: exams.count ?? 0,
        total_materials: materials.count ?? 0,
        total_enrollments: enrollments.count ?? 0,
        total_submissions: submissions.count ?? 0,
        completed_submissions: finished.count ?? 0,
        audit_24h: lastDay.count ?? 0,
      },
      registrationTrend: perDay(month.map((person) => person.created_at)),
      courseDistribution: perDepartment(allCourses.filter((course) => course.approval_status === 'approved').map((course) => course.department)),
      recentActivity: log.map(({ admin, ...entry }) => ({ ...entry, admin_name: admin?.full_name ?? null })),
    };
  },
};

export type Operations = typeof operations;
