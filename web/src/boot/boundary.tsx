import { Component, type ReactNode } from 'react';
import { StartupStatus } from './status';

export class WorkspaceBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <StartupStatus failed /> : this.props.children;
  }
}
