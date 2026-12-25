// ============================================================
// ADMIN API LAYER
// Bounded Context: User Management (Core)
// ============================================================

import { callAdmin } from '../../../services/adminBackend';
import { getSupabaseClient } from '../../../services/supabase';
import type { AdminUser, AdminUserFilters, AdminUserPagination, UpdateUserProfileInput, UserRole, UserStatus, CreateUserInput } from '../types';

const anonClient = getSupabaseClient();

export const adminApi = {
  /**
   * Fetch users with server-side filtering and pagination
   */
  async getUsers(filters: AdminUserFilters = {}): Promise<AdminUserPagination> {
    const {
      role,
      status,
      search,
      major,
      level,
      page = 1,
      limit = 10
    } = filters;

    let query = anonClient
      .from('profiles')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false });

    // Apply filters
    if (role) {
      query = query.eq('role', role);
    }

    if (status) {
      query = query.eq('status', status);
    }

    if (major) {
      query = query.eq('major', major);
    }

    if (level) {
      query = query.eq('level', level);
    }

    // Search filter (full_name, email, student_id)
    if (search) {
      query = query.or(
        `full_name.ilike.%${search}%,email.ilike.%${search}%,student_id.ilike.%${search}%`
      );
    }

    // Apply pagination
    const from = (page - 1) * limit;
    const to = from + limit - 1;
    query = query.range(from, to);

    const { data, error, count } = await query;

    if (error) {
      throw new Error(`Failed to fetch users: ${error.message}`);
    }

    const users = data as AdminUser[];

    return {
      data: users,
      total: count || 0,
      page,
      limit,
      totalPages: Math.ceil((count || 0) / limit),
    };
  },

  /** Active or suspended. A suspended account is also blocked from signing in. */
  updateUserStatus: (userId: string, status: UserStatus) => callAdmin('users.setStatus', { userId, status }),

  updateUserProfile: (userId: string, data: UpdateUserProfileInput) =>
    callAdmin('users.update', { userId, values: { ...data } }),

  /** The server refuses to let an admin delete their own account. */
  deleteUser: (userId: string) => callAdmin('users.remove', { userId }),

  /**
   * Get single user by ID
   */
  async getUserById(userId: string): Promise<AdminUser | null> {
    const { data, error } = await anonClient
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return null; // User not found
      }
      throw new Error(`Failed to fetch user: ${error.message}`);
    }

    return data as AdminUser;
  },

  /**
   * When the user last signed in
   */
  async getUserAuthInfo(userId: string): Promise<{ last_sign_in_at: string | null }> {
    try {
      return await callAdmin('users.lastSignIn', { userId });
    } catch (error) {
      console.error('Error fetching auth info:', error);
      return { last_sign_in_at: null };
    }
  },

  /**
   * Get users by role
   */
  async getUsersByRole(role: 'teacher' | 'student'): Promise<AdminUser[]> {
    const { data, error } = await anonClient
      .from('profiles')
      .select('*')
      .eq('role', role)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to fetch users by role: ${error.message}`);
    }

    return data as AdminUser[];
  },

  /**
   * Get active users count by role
   */
  async getActiveUsersCountByRole(): Promise<Record<UserRole, number>> {
    const { data, error } = await anonClient
      .from('profiles')
      .select('role, status', { count: 'exact' })
      .eq('status', 'active');

    if (error) {
      throw new Error(`Failed to fetch active users count: ${error.message}`);
    }

    const counts: Record<UserRole, number> = {
      admin: 0,
      teacher: 0,
      student: 0,
    };

    data?.forEach((user: { role: UserRole; status: UserStatus }) => {
      if (user.status === 'active') {
        counts[user.role] = (counts[user.role] || 0) + 1;
      }
    });

    return counts;
  },

  updateStudentProfile: (userId: string, data: { major_id?: number | null; level_id?: number | null; student_code?: string | null }) =>
    callAdmin('users.updateStudent', { userId, values: data }),

  updateTeacherProfile: (
    userId: string,
    data: { department?: string | null; specialization?: string | null; headline?: string | null; bio?: string | null; academic_degree?: string | null; years_experience?: number | null },
  ) => callAdmin('users.updateTeacher', { userId, values: data }),

  /**
   * Get all majors
   */
  async getMajors(): Promise<any[]> {
    const { data, error } = await anonClient
      .from('majors')
      .select('*')
      .order('name');

    if (error) {
      throw new Error(`Failed to fetch majors: ${error.message}`);
    }

    return data as any[];
  },

  /**
   * Get all academic levels
   */
  async getAcademicLevels(): Promise<any[]> {
    const { data, error } = await anonClient
      .from('academic_levels')
      .select('*')
      .order('display_order');

    if (error) {
      throw new Error(`Failed to fetch academic levels: ${error.message}`);
    }

    return data as any[];
  },

  async createUser(input: CreateUserInput): Promise<AdminUser> {
    // The form holds names, and the student's row holds the ids behind them.
    const idOf = async (table: 'majors' | 'academic_levels', name?: string | null): Promise<number | null> => {
      if (!name) return null;
      const { data } = await anonClient.from(table).select('id').eq('name', name).maybeSingle();
      return data?.id ?? null;
    };

    const created = await callAdmin('users.create', {
      email: input.email,
      password: input.password,
      role: input.role,
      profile: {
        full_name: input.full_name,
        mobile: input.mobile ?? null,
        date_of_birth: input.date_of_birth ?? null,
      },
      student: input.role === 'student'
        ? {
            student_code: input.student_code ?? null,
            major_id: await idOf('majors', input.major),
            level_id: await idOf('academic_levels', input.level),
          }
        : undefined,
      teacher: input.role === 'teacher'
        ? {
            department: input.department ?? null,
            specialization: input.specialization ?? null,
            headline: input.headline ?? null,
            bio: input.bio ?? null,
            academic_degree: input.academic_degree ?? null,
            years_experience: input.years_of_experience ?? null,
          }
        : undefined,
    });

    return {
      ...created,
      email: input.email,
      full_name: input.full_name,
      role: input.role,
      status: 'active',
      mobile: input.mobile ?? null,
      date_of_birth: input.date_of_birth ?? null,
      two_factor_enabled: false,
    };
  },
};
