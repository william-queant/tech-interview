import type { Task } from '@app/shared';
import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { mockFetch, renderWithClient } from '../../test/render';
import { TaskList } from './TaskList';
import { useTasksUiStore } from './tasks.store';

const task = (overrides: Partial<Task> = {}): Task => ({
  id: 1,
  title: 'Write tests',
  done: false,
  createdAt: '2026-01-01T00:00:00.000Z',
  ...overrides,
});

describe('TaskList', () => {
  // Zustand stores are module singletons: reset them between tests.
  beforeEach(() => useTasksUiStore.setState(useTasksUiStore.getInitialState()));

  it('shows the tasks returned by the API', async () => {
    mockFetch({ 'GET /api/tasks': () => ({ body: [task(), task({ id: 2, title: 'Ship it' })] }) });
    renderWithClient(<TaskList />);

    expect(await screen.findByText('Write tests')).toBeInTheDocument();
    expect(screen.getByText('Ship it')).toBeInTheDocument();
  });

  it('shows an empty state', async () => {
    mockFetch({ 'GET /api/tasks': () => ({ body: [] }) });
    renderWithClient(<TaskList />);

    expect(await screen.findByText('No tasks yet.')).toBeInTheDocument();
  });

  it('creates a task and clears the input', async () => {
    let tasks: Task[] = [];
    const fetchMock = mockFetch({
      'GET /api/tasks': () => ({ body: tasks }),
      'POST /api/tasks': (init) => {
        const { title } = JSON.parse(String(init?.body)) as { title: string };
        tasks = [task({ title })];
        return { status: 201, body: tasks[0] };
      },
    });
    const { user } = renderWithClient(<TaskList />);

    await user.type(screen.getByLabelText('New task'), 'Buy milk');
    await user.click(screen.getByRole('button', { name: 'Add' }));

    expect(await screen.findByText('Buy milk')).toBeInTheDocument();
    expect(screen.getByLabelText('New task')).toHaveValue('');
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/tasks',
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('validates the title before calling the API', async () => {
    const fetchMock = mockFetch({ 'GET /api/tasks': () => ({ body: [] }) });
    const { user } = renderWithClient(<TaskList />);

    await user.click(screen.getByRole('button', { name: 'Add' }));

    expect(await screen.findByText('Title is required')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1); // only the initial GET
  });

  it('shows an error when the API fails', async () => {
    mockFetch({
      'GET /api/tasks': () => ({ status: 500, body: { error: 'x', message: 'Boom' } }),
    });
    renderWithClient(<TaskList />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load tasks: Boom');
  });

  it('marks a task as done', async () => {
    const fetchMock = mockFetch({
      'GET /api/tasks': () => ({ body: [task()] }),
      'PATCH /api/tasks/1': () => ({ body: task({ done: true }) }),
    });
    const { user } = renderWithClient(<TaskList />);

    await user.click(await screen.findByRole('checkbox', { name: 'Mark "Write tests" as done' }));

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/tasks/1',
      expect.objectContaining({ method: 'PATCH', body: JSON.stringify({ done: true }) }),
    );
  });

  it('filters by status and persists the choice', async () => {
    mockFetch({
      'GET /api/tasks': () => ({ body: [task(), task({ id: 2, title: 'Ship it', done: true })] }),
    });
    const { user } = renderWithClient(<TaskList />);
    await screen.findByText('Write tests');

    await user.click(screen.getByRole('radio', { name: 'Done' }));

    expect(screen.queryByText('Write tests')).not.toBeInTheDocument();
    expect(screen.getByText('Ship it')).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem('tasks-ui')!)).toMatchObject({
      state: { filter: 'done' },
    });
  });
});
