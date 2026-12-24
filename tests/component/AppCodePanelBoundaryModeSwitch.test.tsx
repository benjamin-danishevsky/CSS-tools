import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, act } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import App from "../../src/App";
import { useModeStore } from "../../src/store/modeStore";

vi.mock("../../src/lib/flexCssGenerator", () => ({
  flexContainerDeclarations: () => {
    throw new Error("flex code panel crashed");
  },
}));

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  act(() => {
    useModeStore.getState().setMode("flex");
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("App — code panel error boundary across mode switches", () => {
  it("a crashed flex code panel does not keep the grid output hidden", async () => {
    render(<App />);
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Something went wrong in the code panel.",
    );

    await userEvent.click(screen.getByRole("button", { name: "Grid" }));

    expect(screen.getByTestId("code-output")).toHaveTextContent(
      "display: grid;",
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
