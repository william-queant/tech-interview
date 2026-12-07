import type { CreateTask, Task, UpdateTask } from '@app/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';

const tasksKey = ['tasks'] as const;

export function useTasks() {
  return useQuery({ queryKey: tasksKey, queryFn: () => api.get<Task[]>('/tasks') });
}

function useInvalidateTasks() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: tasksKey });
}

export function useCreateTask() {
  const onSuccess = useInvalidateTasks();
  return useMutation({
    mutationFn: (input: CreateTask) => api.post<Task>('/tasks', input),
    onSuccess,
  });
}

export function useUpdateTask() {
  const onSuccess = useInvalidateTasks();
  return useMutation({
    mutationFn: ({ id, ...input }: UpdateTask & { id: number }) =>
      api.patch<Task>(`/tasks/${id}`, input),
    onSuccess,
  });
}

export function useDeleteTask() {
  const onSuccess = useInvalidateTasks();
  return useMutation({
    mutationFn: (id: number) => api.delete(`/tasks/${id}`),
    onSuccess,
  });
}
