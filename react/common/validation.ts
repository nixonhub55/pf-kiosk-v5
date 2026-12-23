import * as z from 'zod';

export const LoginSchema = z.object({
    username: z.string().min(1, 'Username is required'),
    password: z.string().min(4, 'Password must be at least 6 characters'),
    databaseHash: z.string().min(1, 'Please select database'),
});

export const NewPasswordSchema = z
    .object({
        newPassword: z.string().min(1, 'Please enter new password!'),
        confirmPassword: z.string().min(1, 'Please confirm new password!'),
    })
    .refine((values) => values.newPassword === values.confirmPassword, {
        message: 'Passwords do not match',
        path: ['confirmPassword'],
    });
