import { z } from 'zod'

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email is required.')
    .email('Enter a valid email address.'),
  password: z
    .string()
    .min(1, 'Password is required.'),
  rememberMe: z.boolean(),
})

export type LoginSchemaValues = z.infer<typeof loginSchema>

export const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Full name must be at least 2 characters.')
      .max(100, 'Full name cannot exceed 100 characters.'),
    email: z
      .string()
      .trim()
      .min(1, 'Email is required.')
      .email('Please provide a valid email address.')
      .max(150, 'Email cannot exceed 150 characters.'),
    password: z
      .string()
      .min(8, 'Password must contain between 8 and 72 characters.')
      .max(72, 'Password must contain between 8 and 72 characters.'),
    confirmPassword: z.string().min(1, 'Please confirm your password.'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  })

export type RegisterSchemaValues = z.infer<typeof registerSchema>
