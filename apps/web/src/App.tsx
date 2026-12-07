import { Container, Heading, Section } from '@radix-ui/themes';
import { TaskList } from './features/tasks/TaskList';

export function App() {
  return (
    <Container size="2" px="4">
      <Section size="2">
        <Heading as="h1" size="7" mb="5">
          Tasks
        </Heading>
        <TaskList />
      </Section>
    </Container>
  );
}
