import { ExclamationTriangleIcon } from '@radix-ui/react-icons';
import { Button, Callout, Flex } from '@radix-ui/themes';
import { Component, type ReactNode } from 'react';

type Props = { children: ReactNode };
type State = { error?: Error };

/**
 * Catches errors thrown while rendering its children and shows a retry button instead of a
 * blank page. React already logs the error to the console. Only class components can do this.
 */
export class ErrorBoundary extends Component<Props, State> {
  override state: State = {};

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  override render() {
    if (!this.state.error) return this.props.children;

    return (
      <Callout.Root color="red" role="alert">
        <Callout.Icon>
          <ExclamationTriangleIcon />
        </Callout.Icon>
        <Flex direction="column" gap="2" align="start">
          <Callout.Text>Something went wrong: {this.state.error.message}</Callout.Text>
          <Button variant="soft" color="red" onClick={() => this.setState({ error: undefined })}>
            Try again
          </Button>
        </Flex>
      </Callout.Root>
    );
  }
}
