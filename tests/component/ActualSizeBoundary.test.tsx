import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../../src/App";
import { useModeStore } from "../../src/store/modeStore";
import type { GridContainer } from "../../src/types/layout";
import { seedPage } from "../fixtures/pages";

// Only the hidden page render used to measure Actual size crashes.
vi.mock("../../src/components/Canvas", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("../../src/components/Canvas")>();
  const Real = actual.default;
  return {
    default: (props: { staticRoot?: boolean }) => {
      if (props.staticRoot) throw new Error("measure layer crashed");
      return <Real {...props} />;
    },
  };
});

function page(): GridContainer {
  return {
    kind: "grid",
    columns: [{ id: "c1", value: 1, unit: "fr" }],
    rows: [{ id: "r1", value: 1, unit: "fr" }],
    gap: { row: 8, column: 8 },
    justifyItems: "stretch",
    alignItems: "stretch",
    justifyContent: "stretch",
    alignContent: "stretch",
    gridTemplateAreas: null,
    items: [
      {
        id: "h",
        label: "Header",
        color: "#000000",
        gridColumnStart: 1,
        gridColumnEnd: 2,
        gridRowStart: 1,
        gridRowEnd: 2,
        inner: {
          kind: "flex",
          direction: "row",
          wrap: "nowrap",
          justifyContent: "flex-start",
          alignItems: "stretch",
          alignContent: "stretch",
          gap: { row: 8, column: 8 },
          items: [
            {
              id: "a",
              label: "Logo",
              color: "#ffffff",
              grow: 0,
              shrink: 1,
              basis: { value: 0, unit: "auto" },
              order: 0,
            },
          ],
        },
      },
    ],
  };
}

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  useModeStore.setState({ mode: "grid" });
  seedPage("grid", page());
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Actual size — a crash in the hidden measuring layer", () => {
  it("is caught there and the rest of the editor keeps working", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<App />);
    await user.dblClick(screen.getByTestId("grid-item-h"));

    await user.click(screen.getByRole("button", { name: "Actual size" }));

    expect(screen.getByRole("navigation", { name: "Breadcrumb" })).toBeVisible();
    expect(screen.getByTestId("code-output")).toBeInTheDocument();
    // Turning it off brings the editable canvas back.
    await user.click(screen.getByRole("button", { name: "Actual size" }));
    expect(screen.getByTestId("flex-container")).toBeInTheDocument();
  });
});
