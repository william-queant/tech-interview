import { z } from 'zod';

export const TaskSchema = z.object({
  id: z.number().int().positive(),
  title: z.string(),
  done: z.boolean(),
  createdAt: z.string(),
});
export type Task = z.infer<typeof TaskSchema>;

export const CreateTaskSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(200),
});
export type CreateTask = z.infer<typeof CreateTaskSchema>;

export const UpdateTaskSchema = CreateTaskSchema.extend({
  done: z.boolean(),
}).partial();
export type UpdateTask = z.infer<typeof UpdateTaskSchema>;

export const TaskIdParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
});
