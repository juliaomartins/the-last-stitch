import { Component, type ReactNode } from 'react';

type Props = { children: ReactNode };
type State = { failed: boolean };

/**
 * If a model fails to load, render nothing instead of breaking the scene; the caller's
 * fallback (such as the procedural creature) stays in place.
 */
export class ModelBoundary extends Component<Props, State> {
  override state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  override componentDidCatch(error: unknown) {
    console.warn('Model failed to load; keeping the fallback.', error);
  }

  override render() {
    return this.state.failed ? null : this.props.children;
  }
}
