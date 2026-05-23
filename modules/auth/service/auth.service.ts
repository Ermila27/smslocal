import type { SupabaseClient } from '@supabase/supabase-js';

import type {
LoginDto,
LoginResult,
ChangePasswordDto,
AuthenticatedUser,
PasswordResetResult,
} from '../types/auth.types';

import { AuthRules } from '../rules/auth.rules';

import type { Database } from '@/infrastructure/supabase/database.types';

export class AuthService {
constructor(
private readonly supabase: SupabaseClient<Database>
) {}

/* -------------------------------------------------------------------------- */
/*                                    LOGIN                                   */
/* -------------------------------------------------------------------------- */

async login(
dto: LoginDto
): Promise<LoginResult> {
const normalizedUsername =
dto.username
.trim()
.toLowerCase(); 


const internalEmail =
  `${normalizedUsername}@school.local`;

const { data, error } =
  await this.supabase.auth.signInWithPassword({
    email: internalEmail,
    password: dto.password,
  });

if (error) {
  throw error;
}
if (!data.user) {
  throw new Error('Invalid username or password');
}

const staff =
  await this.getStaffByAuthUserId(
    data.user.id
  );

if (!staff) {
  throw new Error(
    'Staff profile not found'
  );
}

if (!staff.is_active) {
  throw new Error(
    'Account is inactive'
  );
}

const authenticatedUser: AuthenticatedUser =
  {
    authUserId: data.user.id,

    staffId: staff.id,

    username:
      staff.username ?? '',

    fullName: [
      staff.first_name,
      staff.middle_name,
      staff.last_name,
    ]
      .filter(Boolean)
      .join(' '),

    role: staff.role,

    mustChangePassword: !!staff.must_change_password,

    isActive: !!staff.is_active,
  };

    return {
      user: authenticatedUser,
      redirectTo: AuthRules.getRedirectPath(
        staff.role,
        !!staff.must_change_password
      ),
    };
  }

/* -------------------------------------------------------------------------- */
/*                                   LOGOUT                                   */
/* -------------------------------------------------------------------------- */

async logout(): Promise<void> {
const { error } =
await this.supabase.auth.signOut();

if (error) {
  throw new Error(
    'Failed to logout'
  );
}

}

/* -------------------------------------------------------------------------- */
/*                            CURRENT AUTH USER                               */
/* -------------------------------------------------------------------------- */

async getCurrentUser(): Promise<AuthenticatedUser | null> {
const {
data: { user },
error,
} =
await this.supabase.auth.getUser();

if (error || !user) {
  return null;
}

const staff =
  await this.getStaffByAuthUserId(
    user.id
  );

if (!staff) {
  return null;
}

return {
  authUserId: user.id,

  staffId: staff.id,

  username:
    staff.username ?? '',

  fullName: [
    staff.first_name,
    staff.middle_name,
    staff.last_name,
  ]
    .filter(Boolean)
    .join(' '),

  role: staff.role,

  mustChangePassword: !!staff.must_change_password,

  isActive: !!staff.is_active,
};

}

/* -------------------------------------------------------------------------- */
/*                         CHANGE OWN PASSWORD                                */
/* -------------------------------------------------------------------------- */

async changePassword(
  dto: ChangePasswordDto
): Promise<void> {
const {
data: { user },
error,
} =
await this.supabase.auth.getUser();

if (error || !user) {
  throw new Error(
    'Unauthorized'
  );
}

const staff =
  await this.getStaffByAuthUserId(
    user.id
  );

if (!staff || !staff.username) {
  throw new Error(
    'Staff profile not found'
  );
}

const internalEmail =
  `${staff.username}@school.local`;

/* ---------------------------------------------------------------------- */
/*              Re-authenticate using current password                    */
/* ---------------------------------------------------------------------- */

const reAuth =
  await this.supabase.auth.signInWithPassword({
    email: internalEmail,
    password:
      dto.currentPassword,
  });

if (reAuth.error) {
  throw new Error(
    'Current password is incorrect'
  );
}

/* ---------------------------------------------------------------------- */
/*                         Update password                                */
/* ---------------------------------------------------------------------- */

const updateResult =
  await this.supabase.auth.updateUser({
    password: dto.newPassword,
  });

if (updateResult.error) {
  throw new Error(
    'Failed to update password'
  );
}

/* ---------------------------------------------------------------------- */
/*                Remove forced password change flag                      */
/* ---------------------------------------------------------------------- */

const { error: updateStaffError } =
  await this.supabase
    .from('staff')
    .update({
      must_change_password: false,
    })
    .eq('id', staff.id);

if (updateStaffError) {
  throw new Error(
    'Password updated but failed to update staff status'
  );
}

}

/* -------------------------------------------------------------------------- */
/*                        ADMIN RESET PASSWORD                                */
/* -------------------------------------------------------------------------- */

async resetStaffPassword(
staffId: string
): Promise<PasswordResetResult> {
const { data: staff, error } =
await this.supabase
.from('staff')
.select('*')
.eq('id', staffId)
.single();


if (error || !staff) {
  throw new Error(
    'Staff not found'
  );
}

if (!staff.user_id) {
  throw new Error(
    'Staff auth account not linked'
  );
}

const temporaryPassword =
  this.generateTemporaryPassword();

/* ---------------------------------------------------------------------- */
/*                    Admin password update                               */
/* ---------------------------------------------------------------------- */

const adminUpdateResult =
  await this.supabase.auth.admin.updateUserById(
    staff.user_id,
    {
      password:
        temporaryPassword,
    }
  );

if (adminUpdateResult.error) {
  throw new Error(
    'Failed to reset password'
  );
}

/* ---------------------------------------------------------------------- */
/*                  Force password change                                 */
/* ---------------------------------------------------------------------- */

const {
  error: updateStaffError,
} =
  await this.supabase
    .from('staff')
    .update({
      must_change_password: true,
    })
    .eq('id', staff.id);

if (updateStaffError) {
  throw new Error(
    'Password reset but failed to update staff status'
  );
}

return {
  temporaryPassword,
};

}

/* -------------------------------------------------------------------------- */
/*                              PRIVATE HELPERS                               */
/* -------------------------------------------------------------------------- */

private async getStaffByAuthUserId(
authUserId: string
) {
const { data, error } =
await this.supabase
.from('staff')
.select('*')
.eq('user_id', authUserId)
.single();

if (error) {
  return null;
}

return data;

}

private generateTemporaryPassword(): string {
const chars =
'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%';


let password = '';

for (let i = 0; i < 12; i++) {
  password += chars.charAt(
    Math.floor(
      Math.random() * chars.length
    )
  );
}

return password;

}
}
