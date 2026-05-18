import { z } from 'zod';

/* -------------------------------------------------------------------------- */
/*                                   LOGIN                                    */
/* -------------------------------------------------------------------------- */

export const loginSchema = z.object({
username: z
.string()
.trim()
.min(3, 'Username is required')
.max(50, 'Username is too long'),

password: z
.string()
.min(1, 'Password is required'),
});

export type LoginSchema =
z.infer<typeof loginSchema>;

/* -------------------------------------------------------------------------- */
/*                         CHANGE OWN PASSWORD                                */
/* -------------------------------------------------------------------------- */

export const changePasswordSchema =
z
.object({
currentPassword: z
.string()
.min(
1,
'Current password is required'
),


  newPassword: z
    .string()
    .min(
      8,
      'Password must be at least 8 characters'
    )
    .max(
      100,
      'Password is too long'
    ),

  confirmPassword: z
    .string()
    .min(
      1,
      'Please confirm your password'
    ),
})
.refine(
  (data) =>
    data.newPassword ===
    data.confirmPassword,
  {
    message:
      'Passwords do not match',
    path: ['confirmPassword'],
  }
);

export type ChangePasswordSchema =
z.infer<
typeof changePasswordSchema

> ;

/* -------------------------------------------------------------------------- */
/*                        ADMIN RESET PASSWORD                                */
/* -------------------------------------------------------------------------- */

export const resetPasswordSchema =
z.object({
staffId: z
.string()
.uuid('Invalid staff id'),
});

export type ResetPasswordSchema =
z.infer<
typeof resetPasswordSchema

> ;
