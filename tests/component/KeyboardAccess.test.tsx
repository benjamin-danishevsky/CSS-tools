import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import ItemList from "../../src/components/Sidebar/ItemList";
import TrackList from "../../src/components/Sidebar/TrackList";
import PresetMenu from "../../src/components/Toolbar/PresetMenu";
import { useGridStore } from "../../src/store/gridStore";

beforeEach(() => {
  act(() => {
    useGridStore.getState().addItem();
    useGridStore.getState().addItem();
    useGridStore.getState().selectItem(null);
  });
});

const button = (name: string) => screen.getByRole("button", { name });
const menuItem = (name: string) => screen.getByRole("menuitem", { name });
const presetsButton = () => button("Presets");

describe("Grid sidebar item rows", () => {
  it("are buttons that report whether they are selected", () => {
    render(<ItemList />);
    const row = button("Item 1");
    expect(row.tagName).toBe("BUTTON");
    expect(row).toHaveAttribute("aria-pressed", "false");
  });

  it("can be reached with Tab and selected with Enter", async () => {
    const user = userEvent.setup();
    render(<ItemList />);
    const [first] = useGridStore.getState().items;
    const row = button("Item 1");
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
    button("Item 2").focus();
    await user.keyboard(" ");
    expect(useGridStore.getState().selectedItemId).toBe(second.id);
  });

  it("keep the remove button outside the select button", async () => {
    const user = userEvent.setup();
    render(<ItemList />);
    const [first] = useGridStore.getState().items;
    const row = button("Item 1");
    const remove = button("Remove Item 1");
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
    button("Remove Item 1").focus();
    await user.keyboard("{Enter}");
    expect(button("Item 2")).toHaveFocus();
  });

  it("moves focus to the previous row when the last row is removed", async () => {
    const user = userEvent.setup();
    render(<ItemList />);
    button("Remove Item 2").focus();
    await user.keyboard("{Enter}");
    expect(button("Item 1")).toHaveFocus();
  });

  it("moves focus to + Add Item when no rows are left", async () => {
    const user = userEvent.setup();
    render(<ItemList />);
    button("Remove Item 1").focus();
    await user.keyboard("{Enter}");
    button("Remove Item 2").focus();
    await user.keyboard("{Enter}");
    expect(button("+ Add Item")).toHaveFocus();
  });
});

// Remove buttons are named by position, so the neighbour that takes a removed
// track's place takes its number too. The element is captured before removal.
describe("Removing a track with the keyboard", () => {
  it("moves focus to the next track's remove button", async () => {
    const user = userEvent.setup();
    render(<TrackList type="columns" />);
    const next = button("Remove column 2");
    button("Remove column 1").focus();
    await user.keyboard("{Enter}");
    expect(next).toHaveFocus();
    expect(next).toHaveAccessibleName("Remove column 1");
  });

  it("moves focus to the previous remove button when the last track is removed", async () => {
    const user = userEvent.setup();
    render(<TrackList type="rows" />);
    const previous = button("Remove row 2");
    button("Remove row 3").focus();
    await user.keyboard("{Enter}");
    expect(previous).toHaveFocus();
    expect(previous).toHaveAccessibleName("Remove row 2");
  });

  it("moves focus to Add column when no tracks are left", async () => {
    const user = userEvent.setup();
    render(<TrackList type="columns" />);
    for (let left = useGridStore.getState().columns.length; left > 0; left--) {
      button("Remove column 1").focus();
      await user.keyboard("{Enter}");
    }
    expect(useGridStore.getState().columns).toHaveLength(0);
    expect(button("Add column")).toHaveFocus();
  });
});

describe("Presets menu keyboard", () => {
  async function openMenu() {
    const user = userEvent.setup();
    render(<PresetMenu />);
    await user.click(presetsButton());
    return user;
  }

  it("focuses the first preset when it opens", async () => {
    await openMenu();
    expect(menuItem("Holy Grail")).toHaveFocus();
  });

  it("moves with ArrowDown and ArrowUp, wrapping at the ends", async () => {
    const user = await openMenu();
    await user.keyboard("{ArrowDown}");
    expect(menuItem("App Shell")).toHaveFocus();
    await user.keyboard("{ArrowUp}{ArrowUp}");
    expect(menuItem("Gallery")).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(menuItem("Holy Grail")).toHaveFocus();
  });

  it("jumps with Home and End", async () => {
    const user = await openMenu();
    await user.keyboard("{End}");
    expect(menuItem("Gallery")).toHaveFocus();
    await user.keyboard("{Home}");
    expect(menuItem("Holy Grail")).toHaveFocus();
  });

  it("loads the focused preset with Enter and returns focus to the button", async () => {
    const user = await openMenu();
    await user.keyboard("{ArrowDown}{ArrowDown}{Enter}");
    expect(useGridStore.getState().items.map((i) => i.label)).toContain(
      "Stats",
    );
    expect(screen.queryByRole("menu")).toBeNull();
    expect(presetsButton()).toHaveFocus();
  });

  it("closes with Escape and returns focus to the button", async () => {
    const user = await openMenu();
    await user.keyboard("{ArrowDown}{Escape}");
    expect(screen.queryByRole("menu")).toBeNull();
    expect(presetsButton()).toHaveFocus();
  });

  it("closes when Tab moves focus out of the menu", async () => {
    const user = await openMenu();
    await user.tab();
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("closes without stealing focus when clicking outside", async () => {
    const user = userEvent.setup();
    render(
      <>
        <PresetMenu />
        <button>elsewhere</button>
      </>,
    );
    await user.click(presetsButton());
    await user.click(screen.getByText("elsewhere"));
    expect(screen.queryByRole("menu")).toBeNull();
    expect(screen.getByText("elsewhere")).toHaveFocus();
  });
});
