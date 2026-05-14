import { createSupabaseServerClient } from '@/infrastructure/supabase/server';
import { AuthService } from '../service/auth.service';

export async function getCurrentUser() {
  const supabase = await createSupabaseServerClient();
  const authService = new AuthService(supabase);
  return authService.getCurrentUser();
}
