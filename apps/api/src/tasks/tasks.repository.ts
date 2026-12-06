import type { CreateTask, Task, UpdateTask } from '@app/shared';
import { desc, eq } from 'drizzle-orm';
import type { Db } from '../db/client';
import { tasks } from '../db/schema';

export function createTasksRepository(db: Db) {
  return {
    list(): Promise<Task[]> {
      return db.select().from(tasks).orderBy(desc(tasks.id));
    },

    async findById(id: number): Promise<Task | undefined> {
      const [task] = await db.select().from(tasks).where(eq(tasks.id, id));
      return task;
    },

    async create(input: CreateTask): Promise<Task> {
      const [task] = await db.insert(tasks).values(input).returning();
      return task!;
    },

    /** Returns `undefined` when the task does not exist. */
    async update(id: number, input: UpdateTask): Promise<Task | undefined> {
      if (Object.keys(input).length === 0) return this.findById(id);
      const [task] = await db.update(tasks).set(input).where(eq(tasks.id, id)).returning();
      return task;
    },

    /** Returns `false` when the task does not exist. */
    async remove(id: number): Promise<boolean> {
      const deleted = await db.delete(tasks).where(eq(tasks.id, id)).returning({ id: tasks.id });
      return deleted.length > 0;
    },
  };
}

export type TasksRepository = ReturnType<typeof createTasksRepository>;
