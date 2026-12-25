import { callAdmin } from '../../../services/adminBackend';
import { supabase } from '../../../services/supabase';
import type { SystemSettings, SettingsPatch } from '../types';

export const settingsApi = {
  getSettings: async (): Promise<SystemSettings> => callAdmin('settings.get', {}),

  updateSettings: async (patch: SettingsPatch): Promise<SystemSettings> => callAdmin('settings.update', { values: patch }),

  async uploadLogo(file: File): Promise<string> {
    if (!file.type.match(/image\/(png|jpeg|svg\+xml)/)) {
      throw new Error('Only PNG, JPEG, or SVG images are allowed for the logo.');
    }
    if (file.size > 2 * 1024 * 1024) {
      throw new Error('Logo must be less than 2 MB.');
    }

    const { path, token, publicUrl } = await callAdmin('settings.logoUpload', { extension: file.name.split('.').pop() ?? 'png' });
    const { error } = await supabase.storage
      .from('site-assets')
      .uploadToSignedUrl(path, token, file, { contentType: file.type });
    if (error) throw error;
    return publicUrl;
  },

  /** Public-facing read: works even for people who are not signed in. */
  async getPublicSettings() {
    const { data, error } = await supabase
      .from('system_settings')
      .select('maintenance_mode, maintenance_message, broadcast_message, site_name')
      .eq('id', 1)
      .single();
    if (error) throw error;
    return data as Pick<SystemSettings, 'maintenance_mode' | 'maintenance_message' | 'broadcast_message' | 'site_name'>;
  },
};
