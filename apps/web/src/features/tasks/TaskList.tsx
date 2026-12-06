import { CreateTaskSchema } from '@app/shared';
import { useState, type FormEvent } from 'react';
import { useCreateTask, useDeleteTask, useTasks, useUpdateTask } from './tasks.api';

export function TaskList() {
  const tasks = useTasks();
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();
  const [title, setTitle] = useState('');
  const [formError, setFormError] = useState<string>();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = CreateTaskSchema.safeParse({ title });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message);
      return;
    }
    setFormError(undefined);
    createTask.mutate(parsed.data, { onSuccess: () => setTitle('') });
  }

  return (
    <section className="space-y-4">
      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          aria-label="New task"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="What needs doing?"
          className="flex-1 rounded border border-gray-300 px-3 py-2"
        />
        <button
          type="submit"
          disabled={createTask.isPending}
          className="rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-50"
        >
          Add
        </button>
      </form>

      {formError && <p className="text-sm text-red-600">{formError}</p>}
      {createTask.isError && <p className="text-sm text-red-600">{createTask.error.message}</p>}

      {tasks.isPending && <p className="text-gray-500">Loading…</p>}
      {tasks.isError && <p className="text-red-600">Could not load tasks: {tasks.error.message}</p>}
      {tasks.data?.length === 0 && <p className="text-gray-500">No tasks yet.</p>}

      <ul className="divide-y divide-gray-200">
        {tasks.data?.map((task) => (
          <li key={task.id} className="flex items-center gap-3 py-2">
            <input
              type="checkbox"
              aria-label={`Mark "${task.title}" as done`}
              checked={task.done}
              onChange={() => updateTask.mutate({ id: task.id, done: !task.done })}
            />
            <span className={task.done ? 'flex-1 text-gray-400 line-through' : 'flex-1'}>
              {task.title}
            </span>
            <button
              type="button"
              aria-label={`Delete "${task.title}"`}
              onClick={() => deleteTask.mutate(task.id)}
              className="text-sm text-gray-500 hover:text-red-600"
            >
              Delete
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
