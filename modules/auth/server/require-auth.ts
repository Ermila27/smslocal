import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/infrastructure/supabase/server';
import { AuthService } from '../service/auth.service';

export async function requireAuth() {
  const supabase = await createSupabaseServerClient();
  const authService = new AuthService(supabase);
  const user = await authService.getCurrentUser();

  if (!user) {
    redirect('/login');
  }

  return user;
}
