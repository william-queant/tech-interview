import { TaskList } from './features/tasks/TaskList';

export function App() {
  return (
    <main className="mx-auto max-w-xl p-6">
      <h1 className="mb-6 text-2xl font-semibold">Tasks</h1>
      <TaskList />
    </main>
  );
}
