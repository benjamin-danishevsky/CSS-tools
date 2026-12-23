import { Component } from "react";
import type { ComponentType, ReactNode } from "react";
import ErrorFallback from "./ErrorFallback";
import type { ErrorFallbackProps } from "./ErrorFallback";

interface ErrorBoundaryProps {
  name: string;
  children: ReactNode;
  FallbackComponent?: ComponentType<ErrorFallbackProps>;
}

interface ErrorBoundaryState {
  error: Error | null;
}

export default class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(thrown: unknown): ErrorBoundaryState {
    // Anything can be thrown; the fallback is promised an Error.
    return {
      error: thrown instanceof Error ? thrown : new Error(String(thrown)),
    };
  }

  resetErrorBoundary = () => {
    this.setState({ error: null });
  };

  render() {
    const { error } = this.state;
    const { name, children, FallbackComponent = ErrorFallback } = this.props;

    if (error === null) return children;

    return (
      <FallbackComponent
        error={error}
        name={name}
        resetErrorBoundary={this.resetErrorBoundary}
      />
    );
  }
}
