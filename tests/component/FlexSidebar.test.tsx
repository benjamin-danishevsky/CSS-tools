import { beforeEach, describe, it, expect, vi } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import FlexSidebar from "../../src/components/FlexSidebar";
import { useFlexPage } from "../../src/store/pages";
import { flexRoot } from "../fixtures/pages";
import { useModeStore } from "../../src/store/modeStore";
import { GLOSSARY } from "../../src/lib/glossary";

// The page (selection, actions) with its root container's fields on top.
const state = () => ({ ...useFlexPage.getState(), ...flexRoot() });

// The flex components show the active page, so switch to it.
beforeEach(() => useModeStore.getState().setMode("flex"));

const labels = () => state().items.map((item) => item.label);
const button = (name: string) => screen.getByRole("button", { name });
const spin = (name: string) => screen.getByRole("spinbutton", { name });
const combo = (name: string) => screen.getByRole("combobox", { name });
const labelField = () => screen.getByRole("textbox", { name: "Label" });
const rows = () => within(screen.getByRole("list")).getAllByRole("button");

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
  describe("container controls", () => {
    it("writes every container select to the store", async () => {
      const user = setup();
      await user.selectOptions(combo("flex-direction"), "column");
      await user.selectOptions(combo("flex-wrap"), "wrap");
      await user.selectOptions(combo("justify-content"), "space-evenly");
      await user.selectOptions(combo("align-items"), "baseline");
      await user.selectOptions(combo("align-content"), "center");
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
      expect(combo("align-content")).toBeDisabled();
      expect(
        screen.getByText("Only applies when wrapping"),
      ).toBeInTheDocument();
      await user.selectOptions(combo("flex-wrap"), "wrap");
      expect(combo("align-content")).toBeEnabled();
      expect(screen.queryByText("Only applies when wrapping")).toBeNull();
    });

    it("sets row and column gap, with an empty field meaning 0", async () => {
      const user = setup();
      await user.clear(spin("Row gap"));
      expect(state().gap).toEqual({ row: 0, column: 8 });
      await user.type(spin("Row gap"), "12");
      await user.clear(spin("Column gap"));
      await user.type(spin("Column gap"), "4");
      expect(state().gap).toEqual({ row: 12, column: 4 });
    });

    it("never stores a negative gap and shows the stored value on blur", async () => {
      const user = setup();
      fireEvent.change(spin("Row gap"), { target: { value: "-3" } });
      expect(state().gap.row).toBe(0);
      await user.click(spin("Row gap"));
      await user.tab();
      expect(spin("Row gap")).toHaveValue(0);
    });

    it("shows a gap changed elsewhere", () => {
      setup();
      fireEvent.change(spin("Row gap"), { target: { value: "20" } });
      act(() => state().undo());
      expect(spin("Row gap")).toHaveValue(8);
    });

    it("uses the flex glossary keys only", () => {
      setup();
      // Grid and flex entries can share a term, so the definition shown is
      // what tells them apart.
      for (const key of [
        "flex-direction",
        "flex-wrap",
        "flex-justify-content",
        "flex-align-items",
        "flex-align-content",
        "flex-gap",
      ] as const) {
        const tip = button(`What is ${GLOSSARY[key].term}?`);
        fireEvent.focus(tip);
        expect(screen.getByRole("tooltip")).toHaveTextContent(
          GLOSSARY[key].short,
        );
        fireEvent.blur(tip);
      }
    });
  });

  describe("items", () => {
    it("marks the item list role=list so Safari keeps list semantics", () => {
      setup();
      expect(screen.getByRole("list")).toHaveAttribute("role", "list");
    });

    it("adds an item", async () => {
      const user = setup();
      await user.click(button("Add item"));
      expect(state().items).toHaveLength(4);
      expect(rows()).toHaveLength(4);
    });

    it("hides the editor until an item is selected", () => {
      setup();
      expect(
        screen.queryByRole("spinbutton", { name: "flex-grow" }),
      ).toBeNull();
    });

    it("selects a row with Enter", async () => {
      const user = setup();
      screen.getByRole("button", { name: "Item 3" }).focus();
      await user.keyboard("{Enter}");
      expect(state().selectedItemId).toBe(state().items[2].id);
      expect(labelField()).toHaveValue("Item 3");
    });

    it("edits label, grow, shrink and align-self", async () => {
      const user = setup();
      await selectRow(user, "Item 2");
      await user.type(spin("flex-grow"), "2");
      await user.clear(spin("flex-shrink"));
      await user.type(spin("flex-shrink"), "3");
      await user.selectOptions(combo("align-self"), "center");
      await user.clear(labelField());
      await user.type(labelField(), "Nav");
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
      const select = combo("align-self") as HTMLSelectElement;
      expect(select.options[0].value).toBe("");
      await user.selectOptions(select, "center");
      await user.selectOptions(select, "");
      expect(state().items[0]).not.toHaveProperty("alignSelf");
    });

    it("stores 0, never NaN, when grow is cleared", async () => {
      const user = setup();
      await selectRow(user, "Item 1");
      await user.type(spin("flex-grow"), "5");
      await user.clear(spin("flex-grow"));
      expect(state().items[0].grow).toBe(0);
    });

    it("shows the stored 0 when a negative grow is rejected", async () => {
      const user = setup();
      await selectRow(user, "Item 1");
      await user.clear(spin("flex-grow"));
      await user.type(spin("flex-grow"), "-3");
      expect(state().items[0].grow).toBe(0);
      expect((spin("flex-grow") as HTMLInputElement).value).not.toBe("-3");
    });

    it("replaces a rejected value at once when grow is already 0", async () => {
      const user = setup();
      await selectRow(user, "Item 1");
      fireEvent.change(spin("flex-grow"), { target: { value: "-3" } });
      expect(state().items[0].grow).toBe(0);
      expect((spin("flex-grow") as HTMLInputElement).value).toBe("0");
    });

    it("accepts a negative order", async () => {
      const user = setup();
      await selectRow(user, "Item 1");
      await user.clear(spin("order"));
      await user.type(spin("order"), "-2");
      expect(state().items[0].order).toBe(-2);
      expect(spin("order")).toHaveValue(-2);
    });

    it("does not carry a half-typed value to another item", async () => {
      const user = setup();
      await selectRow(user, "Item 1");
      fireEvent.change(spin("flex-grow"), { target: { value: "" } });
      await selectRow(user, "Item 2");
      expect(spin("flex-grow")).toHaveValue(0);
    });

    it("sets basis to 100 when leaving auto with no value", async () => {
      const user = setup();
      await selectRow(user, "Item 1");
      expect(spin("flex-basis")).toBeDisabled();
      await user.selectOptions(combo("Basis unit"), "px");
      expect(state().items[0].basis).toEqual({ value: 100, unit: "px" });
      expect(spin("flex-basis")).toBeEnabled();
    });

    it("keeps a 0 basis when switching between px and %", async () => {
      const user = setup();
      await selectRow(user, "Item 1");
      await user.selectOptions(combo("Basis unit"), "px");
      await user.clear(spin("flex-basis"));
      await user.selectOptions(combo("Basis unit"), "%");
      expect(state().items[0].basis).toEqual({ value: 0, unit: "%" });
    });

    it("removes the selected item and focuses Add item", async () => {
      const user = setup();
      await selectRow(user, "Item 2");
      await user.click(button("Remove item"));
      expect(labels()).toEqual(["Item 1", "Item 3"]);
      expect(state().selectedItemId).toBeNull();
      expect(
        screen.queryByRole("spinbutton", { name: "flex-grow" }),
      ).toBeNull();
      expect(button("Add item")).toHaveFocus();
    });

    it("hides the editor when the selection no longer exists", async () => {
      const user = setup();
      act(() => state().addItem());
      await selectRow(user, "Item 4");
      act(() => state().undo());
      expect(screen.queryByRole("textbox", { name: "Label" })).toBeNull();
      expect(
        screen.queryByRole("spinbutton", { name: "flex-grow" }),
      ).toBeNull();
      expect(screen.queryByRole("button", { name: "Remove item" })).toBeNull();
    });
  });

  describe("reordering", () => {
    it("moves an item later and disables moves at the ends", async () => {
      const user = setup();
      await selectRow(user, "Item 1");
      expect(button("Move earlier")).toBeDisabled();
      await user.click(button("Move later"));
      expect(labels()).toEqual(["Item 2", "Item 1", "Item 3"]);
      await selectRow(user, "Item 2");
      expect(button("Move earlier")).toBeDisabled();
      await selectRow(user, "Item 3");
      expect(button("Move later")).toBeDisabled();
    });

    it("keeps focus on a move button when one end is reached", async () => {
      const user = setup();
      await selectRow(user, "Item 2");
      await user.click(button("Move later"));
      expect(button("Move earlier")).toHaveFocus();
      await user.keyboard("{Enter}");
      await user.keyboard("{Enter}");
      expect(labels()).toEqual(["Item 2", "Item 1", "Item 3"]);
      expect(button("Move later")).toHaveFocus();
    });

    it("turns reordering off while any item has an order value", async () => {
      const user = setup();
      await selectRow(user, "Item 2");
      act(() => state().updateFlexItem(state().items[2].id, { order: 1 }));
      expect(button("Move earlier")).toBeDisabled();
      expect(button("Move later")).toBeDisabled();
      expect(button("Move later")).toHaveAccessibleDescription(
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
      act(() => state().updateFlexItem(state().items[1].id, { grow: 2 }));
      expect(scroll).toHaveBeenCalledTimes(2);
    } finally {
      delete (Element.prototype as Partial<Element>).scrollIntoView;
    }
  });

  it("uses the tertiary background for every select and input", async () => {
    const user = setup();
    await selectRow(user, "Item 1");
    const fields = screen
      .getByRole("complementary", { name: "Flexbox controls" })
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
      [button("Add item"), "hover:brightness-95"],
      [button("Move earlier"), "enabled:hover:bg-[var(--color-border)]"],
      [button("Move later"), "enabled:hover:bg-[var(--color-border)]"],
      [button("Remove item"), "hover:bg-[var(--color-border)]"],
    ];
    hovers.forEach(([button, className]) => {
      expect(button).toHaveClass(className);
      expect(button.style.backgroundColor).toBe("");
    });
  });
});
