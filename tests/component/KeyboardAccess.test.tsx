import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import ItemList from "../../src/components/Sidebar/ItemList";
import TrackList from "../../src/components/Sidebar/TrackList";
import PresetMenu from "../../src/components/Toolbar/PresetMenu";
import { useGridStore } from "../../src/store/gridStore";
import { useModeStore } from "../../src/store/modeStore";

beforeEach(() => {
  localStorage.clear();
  act(() => {
    useModeStore.getState().setMode("grid");
    useGridStore.getState().reset();
    useGridStore.getState().addItem();
    useGridStore.getState().addItem();
    useGridStore.getState().selectItem(null);
  });
});

describe("Grid sidebar item rows", () => {
  it("are buttons that report whether they are selected", () => {
    render(<ItemList />);
    const [first] = useGridStore.getState().items;
    const row = screen.getByTestId(`sidebar-item-${first.id}`);
    expect(row.tagName).toBe("BUTTON");
    expect(row).toHaveAttribute("aria-pressed", "false");
  });

  it("can be reached with Tab and selected with Enter", async () => {
    const user = userEvent.setup();
    render(<ItemList />);
    const [first] = useGridStore.getState().items;
    const row = screen.getByTestId(`sidebar-item-${first.id}`);
    // Tab order: "+ Add Item", then the first row.
    await user.tab();
    await user.tab();
    expect(row).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(useGridStore.getState().selectedItemId).toBe(first.id);
    expect(row).toHaveAttribute("aria-pressed", "true");
  });

  it("can be selected with Space", async () => {
    const user = userEvent.setup();
    render(<ItemList />);
    const second = useGridStore.getState().items[1];
    screen.getByTestId(`sidebar-item-${second.id}`).focus();
    await user.keyboard(" ");
    expect(useGridStore.getState().selectedItemId).toBe(second.id);
  });

  it("keep the remove button outside the select button", async () => {
    const user = userEvent.setup();
    render(<ItemList />);
    const [first] = useGridStore.getState().items;
    const row = screen.getByTestId(`sidebar-item-${first.id}`);
    const remove = screen.getByTestId(`remove-item-${first.id}`);
    expect(row.contains(remove)).toBe(false);
    await user.click(remove);
    expect(useGridStore.getState().items.map((i) => i.id)).not.toContain(
      first.id,
    );
    expect(useGridStore.getState().selectedItemId).toBeNull();
  });
});

describe("Removing a grid item with the keyboard", () => {
  it("moves focus to the next item's row", async () => {
    const user = userEvent.setup();
    render(<ItemList />);
    const [first, second] = useGridStore.getState().items;
    screen.getByTestId(`remove-item-${first.id}`).focus();
    await user.keyboard("{Enter}");
    expect(screen.getByTestId(`sidebar-item-${second.id}`)).toHaveFocus();
  });

  it("moves focus to the previous row when the last row is removed", async () => {
    const user = userEvent.setup();
    render(<ItemList />);
    const [first, second] = useGridStore.getState().items;
    screen.getByTestId(`remove-item-${second.id}`).focus();
    await user.keyboard("{Enter}");
    expect(screen.getByTestId(`sidebar-item-${first.id}`)).toHaveFocus();
  });

  it("moves focus to + Add Item when no rows are left", async () => {
    const user = userEvent.setup();
    render(<ItemList />);
    const [first, second] = useGridStore.getState().items;
    screen.getByTestId(`remove-item-${first.id}`).focus();
    await user.keyboard("{Enter}");
    screen.getByTestId(`remove-item-${second.id}`).focus();
    await user.keyboard("{Enter}");
    expect(screen.getByTestId("add-item-btn")).toHaveFocus();
  });
});

describe("Removing a track with the keyboard", () => {
  it("moves focus to the next track's remove button", async () => {
    const user = userEvent.setup();
    render(<TrackList type="columns" />);
    const [first, second] = useGridStore.getState().columns;
    screen.getByTestId(`remove-track-${first.id}`).focus();
    await user.keyboard("{Enter}");
    expect(screen.getByTestId(`remove-track-${second.id}`)).toHaveFocus();
  });

  it("moves focus to the previous remove button when the last track is removed", async () => {
    const user = userEvent.setup();
    render(<TrackList type="rows" />);
    const rows = useGridStore.getState().rows;
    const last = rows[rows.length - 1];
    const previous = rows[rows.length - 2];
    screen.getByTestId(`remove-track-${last.id}`).focus();
    await user.keyboard("{Enter}");
    expect(screen.getByTestId(`remove-track-${previous.id}`)).toHaveFocus();
  });

  it("moves focus to + Add when no tracks are left", async () => {
    const user = userEvent.setup();
    render(<TrackList type="columns" />);
    for (const column of useGridStore.getState().columns) {
      screen.getByTestId(`remove-track-${column.id}`).focus();
      await user.keyboard("{Enter}");
    }
    expect(useGridStore.getState().columns).toHaveLength(0);
    expect(screen.getByTestId("add-column-btn")).toHaveFocus();
  });
});

describe("Presets menu keyboard", () => {
  async function openMenu() {
    const user = userEvent.setup();
    render(<PresetMenu />);
    await user.click(screen.getByTestId("presets-btn"));
    return user;
  }

  it("focuses the first preset when it opens", async () => {
    await openMenu();
    expect(screen.getByTestId("preset-holy-grail")).toHaveFocus();
  });

  it("moves with ArrowDown and ArrowUp, wrapping at the ends", async () => {
    const user = await openMenu();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByTestId("preset-app-shell")).toHaveFocus();
    await user.keyboard("{ArrowUp}{ArrowUp}");
    expect(screen.getByTestId("preset-gallery")).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByTestId("preset-holy-grail")).toHaveFocus();
  });

  it("jumps with Home and End", async () => {
    const user = await openMenu();
    await user.keyboard("{End}");
    expect(screen.getByTestId("preset-gallery")).toHaveFocus();
    await user.keyboard("{Home}");
    expect(screen.getByTestId("preset-holy-grail")).toHaveFocus();
  });

  it("loads the focused preset with Enter and returns focus to the button", async () => {
    const user = await openMenu();
    await user.keyboard("{ArrowDown}{ArrowDown}{Enter}");
    expect(useGridStore.getState().items.map((i) => i.label)).toContain(
      "Stats",
    );
    expect(screen.queryByTestId("presets-menu")).toBeNull();
    expect(screen.getByTestId("presets-btn")).toHaveFocus();
  });

  it("closes with Escape and returns focus to the button", async () => {
    const user = await openMenu();
    await user.keyboard("{ArrowDown}{Escape}");
    expect(screen.queryByTestId("presets-menu")).toBeNull();
    expect(screen.getByTestId("presets-btn")).toHaveFocus();
  });

  it("closes when Tab moves focus out of the menu", async () => {
    const user = await openMenu();
    await user.tab();
    expect(screen.queryByTestId("presets-menu")).toBeNull();
  });

  it("closes without stealing focus when clicking outside", async () => {
    const user = userEvent.setup();
    render(
      <>
        <PresetMenu />
        <button>elsewhere</button>
      </>,
    );
    await user.click(screen.getByTestId("presets-btn"));
    await user.click(screen.getByText("elsewhere"));
    expect(screen.queryByTestId("presets-menu")).toBeNull();
    expect(screen.getByText("elsewhere")).toHaveFocus();
  });
});
