'use server';

import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/infrastructure/supabase/server';
import { supabaseAdmin } from '@/infrastructure/supabase/admin';
import { AuthService } from '../service/auth.service';
import { loginSchema, changePasswordSchema, resetPasswordSchema } from '../validation/auth.schema';
import { handleError } from '@/core/errors';
import type { ActionResult } from '@/core/types/action-result.types';
import type { LoginDto, LoginResult, PasswordResetResult } from '../types/auth.types';

export async function loginAction(dto: LoginDto): Promise<ActionResult<LoginResult>> {
  try {
    const validated = loginSchema.parse(dto);
    const supabase = await createSupabaseServerClient();
    const authService = new AuthService(supabase);
    const result = await authService.login(validated);
    return { success: true, data: result };
  } catch (error: unknown) {
    const handled = handleError(error);
    return { success: false, error: handled };
  }
}

export async function logoutAction(): Promise<ActionResult<void>> {
  try {
    const supabase = await createSupabaseServerClient();
    const authService = new AuthService(supabase);
    await authService.logout();
  } catch (error: unknown) {
    const handled = handleError(error);
    return { success: false, error: handled };
  }
  redirect('/login');
}

export async function changePasswordAction(dto: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<ActionResult<void>> {
  try {
    const validated = changePasswordSchema.parse(dto);
    const supabase = await createSupabaseServerClient();
    const authService = new AuthService(supabase);
    await authService.changePassword(validated);
    return { success: true };
  } catch (error: unknown) {
    const handled = handleError(error);
    return { success: false, error: handled };
  }
}

export async function resetStaffPasswordAction(dto: {
  staffId: string;
}): Promise<ActionResult<PasswordResetResult>> {
  try {
    const validated = resetPasswordSchema.parse(dto);
    const authService = new AuthService(supabaseAdmin);
    const result = await authService.resetStaffPassword(validated.staffId);
    return { success: true, data: result };
  } catch (error: unknown) {
    const handled = handleError(error);
    return { success: false, error: handled };
  }
}
