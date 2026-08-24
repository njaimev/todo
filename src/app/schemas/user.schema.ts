import { z } from 'zod';

export const userSchema = z.object({
  id: z.string(),
  username: z
    .string()
    .trim()
    .min(3, 'El usuario debe tener al menos 3 caracteres')
    .max(20, 'El usuario no puede superar 20 caracteres'),
  password: z.string().min(4, 'La contraseña debe tener al menos 4 caracteres'),
  createdAt: z.string(),
});
export type User = z.infer<typeof userSchema>;

export const authFormSchema = userSchema.pick({ username: true, password: true });
export type AuthFormValues = z.infer<typeof authFormSchema>;
