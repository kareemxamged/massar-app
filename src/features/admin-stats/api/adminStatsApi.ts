import { callAdmin } from '../../../services/adminBackend';
import type { DashboardData } from '../types';

export const fetchDashboardData = (): Promise<DashboardData> => callAdmin('stats.dashboard', {});
