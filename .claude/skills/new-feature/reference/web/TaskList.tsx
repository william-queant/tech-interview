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

const FILTERS: Record<TaskFilter, { label: string; matches: (task: Task) => boolean }> = {
  all: { label: 'All', matches: () => true },
  active: { label: 'Active', matches: (task) => !task.done },
  done: { label: 'Done', matches: (task) => task.done },
};

export function TaskList() {
  const { filter, setFilter } = useTasksUiStore();

  return (
    <Flex direction="column" gap="4">
      <NewTaskForm />

      <SegmentedControl.Root value={filter} onValueChange={(v) => setFilter(v as TaskFilter)}>
        {TASK_FILTERS.map((f) => (
          <SegmentedControl.Item key={f} value={f}>
            {FILTERS[f].label}
          </SegmentedControl.Item>
        ))}
      </SegmentedControl.Root>

      <TaskListContent filter={filter} />
    </Flex>
  );
}

/** Picks one view: loading, error, empty or the list (early returns, main path last). */
function TaskListContent({ filter }: { filter: TaskFilter }) {
  const tasks = useTasks();

  if (tasks.isPending) {
    return (
      <Flex align="center" gap="2">
        <Spinner /> <Text color="gray">Loading…</Text>
      </Flex>
    );
  }
  if (tasks.isError) {
    return <ErrorCallout message={`Could not load tasks: ${tasks.error.message}`} />;
  }

  const visibleTasks = tasks.data.filter(FILTERS[filter].matches);
  if (visibleTasks.length === 0) {
    return <Text color="gray">{tasks.data.length === 0 ? 'No tasks yet.' : 'Nothing here.'}</Text>;
  }

  return (
    <Card>
      <Flex asChild direction="column" gap="3">
        <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {visibleTasks.map((task) => (
            <TaskRow key={task.id} task={task} />
          ))}
        </ul>
      </Flex>
    </Card>
  );
}

function NewTaskForm() {
  const createTask = useCreateTask();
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
    <>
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
    </>
  );
}

function TaskRow({ task }: { task: Task }) {
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();

  return (
    <Flex asChild align="center" gap="3">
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
