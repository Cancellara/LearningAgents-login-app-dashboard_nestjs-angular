import { z } from 'zod';
export const signUpSchema = z.object({
    email: z.email(),
    name: z.string().min(1).max(100),
    password: z.string().min(6).max(128),
});
export const signInSchema = z.object({
    email: z.email(),
    password: z.string(),
});
//# sourceMappingURL=auth.schemas.js.map