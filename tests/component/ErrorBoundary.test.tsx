import { render, screen, fireEvent } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ErrorBoundary from "../../src/components/ErrorBoundary";
import type { ErrorFallbackProps } from "../../src/components/ErrorFallback";

let shouldThrow = false;

function Bomb() {
  if (shouldThrow) throw new Error("boom");
  return <p>child content</p>;
}

function ThrowsString(): never {
  throw "plain string failure";
}

function CustomFallback({ error, name }: ErrorFallbackProps) {
  return (
    <p>
      custom {name}: {error.message}
    </p>
  );
}

describe("ErrorBoundary", () => {
  beforeEach(() => {
    shouldThrow = false;
    // React logs every caught error; keep the test output clean.
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders children when nothing throws", () => {
    render(
      <ErrorBoundary name="canvas">
        <Bomb />
      </ErrorBoundary>,
    );

    expect(screen.getByText("child content")).toBeInTheDocument();
    expect(screen.queryByTestId("error-fallback")).not.toBeInTheDocument();
  });

  it("shows the fallback for a throwing child and keeps siblings", () => {
    shouldThrow = true;

    render(
      <>
        <ErrorBoundary name="canvas">
          <Bomb />
        </ErrorBoundary>
        <p>sibling content</p>
      </>,
    );

    const fallback = screen.getByTestId("error-fallback");
    expect(fallback).toHaveTextContent("Something went wrong in the canvas.");
    expect(screen.getByRole("alert")).toBe(fallback);
    expect(
      screen.getByRole("button", { name: "Try again" }),
    ).toBeInTheDocument();
    expect(screen.getByText("sibling content")).toBeInTheDocument();
    expect(screen.queryByText("child content")).not.toBeInTheDocument();
  });

  it("renders the child again after Try again", () => {
    shouldThrow = true;
    render(
      <ErrorBoundary name="canvas">
        <Bomb />
      </ErrorBoundary>,
    );

    shouldThrow = false;
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(screen.getByText("child content")).toBeInTheDocument();
    expect(screen.queryByTestId("error-fallback")).not.toBeInTheDocument();
  });

  it("shows the fallback again if the child still throws on retry", () => {
    shouldThrow = true;
    render(
      <ErrorBoundary name="canvas">
        <Bomb />
      </ErrorBoundary>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(screen.getByTestId("error-fallback")).toBeInTheDocument();
  });

  it("uses a custom FallbackComponent when given", () => {
    shouldThrow = true;
    render(
      <ErrorBoundary name="sidebar" FallbackComponent={CustomFallback}>
        <Bomb />
      </ErrorBoundary>,
    );

    expect(screen.getByText("custom sidebar: boom")).toBeInTheDocument();
    expect(screen.queryByTestId("error-fallback")).not.toBeInTheDocument();
  });

  it("passes an Error to the fallback when a non-Error is thrown", () => {
    render(
      <ErrorBoundary name="canvas" FallbackComponent={CustomFallback}>
        <ThrowsString />
      </ErrorBoundary>,
    );

    expect(
      screen.getByText("custom canvas: plain string failure"),
    ).toBeInTheDocument();
  });
});
