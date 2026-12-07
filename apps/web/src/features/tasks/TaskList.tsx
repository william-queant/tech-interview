import { CreateTaskSchema, type Task } from '@app/shared';
import { ExclamationTriangleIcon, PlusIcon, TrashIcon } from '@radix-ui/react-icons';
import {
  Box,
  Button,
  Callout,
  Card,
  Checkbox,
  Flex,
  IconButton,
  SegmentedControl,
  Spinner,
  Text,
  TextField,
} from '@radix-ui/themes';
import { useState, type FormEvent } from 'react';
import { useCreateTask, useDeleteTask, useTasks, useUpdateTask } from './tasks.api';
import { TASK_FILTERS, useTasksUiStore, type TaskFilter } from './tasks.store';

const FILTER_LABELS: Record<TaskFilter, string> = { all: 'All', active: 'Active', done: 'Done' };

const matchesFilter = (task: Task, filter: TaskFilter) =>
  filter === 'all' || (filter === 'done' ? task.done : !task.done);

export function TaskList() {
  const tasks = useTasks();
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();
  const { filter, setFilter } = useTasksUiStore();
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

  const visibleTasks = tasks.data?.filter((task) => matchesFilter(task, filter));

  return (
    <Flex direction="column" gap="4">
      <form onSubmit={handleSubmit}>
        <Flex gap="2">
          <Box flexGrow="1">
            <TextField.Root
              aria-label="New task"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="What needs doing?"
              size="3"
            />
          </Box>
          <Button type="submit" size="3" loading={createTask.isPending}>
            <PlusIcon /> Add
          </Button>
        </Flex>
        {formError && (
          <Text as="p" color="red" size="2" mt="2">
            {formError}
          </Text>
        )}
      </form>

      {createTask.isError && <ErrorCallout message={createTask.error.message} />}
      {tasks.isError && <ErrorCallout message={`Could not load tasks: ${tasks.error.message}`} />}

      <SegmentedControl.Root value={filter} onValueChange={(v) => setFilter(v as TaskFilter)}>
        {TASK_FILTERS.map((f) => (
          <SegmentedControl.Item key={f} value={f}>
            {FILTER_LABELS[f]}
          </SegmentedControl.Item>
        ))}
      </SegmentedControl.Root>

      {tasks.isPending && (
        <Flex align="center" gap="2">
          <Spinner /> <Text color="gray">Loading…</Text>
        </Flex>
      )}
      {visibleTasks?.length === 0 && (
        <Text color="gray">{tasks.data?.length === 0 ? 'No tasks yet.' : 'Nothing here.'}</Text>
      )}

      {visibleTasks && visibleTasks.length > 0 && (
        <Card>
          <Flex asChild direction="column" gap="3">
            <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
              {visibleTasks.map((task) => (
                <Flex asChild key={task.id} align="center" gap="3">
                  <li>
                    <Checkbox
                      aria-label={`Mark "${task.title}" as done`}
                      checked={task.done}
                      onCheckedChange={() => updateTask.mutate({ id: task.id, done: !task.done })}
                    />
                    <Text
                      color={task.done ? 'gray' : undefined}
                      style={{ flex: 1, textDecoration: task.done ? 'line-through' : undefined }}
                    >
                      {task.title}
                    </Text>
                    <IconButton
                      variant="ghost"
                      color="gray"
                      aria-label={`Delete "${task.title}"`}
                      onClick={() => deleteTask.mutate(task.id)}
                    >
                      <TrashIcon />
                    </IconButton>
                  </li>
                </Flex>
              ))}
            </ul>
          </Flex>
        </Card>
      )}
    </Flex>
  );
}

function ErrorCallout({ message }: { message: string }) {
  return (
    <Callout.Root color="red" role="alert">
      <Callout.Icon>
        <ExclamationTriangleIcon />
      </Callout.Icon>
      <Callout.Text>{message}</Callout.Text>
    </Callout.Root>
  );
}
