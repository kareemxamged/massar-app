import { callAdmin } from '../../../services/adminBackend';
import type { AuditLog, AuditFilters, SecurityStats, AdminSession } from '../types';

export const PAGE_SIZE = 25;

/** "Today" means the reader's day, so it is worked out here and not on the server. */
function startOfToday(): string {
  const day = new Date();
  day.setHours(0, 0, 0, 0);
  return day.toISOString();
}

export const auditApi = {
  async getAuditLogs(filters: AuditFilters, page: number): Promise<{ data: AuditLog[]; count: number }> {
    const { data, count } = await callAdmin('audit.list', {
      page,
      actionType: filters.actionType || undefined,
      dateFrom: filters.dateFrom,
      dateTo: filters.dateTo,
    });
    const logs = data as unknown as AuditLog[];
    const wanted = filters.adminName?.trim().toLowerCase();
    if (!wanted) return { data: logs, count };
    const matches = (value?: string | null) => value?.toLowerCase().includes(wanted);
    return { data: logs.filter((log) => matches(log.admin?.full_name) || matches(log.admin?.email)), count };
  },

  getSecurityStats: (): Promise<SecurityStats> => callAdmin('audit.stats', { startOfToday: startOfToday() }),

  getAdminSessions: async (): Promise<AdminSession[]> => callAdmin('audit.admins', { startOfToday: startOfToday() }),

  PAGE_SIZE,
};
