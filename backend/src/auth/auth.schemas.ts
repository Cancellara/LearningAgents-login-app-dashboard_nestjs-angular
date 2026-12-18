import { z } from 'zod';

export const signUpSchema = z.object({
  email: z.email(),
  name: z.string().min(1).max(100),
  password: z.string().min(6).max(128),
});
export type SignUpDto = z.infer<typeof signUpSchema>;

export const signInSchema = z.object({
  email: z.email(),
  password: z.string(),
});
export type SignInDto = z.infer<typeof signInSchema>;
