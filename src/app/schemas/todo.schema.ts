import { z } from 'zod';

export const todoLocationSchema = z.object({
  latitude: z.number(),
  longitude: z.number(),
});
export type TodoLocation = z.infer<typeof todoLocationSchema>;

export const todoSchema = z.object({
  id: z.string(),
  userId: z.string(),
  title: z.string().trim().min(1, 'El título es obligatorio').max(80, 'Máximo 80 caracteres'),
  description: z.string().max(300, 'Máximo 300 caracteres').optional(),
  // Foto de referencia tomada con la cámara, como data URL (JPEG comprimido, ver camera.service.ts).
  photoDataUrl: z.string().optional(),
  location: todoLocationSchema.optional(),
  completed: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Todo = z.infer<typeof todoSchema>;

export const todoFormSchema = todoSchema.pick({
  title: true,
  description: true,
  photoDataUrl: true,
  location: true,
});
export type TodoFormValues = z.infer<typeof todoFormSchema>;
