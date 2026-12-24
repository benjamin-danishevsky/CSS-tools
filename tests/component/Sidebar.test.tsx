import { describe, it, expect, vi } from "vitest";
import { act, render, screen, within, fireEvent } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import Sidebar from "../../src/components/Sidebar/Sidebar";
import { GLOSSARY, type TermKey } from "../../src/lib/glossary";
import { useGridPage } from "../../src/store/pages";
import { gridRoot } from "../fixtures/pages";

// The track sections have no accessible name, so a test id is the only way
// to scope to one of them (e.g. to count its inputs).
const section = (type: "columns" | "rows") =>
  within(screen.getByTestId(`${type}-section`));
const button = (name: string) => screen.getByRole("button", { name });
const spin = (name: string) => screen.getByRole("spinbutton", { name });
const combo = (name: string) => screen.getByRole("combobox", { name });
const itemList = () => within(screen.getByRole("list"));
const infoTip = (key: TermKey) => button(`What is ${GLOSSARY[key].term}?`);

describe("Sidebar", () => {
  describe("tracks section", () => {
    it("names the add buttons after their track type", () => {
      // Both buttons show "+ Add"; a screen reader needs to tell them apart.
      // The name keeps the visible word "Add" (WCAG 2.5.3 label in name).
      render(<Sidebar />);
      expect(
        section("columns").getByRole("button", { name: "Add column" }),
      ).toBeInTheDocument();
      expect(
        section("rows").getByRole("button", { name: "Add row" }),
      ).toBeInTheDocument();
    });

    it("renders column track list with correct count", () => {
      render(<Sidebar />);
      const trackInputs = section("columns").getAllByRole("spinbutton");
      expect(trackInputs).toHaveLength(3);
    });

    it("renders row track list with correct count", () => {
      render(<Sidebar />);
      const trackInputs = section("rows").getAllByRole("spinbutton");
      expect(trackInputs).toHaveLength(3);
    });

    it("adds a column when add column button is clicked", async () => {
      render(<Sidebar />);
      const btn = button("Add column");
      await userEvent.click(btn);
      expect(gridRoot().columns).toHaveLength(4);
    });

    it("removes a column when remove button is clicked", async () => {
      render(<Sidebar />);
      const removeBtns = section("columns").getAllByRole("button", {
        name: /^Remove column /,
      });
      await userEvent.click(removeBtns[0]);
      expect(gridRoot().columns).toHaveLength(2);
    });

    it("adds a row when add row button is clicked", async () => {
      render(<Sidebar />);
      const btn = button("Add row");
      await userEvent.click(btn);
      expect(gridRoot().rows).toHaveLength(4);
    });

    it("removes a row when remove button is clicked", async () => {
      render(<Sidebar />);
      const removeBtns = section("rows").getAllByRole("button", {
        name: /^Remove row /,
      });
      await userEvent.click(removeBtns[0]);
      expect(gridRoot().rows).toHaveLength(2);
    });

    it("updates track value when input changes", async () => {
      render(<Sidebar />);
      const firstInput = spin("Column 1 size");
      await userEvent.clear(firstInput);
      await userEvent.type(firstInput, "2");
      expect(gridRoot().columns[0].value).toBe(2);
    });

    it("updates track unit when select changes", async () => {
      render(<Sidebar />);
      await userEvent.selectOptions(combo("Column 1 unit"), "px");
      expect(gridRoot().columns[0].unit).toBe("px");
    });
  });

  describe("track control names", () => {
    it("names each column's size input and unit dropdown by position", () => {
      const [, second] = gridRoot().columns;
      useGridPage
        .getState()
        .updateTrack("columns", second.id, { value: 7, unit: "px" });
      render(<Sidebar />);
      expect(spin("Column 2 size")).toHaveValue(7);
      expect(combo("Column 2 unit")).toHaveValue("px");
    });

    it("names each row's size input and unit dropdown by position", () => {
      const [first] = gridRoot().rows;
      useGridPage
        .getState()
        .updateTrack("rows", first.id, { value: 30, unit: "%" });
      render(<Sidebar />);
      expect(spin("Row 1 size")).toHaveValue(30);
      expect(combo("Row 1 unit")).toHaveValue("%");
    });

    it("gives every remove button a distinct name", async () => {
      render(<Sidebar />);
      const { columns, rows } = gridRoot();
      await userEvent.click(button("Remove column 2"));
      expect(gridRoot().columns).toEqual([columns[0], columns[2]]);
      await userEvent.click(button("Remove row 3"));
      expect(gridRoot().rows).toEqual([rows[0], rows[1]]);
    });

    it("marks the add and remove buttons as type=button", () => {
      render(<Sidebar />);
      for (const type of ["columns", "rows"] as const) {
        const buttons = section(type).getAllByRole("button", {
          name: /^(Add (column|row)|Remove (column|row) )/,
        });
        // One Add button plus one Remove button per track
        expect(buttons).toHaveLength(gridRoot()[type].length + 1);
        for (const b of buttons) expect(b).toHaveAttribute("type", "button");
      }
    });
  });

  describe("gap section", () => {
    it("renders row gap input with current value", () => {
      render(<Sidebar />);
      expect(spin("Row")).toHaveValue(8);
    });

    it("renders column gap input with current value", () => {
      render(<Sidebar />);
      expect(spin("Column")).toHaveValue(8);
    });

    it("updates row gap when input changes", async () => {
      render(<Sidebar />);
      const input = spin("Row");
      await userEvent.clear(input);
      await userEvent.type(input, "16");
      expect(gridRoot().gap.row).toBe(16);
    });

    it("updates column gap when input changes", async () => {
      render(<Sidebar />);
      const input = spin("Column");
      await userEvent.clear(input);
      await userEvent.type(input, "24");
      expect(gridRoot().gap.column).toBe(24);
    });
  });

  describe("alignment section", () => {
    it("renders justify-items dropdown with current value", () => {
      render(<Sidebar />);
      expect(combo("justify-items")).toHaveValue("stretch");
    });

    it("updates justifyItems when dropdown changes", async () => {
      render(<Sidebar />);
      const select = combo("justify-items");
      await userEvent.selectOptions(select, "center");
      expect(gridRoot().justifyItems).toBe("center");
    });

    it("renders align-items dropdown", () => {
      render(<Sidebar />);
      expect(combo("align-items")).toBeInTheDocument();
    });

    it("renders justify-content dropdown", () => {
      render(<Sidebar />);
      expect(combo("justify-content")).toBeInTheDocument();
    });

    it("renders align-content dropdown", () => {
      render(<Sidebar />);
      expect(combo("align-content")).toBeInTheDocument();
    });

    it("updates alignContent when dropdown changes", async () => {
      render(<Sidebar />);
      const select = combo("align-content");
      await userEvent.selectOptions(select, "space-between");
      expect(gridRoot().alignContent).toBe("space-between");
    });

    it.each([
      ["justify-items", "justifyItems", "start"],
      ["align-items", "alignItems", "end"],
      ["justify-content", "justifyContent", "space-around"],
      ["align-content", "alignContent", "space-evenly"],
    ] as const)(
      "names the %s dropdown after its label",
      (name, property, value) => {
        useGridPage.getState().setAlignment(property, value);
        render(<Sidebar />);
        expect(combo(name)).toHaveValue(value);
      },
    );
  });

  describe("items section", () => {
    it("renders add item button", () => {
      render(<Sidebar />);
      expect(button("+ Add Item")).toBeInTheDocument();
    });

    it("adds an item when add button is clicked", async () => {
      render(<Sidebar />);
      await userEvent.click(button("+ Add Item"));
      expect(gridRoot().items).toHaveLength(1);
    });

    it("lists items after they are added", async () => {
      useGridPage.getState().addItem();
      useGridPage.getState().addItem();
      render(<Sidebar />);
      const itemEntries = itemList().getAllByRole("button", {
        name: /^Item \d+$/,
      });
      expect(itemEntries).toHaveLength(2);
    });

    it("selects an item when its entry is clicked", async () => {
      useGridPage.getState().addItem();
      const item = gridRoot().items[0];
      render(<Sidebar />);
      await userEvent.click(itemList().getByRole("button", { name: "Item 1" }));
      expect(useGridPage.getState().selectedItemId).toBe(item.id);
    });

    it("shows selected item edit controls", async () => {
      useGridPage.getState().addItem();
      const item = gridRoot().items[0];
      useGridPage.getState().selectItem(item.id);
      render(<Sidebar />);
      expect(spin("col start")).toBeInTheDocument();
      expect(spin("col end")).toBeInTheDocument();
      expect(spin("row start")).toBeInTheDocument();
      expect(spin("row end")).toBeInTheDocument();
    });

    it("updates item grid position from edit controls", async () => {
      useGridPage.getState().addItem();
      const item = gridRoot().items[0];
      useGridPage.getState().selectItem(item.id);
      render(<Sidebar />);
      const colEnd = spin("col end");
      fireEvent.change(colEnd, { target: { value: "3" } });
      expect(gridRoot().items[0].gridColumnEnd).toBe(3);
    });

    it("shows items as a list with hoverable rows", () => {
      useGridPage.getState().addItem();
      useGridPage.getState().addItem();
      const [first, second] = gridRoot().items;
      useGridPage.getState().selectItem(first.id);
      render(<Sidebar />);
      const rows = itemList().getAllByRole("listitem");
      expect(rows).toHaveLength(2);
      expect(itemList().getByRole("button", { name: first.label })).toHaveClass(
        "group-hover:brightness-95",
      );
      expect(
        itemList().getByRole("button", { name: second.label }),
      ).toHaveClass("group-hover:bg-[var(--color-bg-tertiary)]");
    });

    it("names an unlabelled item 'Untitled item'", () => {
      useGridPage.getState().addItem();
      const item = gridRoot().items[0];
      useGridPage.getState().updateGridItem(item.id, { label: "" });
      render(<Sidebar />);
      expect(
        itemList().getByRole("button", { name: "Untitled item" }),
      ).toHaveAttribute("aria-pressed", "false");
    });

    it("marks + Add Item as type=button", () => {
      render(<Sidebar />);
      expect(button("+ Add Item")).toHaveAttribute("type", "button");
    });

    it("removes an item when remove button is clicked", async () => {
      useGridPage.getState().addItem();
      render(<Sidebar />);
      const removeBtn = button("Remove Item 1");
      await userEvent.click(removeBtn);
      expect(gridRoot().items).toHaveLength(0);
    });

    it("gives the remove button a 24px target with its own hover style", () => {
      useGridPage.getState().addItem();
      const item = gridRoot().items[0];
      render(<Sidebar />);
      const removeBtn = screen.getByRole("button", {
        name: `Remove ${item.label}`,
      });
      // WCAG 2.2 target size (minimum) asks for 24x24 CSS px
      expect(removeBtn).toHaveClass("h-6", "w-6");
      expect(removeBtn.className).toMatch(/(^|\s)hover:/);
    });
  });

  describe("item list semantics", () => {
    it("marks the item list role=list so Safari keeps list semantics", () => {
      useGridPage.getState().addItem();
      render(<Sidebar />);
      expect(screen.getByRole("list")).toHaveAttribute("role", "list");
    });

    it("names the remove button 'Remove Untitled item' for an empty label", () => {
      useGridPage.getState().addItem();
      const item = gridRoot().items[0];
      useGridPage.getState().updateGridItem(item.id, { label: "" });
      render(<Sidebar />);
      expect(
        screen.getByRole("button", { name: "Remove Untitled item" }),
      ).toBeInTheDocument();
    });
  });

  describe("clearing a number field and retyping", () => {
    function selectItemSpanningColumns(start: number, end: number) {
      useGridPage.getState().addItem();
      const item = gridRoot().items[0];
      useGridPage.getState().updateGridItem(item.id, {
        gridColumnStart: start,
        gridColumnEnd: end,
      });
      useGridPage.getState().selectItem(item.id);
      return item.id;
    }

    const firstItem = () => gridRoot().items[0];

    it("does not move the item while col end is empty, then commits the typed value", async () => {
      const user = userEvent.setup();
      selectItemSpanningColumns(2, 3);
      const before = firstItem();
      render(<Sidebar />);
      const colEnd = screen.getByRole("spinbutton", { name: "col end" });

      await user.clear(colEnd);
      expect(colEnd).toHaveValue(null);
      expect(firstItem()).toEqual(before);

      await user.type(colEnd, "4");
      expect(firstItem()).toEqual({ ...before, gridColumnEnd: 4 });
      expect(colEnd).toHaveValue(4);
    });

    it("shows the stored line again when an emptied field loses focus", async () => {
      const user = userEvent.setup();
      selectItemSpanningColumns(2, 3);
      const before = firstItem();
      render(<Sidebar />);
      const colEnd = screen.getByRole("spinbutton", { name: "col end" });

      await user.clear(colEnd);
      await user.tab();
      expect(colEnd).toHaveValue(3);
      expect(firstItem()).toEqual(before);
    });

    it("does not commit an empty row start either", async () => {
      const user = userEvent.setup();
      selectItemSpanningColumns(2, 3);
      useGridPage
        .getState()
        .updateGridItem(firstItem().id, { gridRowStart: 2, gridRowEnd: 4 });
      const before = firstItem();
      render(<Sidebar />);
      const rowStart = screen.getByRole("spinbutton", { name: "row start" });

      await user.clear(rowStart);
      expect(firstItem()).toEqual(before);
      await user.type(rowStart, "3");
      expect(firstItem()).toEqual({ ...before, gridRowStart: 3 });
    });

    it("commits only the typed row gap, leaving column gap alone", async () => {
      const user = userEvent.setup();
      render(<Sidebar />);
      const rowGap = screen.getByRole("spinbutton", { name: "Row" });

      await user.clear(rowGap);
      expect(gridRoot().gap).toEqual({ row: 8, column: 8 });
      expect(rowGap).toHaveValue(null);

      await user.type(rowGap, "5");
      expect(gridRoot().gap).toEqual({ row: 5, column: 8 });
    });

    it("shows the stored gap again when an emptied gap field loses focus", async () => {
      const user = userEvent.setup();
      render(<Sidebar />);
      const columnGap = screen.getByRole("spinbutton", { name: "Column" });

      await user.clear(columnGap);
      await user.tab();
      expect(columnGap).toHaveValue(8);
      expect(gridRoot().gap).toEqual({ row: 8, column: 8 });
    });

    it("commits only the typed track size", async () => {
      const user = userEvent.setup();
      useGridPage
        .getState()
        .updateTrack("columns", gridRoot().columns[0].id, {
          value: 2,
        });
      const before = gridRoot().columns;
      render(<Sidebar />);
      const size = screen.getByRole("spinbutton", { name: "Column 1 size" });

      await user.clear(size);
      expect(gridRoot().columns).toEqual(before);
      expect(size).toHaveValue(null);

      await user.type(size, "3");
      expect(gridRoot().columns[0]).toEqual({
        ...before[0],
        value: 3,
      });
      expect(gridRoot().columns.slice(1)).toEqual(before.slice(1));
    });

    it("shows the stored track size again on blur after clearing", async () => {
      const user = userEvent.setup();
      const before = gridRoot().columns;
      render(<Sidebar />);
      const size = screen.getByRole("spinbutton", { name: "Column 1 size" });

      await user.clear(size);
      await user.tab();
      expect(size).toHaveValue(before[0].value);
      expect(gridRoot().columns).toEqual(before);
    });
  });

  describe("info tooltips", () => {
    it("shows a units explainer on the tracks section", () => {
      render(<Sidebar />);
      expect(infoTip("units")).toBeInTheDocument();
    });

    it("shows a gap explainer", () => {
      render(<Sidebar />);
      expect(infoTip("gap")).toBeInTheDocument();
    });

    it("shows an explainer on each alignment control", () => {
      render(<Sidebar />);
      expect(infoTip("justify-items")).toBeInTheDocument();
      expect(infoTip("align-items")).toBeInTheDocument();
      expect(infoTip("justify-content")).toBeInTheDocument();
      expect(infoTip("align-content")).toBeInTheDocument();
    });

    it("shows grid-lines and self-align explainers for a selected item", () => {
      useGridPage.getState().addItem();
      useGridPage.getState().selectItem(gridRoot().items[0].id);
      render(<Sidebar />);
      expect(infoTip("grid-lines")).toBeInTheDocument();
      expect(infoTip("self-align")).toBeInTheDocument();
    });
  });
});

// Design review M3: at 1024×768 the item editor (with "Edit inside" at its
// top) sits below the fold; selecting an item brings it into view.
describe("Sidebar — item editor scrolls into view", () => {
  it("scrolls the item editor into view when the selection changes", async () => {
    const scroll = vi.fn();
    // jsdom has no scrollIntoView of its own, so it is defined, then removed.
    Element.prototype.scrollIntoView = scroll;
    try {
      const page = () => useGridPage.getState();
      act(() => {
        page().addItem();
        page().addItem();
      });
      render(<Sidebar />);
      expect(scroll).not.toHaveBeenCalled();

      const [first, second] = gridRoot().items;
      await userEvent.click(screen.getByTestId(`sidebar-item-${first.id}`));
      expect(scroll).toHaveBeenCalledTimes(1);
      expect(scroll).toHaveBeenLastCalledWith({ block: "nearest" });

      // Selected from the canvas: the store changes without a row click.
      act(() => page().selectItem(second.id));
      expect(scroll).toHaveBeenCalledTimes(2);

      // Editing the selected item must not scroll again.
      act(() => page().updateGridItem(second.id, { gridRowEnd: 3 }));
      expect(scroll).toHaveBeenCalledTimes(2);
    } finally {
      delete (Element.prototype as Partial<Element>).scrollIntoView;
    }
  });
});
