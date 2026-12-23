import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, within, fireEvent } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import Sidebar from "../../src/components/Sidebar/Sidebar";
import { useGridStore } from "../../src/store/gridStore";

function resetStore() {
  useGridStore.getState().reset();
}

describe("Sidebar", () => {
  beforeEach(() => {
    resetStore();
  });

  describe("tracks section", () => {
    it("renders column track list with correct count", () => {
      render(<Sidebar />);
      const section = screen.getByTestId("columns-section");
      const trackInputs = within(section).getAllByTestId(/^track-value-/);
      expect(trackInputs).toHaveLength(3);
    });

    it("renders row track list with correct count", () => {
      render(<Sidebar />);
      const section = screen.getByTestId("rows-section");
      const trackInputs = within(section).getAllByTestId(/^track-value-/);
      expect(trackInputs).toHaveLength(3);
    });

    it("adds a column when add column button is clicked", async () => {
      render(<Sidebar />);
      const btn = screen.getByTestId("add-column-btn");
      await userEvent.click(btn);
      expect(useGridStore.getState().columns).toHaveLength(4);
    });

    it("removes a column when remove button is clicked", async () => {
      render(<Sidebar />);
      const section = screen.getByTestId("columns-section");
      const removeBtns = within(section).getAllByTestId(/^remove-track-/);
      await userEvent.click(removeBtns[0]);
      expect(useGridStore.getState().columns).toHaveLength(2);
    });

    it("adds a row when add row button is clicked", async () => {
      render(<Sidebar />);
      const btn = screen.getByTestId("add-row-btn");
      await userEvent.click(btn);
      expect(useGridStore.getState().rows).toHaveLength(4);
    });

    it("removes a row when remove button is clicked", async () => {
      render(<Sidebar />);
      const section = screen.getByTestId("rows-section");
      const removeBtns = within(section).getAllByTestId(/^remove-track-/);
      await userEvent.click(removeBtns[0]);
      expect(useGridStore.getState().rows).toHaveLength(2);
    });

    it("updates track value when input changes", async () => {
      render(<Sidebar />);
      const section = screen.getByTestId("columns-section");
      const inputs = within(section).getAllByTestId(/^track-value-/);
      const firstInput = inputs[0] as HTMLInputElement;
      await userEvent.clear(firstInput);
      await userEvent.type(firstInput, "2");
      expect(useGridStore.getState().columns[0].value).toBe(2);
    });

    it("updates track unit when select changes", async () => {
      render(<Sidebar />);
      const section = screen.getByTestId("columns-section");
      const selects = within(section).getAllByTestId(/^track-unit-/);
      await userEvent.selectOptions(selects[0], "px");
      expect(useGridStore.getState().columns[0].unit).toBe("px");
    });
  });

  describe("track control names", () => {
    it("names each column's size input and unit dropdown by position", () => {
      render(<Sidebar />);
      const [, second] = useGridStore.getState().columns;
      expect(screen.getByRole("spinbutton", { name: "Column 2 size" })).toBe(
        screen.getByTestId(`track-value-${second.id}`),
      );
      expect(screen.getByRole("combobox", { name: "Column 2 unit" })).toBe(
        screen.getByTestId(`track-unit-${second.id}`),
      );
    });

    it("names each row's size input and unit dropdown by position", () => {
      render(<Sidebar />);
      const [first] = useGridStore.getState().rows;
      expect(screen.getByRole("spinbutton", { name: "Row 1 size" })).toBe(
        screen.getByTestId(`track-value-${first.id}`),
      );
      expect(screen.getByRole("combobox", { name: "Row 1 unit" })).toBe(
        screen.getByTestId(`track-unit-${first.id}`),
      );
    });

    it("gives every remove button a distinct name", () => {
      render(<Sidebar />);
      const columns = useGridStore.getState().columns;
      const rows = useGridStore.getState().rows;
      expect(screen.getByRole("button", { name: "Remove column 2" })).toBe(
        screen.getByTestId(`remove-track-${columns[1].id}`),
      );
      expect(screen.getByRole("button", { name: "Remove row 3" })).toBe(
        screen.getByTestId(`remove-track-${rows[2].id}`),
      );
    });

    it("marks the add and remove buttons as type=button", () => {
      render(<Sidebar />);
      for (const section of ["columns-section", "rows-section"]) {
        const buttons = within(screen.getByTestId(section)).getAllByRole(
          "button",
          { name: /^(\+ Add|Remove )/ },
        );
        expect(buttons.length).toBeGreaterThan(0);
        for (const b of buttons) expect(b).toHaveAttribute("type", "button");
      }
    });
  });

  describe("gap section", () => {
    it("renders row gap input with current value", () => {
      render(<Sidebar />);
      const input = screen.getByTestId("row-gap-input") as HTMLInputElement;
      expect(input.value).toBe("8");
    });

    it("renders column gap input with current value", () => {
      render(<Sidebar />);
      const input = screen.getByTestId("column-gap-input") as HTMLInputElement;
      expect(input.value).toBe("8");
    });

    it("updates row gap when input changes", async () => {
      render(<Sidebar />);
      const input = screen.getByTestId("row-gap-input");
      await userEvent.clear(input);
      await userEvent.type(input, "16");
      expect(useGridStore.getState().gap.row).toBe(16);
    });

    it("updates column gap when input changes", async () => {
      render(<Sidebar />);
      const input = screen.getByTestId("column-gap-input");
      await userEvent.clear(input);
      await userEvent.type(input, "24");
      expect(useGridStore.getState().gap.column).toBe(24);
    });
  });

  describe("alignment section", () => {
    it("renders justify-items dropdown with current value", () => {
      render(<Sidebar />);
      const select = screen.getByTestId(
        "align-justifyItems",
      ) as HTMLSelectElement;
      expect(select.value).toBe("stretch");
    });

    it("updates justifyItems when dropdown changes", async () => {
      render(<Sidebar />);
      const select = screen.getByTestId("align-justifyItems");
      await userEvent.selectOptions(select, "center");
      expect(useGridStore.getState().justifyItems).toBe("center");
    });

    it("renders align-items dropdown", () => {
      render(<Sidebar />);
      expect(screen.getByTestId("align-alignItems")).toBeInTheDocument();
    });

    it("renders justify-content dropdown", () => {
      render(<Sidebar />);
      expect(screen.getByTestId("align-justifyContent")).toBeInTheDocument();
    });

    it("renders align-content dropdown", () => {
      render(<Sidebar />);
      expect(screen.getByTestId("align-alignContent")).toBeInTheDocument();
    });

    it("updates alignContent when dropdown changes", async () => {
      render(<Sidebar />);
      const select = screen.getByTestId("align-alignContent");
      await userEvent.selectOptions(select, "space-between");
      expect(useGridStore.getState().alignContent).toBe("space-between");
    });

    it.each([
      ["justify-items", "align-justifyItems"],
      ["align-items", "align-alignItems"],
      ["justify-content", "align-justifyContent"],
      ["align-content", "align-alignContent"],
    ])("names the %s dropdown after its label", (name, testId) => {
      render(<Sidebar />);
      const select = screen.getByRole("combobox", { name });
      expect(select).toBe(screen.getByTestId(testId));
    });
  });

  describe("items section", () => {
    it("renders add item button", () => {
      render(<Sidebar />);
      expect(screen.getByTestId("add-item-btn")).toBeInTheDocument();
    });

    it("adds an item when add button is clicked", async () => {
      render(<Sidebar />);
      await userEvent.click(screen.getByTestId("add-item-btn"));
      expect(useGridStore.getState().items).toHaveLength(1);
    });

    it("lists items after they are added", async () => {
      useGridStore.getState().addItem();
      useGridStore.getState().addItem();
      render(<Sidebar />);
      const itemEntries = screen.getAllByTestId(/^sidebar-item-/);
      expect(itemEntries).toHaveLength(2);
    });

    it("selects an item when its entry is clicked", async () => {
      useGridStore.getState().addItem();
      const item = useGridStore.getState().items[0];
      render(<Sidebar />);
      await userEvent.click(screen.getByTestId(`sidebar-item-${item.id}`));
      expect(useGridStore.getState().selectedItemId).toBe(item.id);
    });

    it("shows selected item edit controls", async () => {
      useGridStore.getState().addItem();
      const item = useGridStore.getState().items[0];
      useGridStore.getState().selectItem(item.id);
      render(<Sidebar />);
      expect(screen.getByTestId("item-col-start")).toBeInTheDocument();
      expect(screen.getByTestId("item-col-end")).toBeInTheDocument();
      expect(screen.getByTestId("item-row-start")).toBeInTheDocument();
      expect(screen.getByTestId("item-row-end")).toBeInTheDocument();
    });

    it("updates item grid position from edit controls", async () => {
      useGridStore.getState().addItem();
      const item = useGridStore.getState().items[0];
      useGridStore.getState().selectItem(item.id);
      render(<Sidebar />);
      const colEnd = screen.getByTestId("item-col-end") as HTMLInputElement;
      fireEvent.change(colEnd, { target: { value: "3" } });
      expect(useGridStore.getState().items[0].gridColumnEnd).toBe(3);
    });

    it("shows items as a list with hoverable rows", () => {
      useGridStore.getState().addItem();
      useGridStore.getState().addItem();
      const [first, second] = useGridStore.getState().items;
      useGridStore.getState().selectItem(first.id);
      render(<Sidebar />);
      const rows = within(screen.getByRole("list")).getAllByRole("listitem");
      expect(rows).toHaveLength(2);
      expect(screen.getByTestId(`sidebar-item-${first.id}`)).toHaveClass(
        "group-hover:brightness-95",
      );
      expect(screen.getByTestId(`sidebar-item-${second.id}`)).toHaveClass(
        "group-hover:bg-[var(--color-bg-tertiary)]",
      );
    });

    it("names an unlabelled item 'Untitled item'", () => {
      useGridStore.getState().addItem();
      const item = useGridStore.getState().items[0];
      useGridStore.getState().updateItem(item.id, { label: "" });
      render(<Sidebar />);
      expect(
        screen.getByTestId(`sidebar-item-${item.id}`),
      ).toHaveAccessibleName("Untitled item");
    });

    it("marks + Add Item as type=button", () => {
      render(<Sidebar />);
      expect(screen.getByTestId("add-item-btn")).toHaveAttribute(
        "type",
        "button",
      );
    });

    it("removes an item when remove button is clicked", async () => {
      useGridStore.getState().addItem();
      const item = useGridStore.getState().items[0];
      render(<Sidebar />);
      const removeBtn = screen.getByTestId(`remove-item-${item.id}`);
      await userEvent.click(removeBtn);
      expect(useGridStore.getState().items).toHaveLength(0);
    });

    it("gives the remove button a 24px target with its own hover style", () => {
      useGridStore.getState().addItem();
      const item = useGridStore.getState().items[0];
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
      useGridStore.getState().addItem();
      render(<Sidebar />);
      expect(screen.getByRole("list")).toHaveAttribute("role", "list");
    });

    it("names the remove button 'Remove Untitled item' for an empty label", () => {
      useGridStore.getState().addItem();
      const item = useGridStore.getState().items[0];
      useGridStore.getState().updateItem(item.id, { label: "" });
      render(<Sidebar />);
      expect(
        screen.getByRole("button", { name: "Remove Untitled item" }),
      ).toBeInTheDocument();
    });
  });

  describe("clearing a number field and retyping", () => {
    function selectItemSpanningColumns(start: number, end: number) {
      useGridStore.getState().addItem();
      const item = useGridStore.getState().items[0];
      useGridStore
        .getState()
        .updateItem(item.id, { gridColumnStart: start, gridColumnEnd: end });
      useGridStore.getState().selectItem(item.id);
      return item.id;
    }

    const firstItem = () => useGridStore.getState().items[0];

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
      useGridStore
        .getState()
        .updateItem(firstItem().id, { gridRowStart: 2, gridRowEnd: 4 });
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
      expect(useGridStore.getState().gap).toEqual({ row: 8, column: 8 });
      expect(rowGap).toHaveValue(null);

      await user.type(rowGap, "5");
      expect(useGridStore.getState().gap).toEqual({ row: 5, column: 8 });
    });

    it("shows the stored gap again when an emptied gap field loses focus", async () => {
      const user = userEvent.setup();
      render(<Sidebar />);
      const columnGap = screen.getByRole("spinbutton", { name: "Column" });

      await user.clear(columnGap);
      await user.tab();
      expect(columnGap).toHaveValue(8);
      expect(useGridStore.getState().gap).toEqual({ row: 8, column: 8 });
    });

    it("commits only the typed track size", async () => {
      const user = userEvent.setup();
      useGridStore
        .getState()
        .updateTrack("columns", useGridStore.getState().columns[0].id, {
          value: 2,
        });
      const before = useGridStore.getState().columns;
      render(<Sidebar />);
      const size = screen.getByRole("spinbutton", { name: "Column 1 size" });

      await user.clear(size);
      expect(useGridStore.getState().columns).toEqual(before);
      expect(size).toHaveValue(null);

      await user.type(size, "3");
      expect(useGridStore.getState().columns[0]).toEqual({
        ...before[0],
        value: 3,
      });
      expect(useGridStore.getState().columns.slice(1)).toEqual(before.slice(1));
    });

    it("shows the stored track size again on blur after clearing", async () => {
      const user = userEvent.setup();
      const before = useGridStore.getState().columns;
      render(<Sidebar />);
      const size = screen.getByRole("spinbutton", { name: "Column 1 size" });

      await user.clear(size);
      await user.tab();
      expect(size).toHaveValue(before[0].value);
      expect(useGridStore.getState().columns).toEqual(before);
    });
  });

  describe("info tooltips", () => {
    it("shows a units explainer on the tracks section", () => {
      render(<Sidebar />);
      expect(screen.getByTestId("infotip-units")).toBeInTheDocument();
    });

    it("shows a gap explainer", () => {
      render(<Sidebar />);
      expect(screen.getByTestId("infotip-gap")).toBeInTheDocument();
    });

    it("shows an explainer on each alignment control", () => {
      render(<Sidebar />);
      expect(screen.getByTestId("infotip-justify-items")).toBeInTheDocument();
      expect(screen.getByTestId("infotip-align-items")).toBeInTheDocument();
      expect(screen.getByTestId("infotip-justify-content")).toBeInTheDocument();
      expect(screen.getByTestId("infotip-align-content")).toBeInTheDocument();
    });

    it("shows grid-lines and self-align explainers for a selected item", () => {
      useGridStore.getState().addItem();
      useGridStore.getState().selectItem(useGridStore.getState().items[0].id);
      render(<Sidebar />);
      expect(screen.getByTestId("infotip-grid-lines")).toBeInTheDocument();
      expect(screen.getByTestId("infotip-self-align")).toBeInTheDocument();
    });
  });
});
