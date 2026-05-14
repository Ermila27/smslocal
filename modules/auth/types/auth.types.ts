import type { Staff } from '@/infrastructure/supabase/database.types';

/* -------------------------------------------------------------------------- */
/*                                   LOGIN                                    */
/* -------------------------------------------------------------------------- */

export interface LoginDto {
username: string;
password: string;
}

/* -------------------------------------------------------------------------- */
/*                         CHANGE OWN PASSWORD                                */
/* -------------------------------------------------------------------------- */

export interface ChangePasswordDto {
currentPassword: string;
newPassword: string;
confirmPassword: string;
}

/* -------------------------------------------------------------------------- */
/*                        ADMIN RESET PASSWORD                                */
/* -------------------------------------------------------------------------- */

export interface ResetPasswordDto {
staffId: string;
}

/* -------------------------------------------------------------------------- */
/*                          AUTHENTICATED USER                                */
/* -------------------------------------------------------------------------- */

export interface AuthenticatedUser {
authUserId: string;

staffId: string;

username: string;

fullName: string;

role: Staff['role'];

mustChangePassword: boolean ;

isActive: boolean;
}

/* -------------------------------------------------------------------------- */
/*                               LOGIN RESULT                                 */
/* -------------------------------------------------------------------------- */

export interface LoginResult {
user: AuthenticatedUser;

redirectTo: string;
}

/* -------------------------------------------------------------------------- */
/*                        PASSWORD RESET RESULT                               */
/* -------------------------------------------------------------------------- */

export interface PasswordResetResult {
temporaryPassword: string;
}
