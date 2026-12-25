import { callAdmin } from '../../../services/adminBackend';
import { getSupabaseClient } from '../../../services/supabase';
import type { UserProfile, Major, AcademicLevel } from '../../../types';

const anonClient = getSupabaseClient();

export interface UserFilters {
  role?: 'student' | 'teacher';
  status?: 'active' | 'suspended';
  search?: string;
}

export const adminApi = {
  async getUsers(filters: UserFilters = {}) {
    let query = anonClient
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });

    if (filters.role) query = query.eq('role', filters.role);
    if (filters.status) query = query.eq('status', filters.status);

    if (filters.search) {
      query = query.or(`full_name.ilike.%${filters.search}%,email.ilike.%${filters.search}%,student_id.ilike.%${filters.search}%`);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data as UserProfile[];
  },

  updateUserStatus: (userId: string, status: 'active' | 'suspended') => callAdmin('users.setStatus', { userId, status }),

  deleteUser: (userId: string) => callAdmin('users.remove', { userId }),

  // ⚠️ IMPORTANT: Do NOT manually insert into profiles table!
  // Profile creation is handled by database triggers from auth.users
  // If you need to create a user, use supabase.auth.admin.createUser() instead
  async createUser(_userData: Partial<UserProfile>) {
    // This method should NOT be used for creating new users
    // Users should be created via auth.users which triggers profile creation
    throw new Error('User creation is handled by auth.users. Do not manually insert into profiles table.');
  },

  updateUser: (userId: string, userData: Partial<UserProfile>) =>
    callAdmin('users.update', { userId, values: { ...userData } }),

  async getMajors() {
    const { data, error } = await anonClient
      .from('majors')
      .select('*')
      .order('name');
    if (error) throw error;
    return data as Major[];
  },

  async getAcademicLevels() {
    const { data, error } = await anonClient
      .from('academic_levels')
      .select('*')
      .order('display_order');
    if (error) throw error;
    return data as AcademicLevel[];
  }
};
