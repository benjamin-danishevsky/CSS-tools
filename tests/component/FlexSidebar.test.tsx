import { describe, it, expect, beforeEach, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import FlexSidebar from "../../src/components/FlexSidebar";
import { useFlexStore } from "../../src/store/flexStore";

const state = () => useFlexStore.getState();
const labels = () => state().items.map((item) => item.label);
const byId = (id: string) => screen.getByTestId(id);
const rows = () => screen.getAllByTestId("flex-item-row");

function setup() {
  const user = userEvent.setup();
  render(<FlexSidebar />);
  return user;
}

async function selectRow(
  user: ReturnType<typeof userEvent.setup>,
  name: string,
) {
  await user.click(screen.getByRole("button", { name }));
}

describe("FlexSidebar", () => {
  beforeEach(() => {
    act(() => state().reset());
    useFlexStore.temporal.getState().clear();
    localStorage.clear();
  });

  describe("container controls", () => {
    it("writes every container select to the store", async () => {
      const user = setup();
      await user.selectOptions(byId("flex-direction-select"), "column");
      await user.selectOptions(byId("flex-wrap-select"), "wrap");
      await user.selectOptions(byId("flex-justify-select"), "space-evenly");
      await user.selectOptions(byId("flex-align-items-select"), "baseline");
      await user.selectOptions(byId("flex-align-content-select"), "center");
      expect(state()).toMatchObject({
        direction: "column",
        wrap: "wrap",
        justifyContent: "space-evenly",
        alignItems: "baseline",
        alignContent: "center",
      });
    });

    it("enables align-content only when wrapping", async () => {
      const user = setup();
      expect(byId("flex-align-content-select")).toBeDisabled();
      expect(
        screen.getByText("Only applies when wrapping"),
      ).toBeInTheDocument();
      await user.selectOptions(byId("flex-wrap-select"), "wrap");
      expect(byId("flex-align-content-select")).toBeEnabled();
      expect(screen.queryByText("Only applies when wrapping")).toBeNull();
    });

    it("sets row and column gap, with an empty field meaning 0", async () => {
      const user = setup();
      await user.clear(byId("flex-gap-row"));
      expect(state().gap).toEqual({ row: 0, column: 8 });
      await user.type(byId("flex-gap-row"), "12");
      await user.clear(byId("flex-gap-column"));
      await user.type(byId("flex-gap-column"), "4");
      expect(state().gap).toEqual({ row: 12, column: 4 });
    });

    it("never stores a negative gap and shows the stored value on blur", async () => {
      const user = setup();
      fireEvent.change(byId("flex-gap-row"), { target: { value: "-3" } });
      expect(state().gap.row).toBe(0);
      await user.click(byId("flex-gap-row"));
      await user.tab();
      expect(byId("flex-gap-row")).toHaveValue(0);
    });

    it("shows a gap changed elsewhere", () => {
      setup();
      fireEvent.change(byId("flex-gap-row"), { target: { value: "20" } });
      act(() => state().undo());
      expect(byId("flex-gap-row")).toHaveValue(8);
    });

    it("uses the flex glossary keys only", () => {
      setup();
      for (const key of [
        "flex-direction",
        "flex-wrap",
        "flex-justify-content",
        "flex-align-items",
        "flex-align-content",
        "flex-gap",
      ]) {
        expect(byId(`infotip-${key}`)).toBeInTheDocument();
      }
      expect(screen.queryByTestId("infotip-gap")).toBeNull();
    });
  });

  describe("items", () => {
    it("marks the item list role=list so Safari keeps list semantics", () => {
      setup();
      expect(screen.getByRole("list")).toHaveAttribute("role", "list");
    });

    it("adds an item", async () => {
      const user = setup();
      await user.click(byId("flex-add-item-btn"));
      expect(state().items).toHaveLength(4);
      expect(rows()).toHaveLength(4);
    });

    it("hides the editor until an item is selected", () => {
      setup();
      expect(screen.queryByTestId("flex-item-grow")).toBeNull();
    });

    it("selects a row with Enter", async () => {
      const user = setup();
      screen.getByRole("button", { name: "Item 3" }).focus();
      await user.keyboard("{Enter}");
      expect(state().selectedItemId).toBe(state().items[2].id);
      expect(byId("flex-item-label")).toHaveValue("Item 3");
    });

    it("edits label, grow, shrink and align-self", async () => {
      const user = setup();
      await selectRow(user, "Item 2");
      await user.type(byId("flex-item-grow"), "2");
      await user.clear(byId("flex-item-shrink"));
      await user.type(byId("flex-item-shrink"), "3");
      await user.selectOptions(byId("flex-item-align-self"), "center");
      await user.clear(byId("flex-item-label"));
      await user.type(byId("flex-item-label"), "Nav");
      expect(state().items[1]).toMatchObject({
        label: "Nav",
        grow: 2,
        shrink: 3,
        alignSelf: "center",
      });
    });

    it("unsets align-self with the empty first option", async () => {
      const user = setup();
      await selectRow(user, "Item 1");
      const select = byId("flex-item-align-self") as HTMLSelectElement;
      expect(select.options[0].value).toBe("");
      await user.selectOptions(select, "center");
      await user.selectOptions(select, "");
      expect(state().items[0]).not.toHaveProperty("alignSelf");
    });

    it("stores 0, never NaN, when grow is cleared", async () => {
      const user = setup();
      await selectRow(user, "Item 1");
      await user.type(byId("flex-item-grow"), "5");
      await user.clear(byId("flex-item-grow"));
      expect(state().items[0].grow).toBe(0);
    });

    it("shows the stored 0 when a negative grow is rejected", async () => {
      const user = setup();
      await selectRow(user, "Item 1");
      await user.clear(byId("flex-item-grow"));
      await user.type(byId("flex-item-grow"), "-3");
      expect(state().items[0].grow).toBe(0);
      expect((byId("flex-item-grow") as HTMLInputElement).value).not.toBe("-3");
    });

    it("replaces a rejected value at once when grow is already 0", async () => {
      const user = setup();
      await selectRow(user, "Item 1");
      fireEvent.change(byId("flex-item-grow"), { target: { value: "-3" } });
      expect(state().items[0].grow).toBe(0);
      expect((byId("flex-item-grow") as HTMLInputElement).value).toBe("0");
    });

    it("accepts a negative order", async () => {
      const user = setup();
      await selectRow(user, "Item 1");
      await user.clear(byId("flex-item-order"));
      await user.type(byId("flex-item-order"), "-2");
      expect(state().items[0].order).toBe(-2);
      expect(byId("flex-item-order")).toHaveValue(-2);
    });

    it("does not carry a half-typed value to another item", async () => {
      const user = setup();
      await selectRow(user, "Item 1");
      fireEvent.change(byId("flex-item-grow"), { target: { value: "" } });
      await selectRow(user, "Item 2");
      expect(byId("flex-item-grow")).toHaveValue(0);
    });

    it("sets basis to 100 when leaving auto with no value", async () => {
      const user = setup();
      await selectRow(user, "Item 1");
      expect(byId("flex-item-basis-value")).toBeDisabled();
      await user.selectOptions(byId("flex-item-basis-unit"), "px");
      expect(state().items[0].basis).toEqual({ value: 100, unit: "px" });
      expect(byId("flex-item-basis-value")).toBeEnabled();
    });

    it("keeps a 0 basis when switching between px and %", async () => {
      const user = setup();
      await selectRow(user, "Item 1");
      await user.selectOptions(byId("flex-item-basis-unit"), "px");
      await user.clear(byId("flex-item-basis-value"));
      await user.selectOptions(byId("flex-item-basis-unit"), "%");
      expect(state().items[0].basis).toEqual({ value: 0, unit: "%" });
    });

    it("removes the selected item and focuses Add item", async () => {
      const user = setup();
      await selectRow(user, "Item 2");
      await user.click(byId("flex-item-remove"));
      expect(labels()).toEqual(["Item 1", "Item 3"]);
      expect(state().selectedItemId).toBeNull();
      expect(screen.queryByTestId("flex-item-grow")).toBeNull();
      expect(byId("flex-add-item-btn")).toHaveFocus();
    });

    it("hides the editor when the selection no longer exists", async () => {
      const user = setup();
      act(() => state().addItem());
      await selectRow(user, "Item 4");
      act(() => state().undo());
      expect(screen.queryByTestId("flex-item-label")).toBeNull();
      expect(screen.queryByTestId("flex-item-grow")).toBeNull();
      expect(screen.queryByTestId("flex-item-remove")).toBeNull();
    });
  });

  describe("reordering", () => {
    it("moves an item later and disables moves at the ends", async () => {
      const user = setup();
      await selectRow(user, "Item 1");
      expect(byId("flex-item-move-up")).toBeDisabled();
      await user.click(byId("flex-item-move-down"));
      expect(labels()).toEqual(["Item 2", "Item 1", "Item 3"]);
      await selectRow(user, "Item 2");
      expect(byId("flex-item-move-up")).toBeDisabled();
      await selectRow(user, "Item 3");
      expect(byId("flex-item-move-down")).toBeDisabled();
    });

    it("keeps focus on a move button when one end is reached", async () => {
      const user = setup();
      await selectRow(user, "Item 2");
      await user.click(byId("flex-item-move-down"));
      expect(byId("flex-item-move-up")).toHaveFocus();
      await user.keyboard("{Enter}");
      await user.keyboard("{Enter}");
      expect(labels()).toEqual(["Item 2", "Item 1", "Item 3"]);
      expect(byId("flex-item-move-down")).toHaveFocus();
    });

    it("turns reordering off while any item has an order value", async () => {
      const user = setup();
      await selectRow(user, "Item 2");
      act(() => state().updateItem(state().items[2].id, { order: 1 }));
      expect(byId("flex-item-move-up")).toBeDisabled();
      expect(byId("flex-item-move-down")).toBeDisabled();
      expect(byId("flex-item-move-down")).toHaveAccessibleDescription(
        "Reordering is off while an item has an order value",
      );
    });
  });

  it("reaches every button by Tab, each with a name", async () => {
    const user = setup();
    await selectRow(user, "Item 2");
    const expected = [
      "Add item",
      "Item 1",
      "Item 2",
      "Item 3",
      "Move earlier",
      "Move later",
      "Remove item",
      "What is flex-direction?",
      "What is flex-grow?",
    ].map((name) => screen.getByRole("button", { name }));
    const buttons = screen.getAllByRole("button");
    for (const button of buttons) expect(button).toHaveAccessibleName();

    act(() => (document.activeElement as HTMLElement).blur());
    const reached = new Set<Element>();
    for (let i = 0; i < 60; i++) {
      await user.tab();
      reached.add(document.activeElement as Element);
    }
    for (const button of [...expected, ...buttons]) {
      expect(reached).toContain(button);
    }
  });
});

describe("FlexSidebar polish", () => {
  beforeEach(() => {
    act(() => state().reset());
    useFlexStore.temporal.getState().clear();
    localStorage.clear();
  });

  it("scrolls the item editor into view when the selection changes", async () => {
    const scroll = vi.fn();
    // jsdom has no scrollIntoView of its own, so it is defined, then removed.
    Element.prototype.scrollIntoView = scroll;
    try {
      const user = setup();
      expect(scroll).not.toHaveBeenCalled();

      await selectRow(user, "Item 1");
      expect(scroll).toHaveBeenCalledTimes(1);
      expect(scroll).toHaveBeenLastCalledWith({ block: "nearest" });

      // Selected from the canvas: the store changes without a row click.
      act(() => state().selectItem(state().items[1].id));
      expect(scroll).toHaveBeenCalledTimes(2);

      // Editing the selected item must not scroll again.
      act(() => state().updateItem(state().items[1].id, { grow: 2 }));
      expect(scroll).toHaveBeenCalledTimes(2);
    } finally {
      delete (Element.prototype as Partial<Element>).scrollIntoView;
    }
  });

  it("uses the tertiary background for every select and input", async () => {
    const user = setup();
    await selectRow(user, "Item 1");
    const fields = byId("flex-item-label")
      .closest("aside")!
      .querySelectorAll<HTMLElement>("select, input");
    expect(fields.length).toBeGreaterThan(10);
    fields.forEach((field) => {
      expect(field.style.backgroundColor).toBe("var(--color-bg-tertiary)");
    });
  });

  it("gives its buttons hover states that inline styles cannot override", async () => {
    const user = setup();
    await selectRow(user, "Item 1");
    const [selected, unselected] = rows();
    const hovers: [HTMLElement, string][] = [
      [selected, "group-hover:brightness-95"],
      [unselected, "group-hover:bg-[var(--color-bg-tertiary)]"],
      [byId("flex-add-item-btn"), "hover:brightness-95"],
      [byId("flex-item-move-up"), "enabled:hover:bg-[var(--color-border)]"],
      [byId("flex-item-move-down"), "enabled:hover:bg-[var(--color-border)]"],
      [byId("flex-item-remove"), "hover:bg-[var(--color-border)]"],
    ];
    hovers.forEach(([button, className]) => {
      expect(button).toHaveClass(className);
      expect(button.style.backgroundColor).toBe("");
    });
  });
});
