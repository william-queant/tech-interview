import { Container, Section } from '@radix-ui/themes';

/** Empty page: mount feature components inside the Section. */
export function App() {
  return (
    <Container size="2" px="4">
      <Section size="2" />
    </Container>
  );
}
