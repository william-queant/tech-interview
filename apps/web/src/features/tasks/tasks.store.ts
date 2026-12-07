import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/**
 * Client state that must survive a reload lives in Zustand + `persist` (localStorage).
 * Server data (the tasks themselves) stays in TanStack Query: see tasks.api.ts.
 */
export const TASK_FILTERS = ['all', 'active', 'done'] as const;
export type TaskFilter = (typeof TASK_FILTERS)[number];

interface TasksUiState {
  filter: TaskFilter;
  setFilter: (filter: TaskFilter) => void;
}

export const useTasksUiStore = create<TasksUiState>()(
  persist(
    (set) => ({
      filter: 'all',
      setFilter: (filter) => set({ filter }),
    }),
    { name: 'tasks-ui' }, // localStorage key
  ),
);
