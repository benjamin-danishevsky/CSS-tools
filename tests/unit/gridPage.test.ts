import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { useGridPage } from "../../src/store/pages";
import { gridRoot } from "../fixtures/pages";

/** The grid page (selection, actions) with its root's fields on top. */
function getState() {
  return { ...useGridPage.getState(), ...gridRoot() };
}

function act(fn: () => void) {
  fn();
}

describe("grid page", () => {
  describe("initial state", () => {
    it("starts with 3 columns of 1fr", () => {
      const { columns } = getState();
      expect(columns).toHaveLength(3);
      columns.forEach((col) => {
        expect(col.value).toBe(1);
        expect(col.unit).toBe("fr");
      });
    });

    it("starts with 3 rows of 1fr", () => {
      const { rows } = getState();
      expect(rows).toHaveLength(3);
      rows.forEach((row) => {
        expect(row.value).toBe(1);
        expect(row.unit).toBe("fr");
      });
    });

    it("starts with 8px gap", () => {
      const { gap } = getState();
      expect(gap.row).toBe(8);
      expect(gap.column).toBe(8);
    });

    it("starts with stretch alignment", () => {
      const state = getState();
      expect(state.justifyItems).toBe("stretch");
      expect(state.alignItems).toBe("stretch");
      expect(state.justifyContent).toBe("stretch");
      expect(state.alignContent).toBe("stretch");
    });

    it("starts with no items", () => {
      expect(getState().items).toHaveLength(0);
    });

    it("starts with no selected item", () => {
      expect(getState().selectedItemId).toBeNull();
    });

    it("starts with no template areas", () => {
      expect(getState().gridTemplateAreas).toBeNull();
    });
  });

  describe("column actions", () => {
    it("addColumn adds a 1fr column by default", () => {
      act(() => getState().addColumn());
      expect(getState().columns).toHaveLength(4);
      const last = getState().columns[3];
      expect(last.value).toBe(1);
      expect(last.unit).toBe("fr");
    });

    it("addColumn accepts partial track definition", () => {
      act(() => getState().addColumn({ value: 200, unit: "px" }));
      const last = getState().columns[3];
      expect(last.value).toBe(200);
      expect(last.unit).toBe("px");
    });

    it("removeColumn removes by id", () => {
      const id = getState().columns[1].id;
      act(() => getState().removeColumn(id));
      expect(getState().columns).toHaveLength(2);
      expect(getState().columns.find((c) => c.id === id)).toBeUndefined();
    });
  });

  describe("row actions", () => {
    it("addRow adds a 1fr row by default", () => {
      act(() => getState().addRow());
      expect(getState().rows).toHaveLength(4);
      const last = getState().rows[3];
      expect(last.value).toBe(1);
      expect(last.unit).toBe("fr");
    });

    it("addRow accepts partial track definition", () => {
      act(() => getState().addRow({ value: 100, unit: "px" }));
      const last = getState().rows[3];
      expect(last.value).toBe(100);
      expect(last.unit).toBe("px");
    });

    it("removeRow removes by id", () => {
      const id = getState().rows[0].id;
      act(() => getState().removeRow(id));
      expect(getState().rows).toHaveLength(2);
      expect(getState().rows.find((r) => r.id === id)).toBeUndefined();
    });
  });

  describe("addTrack / removeTrack", () => {
    it.each(["columns", "rows"] as const)(
      "addTrack adds a 1fr track to %s by default",
      (type) => {
        act(() => getState().addTrack(type));
        expect(getState()[type]).toHaveLength(4);
        expect(getState()[type][3]).toMatchObject({ value: 1, unit: "fr" });
      },
    );

    it("addTrack uses the given value and unit", () => {
      act(() => getState().addTrack("rows", { value: 50, unit: "%" }));
      expect(getState().rows[3]).toMatchObject({ value: 50, unit: "%" });
      expect(getState().columns).toHaveLength(3);
    });

    it("addTrack gives the new track a fresh id", () => {
      act(() => getState().addTrack("columns"));
      const ids = [...getState().columns, ...getState().rows].map((t) => t.id);
      expect(new Set(ids).size).toBe(ids.length);
    });

    it("removeTrack removes only from the given list", () => {
      const columnId = getState().columns[0].id;
      act(() => getState().removeTrack("rows", columnId));
      expect(getState().columns).toHaveLength(3);
      expect(getState().rows).toHaveLength(3);
      act(() => getState().removeTrack("columns", columnId));
      expect(getState().columns.map((c) => c.id)).not.toContain(columnId);
      expect(getState().columns).toHaveLength(2);
    });
  });

  describe("updateTrack", () => {
    it("updates a column track value and unit", () => {
      const id = getState().columns[0].id;
      act(() =>
        getState().updateTrack("columns", id, { value: 200, unit: "px" }),
      );
      const updated = getState().columns.find((c) => c.id === id)!;
      expect(updated.value).toBe(200);
      expect(updated.unit).toBe("px");
    });

    it("updates a row track value only", () => {
      const id = getState().rows[0].id;
      act(() => getState().updateTrack("rows", id, { value: 2 }));
      const updated = getState().rows.find((r) => r.id === id)!;
      expect(updated.value).toBe(2);
      expect(updated.unit).toBe("fr");
    });
  });

  describe("gap", () => {
    it("setGap updates row gap only", () => {
      act(() => getState().setGap({ row: 16 }));
      expect(getState().gap.row).toBe(16);
      expect(getState().gap.column).toBe(8);
    });

    it("setGap updates column gap only", () => {
      act(() => getState().setGap({ column: 24 }));
      expect(getState().gap.row).toBe(8);
      expect(getState().gap.column).toBe(24);
    });

    it("setGap updates both", () => {
      act(() => getState().setGap({ row: 12, column: 12 }));
      expect(getState().gap).toEqual({ row: 12, column: 12 });
    });
  });

  describe("item actions", () => {
    it("addItem creates a new item spanning one cell", () => {
      act(() => getState().addItem());
      const items = getState().items;
      expect(items).toHaveLength(1);
      expect(items[0].gridColumnStart).toBe(1);
      expect(items[0].gridColumnEnd).toBe(2);
      expect(items[0].gridRowStart).toBe(1);
      expect(items[0].gridRowEnd).toBe(2);
      expect(items[0].label).toBeTruthy();
    });

    it("addItem assigns unique ids and labels", () => {
      act(() => getState().addItem());
      act(() => getState().addItem());
      const items = getState().items;
      expect(items[0].id).not.toBe(items[1].id);
      expect(items[0].label).not.toBe(items[1].label);
    });

    it("addItem assigns a color", () => {
      act(() => getState().addItem());
      expect(getState().items[0].color).toBeTruthy();
    });

    it("updateGridItem updates specific properties", () => {
      act(() => getState().addItem());
      const id = getState().items[0].id;
      act(() =>
        getState().updateGridItem(id, { gridColumnEnd: 3, label: "Header" }),
      );
      const item = getState().items.find((i) => i.id === id)!;
      expect(item.gridColumnEnd).toBe(3);
      expect(item.label).toBe("Header");
      expect(item.gridColumnStart).toBe(1);
    });

    it("removeItem removes by id", () => {
      act(() => getState().addItem());
      act(() => getState().addItem());
      const id = getState().items[0].id;
      act(() => getState().removeItem(id));
      expect(getState().items).toHaveLength(1);
      expect(getState().items.find((i) => i.id === id)).toBeUndefined();
    });

    it("removeItem clears selectedItemId if removed item was selected", () => {
      act(() => getState().addItem());
      const id = getState().items[0].id;
      act(() => getState().selectItem(id));
      expect(getState().selectedItemId).toBe(id);
      act(() => getState().removeItem(id));
      expect(getState().selectedItemId).toBeNull();
    });
  });

  // Requirement: grid actions sanitise their input the same way a saved layout
  // is repaired on reload, so the CSS output is always valid.
  describe("sanitising input", () => {
    describe("setGap", () => {
      it("turns a negative gap into 0", () => {
        act(() => getState().setGap({ row: -5 }));
        expect(getState().gap).toEqual({ row: 0, column: 8 });
      });

      it("turns a non-finite gap into 0", () => {
        act(() => getState().setGap({ row: NaN, column: Infinity }));
        expect(getState().gap).toEqual({ row: 0, column: 0 });
      });

      it("keeps a valid gap of 0 or more", () => {
        act(() => getState().setGap({ row: 0, column: 12.5 }));
        expect(getState().gap).toEqual({ row: 0, column: 12.5 });
      });
    });

    describe("updateTrack", () => {
      it("turns a negative track value into 0", () => {
        const id = getState().columns[0].id;
        act(() =>
          getState().updateTrack("columns", id, { value: -3, unit: "px" }),
        );
        expect(getState().columns[0]).toEqual({ id, value: 0, unit: "px" });
      });

      it("turns a NaN track value into 0", () => {
        const id = getState().rows[1].id;
        act(() => getState().updateTrack("rows", id, { value: NaN }));
        expect(getState().rows[1]).toEqual({ id, value: 0, unit: "fr" });
      });

      it("keeps a valid fractional value", () => {
        const id = getState().columns[2].id;
        act(() => getState().updateTrack("columns", id, { value: 2.5 }));
        expect(getState().columns[2].value).toBe(2.5);
      });

      it("leaves an auto track's unit alone when only the unit changes", () => {
        const id = getState().columns[0].id;
        act(() => getState().updateTrack("columns", id, { unit: "auto" }));
        expect(getState().columns[0]).toEqual({ id, value: 1, unit: "auto" });
      });
    });

    // Requirement: -0 is the same size as 0, so entering it where the value
    // is already 0 changes nothing and is not an undo step.
    describe("-0 sizes", () => {
      beforeEach(() => {
        vi.useFakeTimers();
      });
      afterEach(() => {
        vi.useRealTimers();
      });

      /** Steps recorded by `fn`, with undo grouping out of the way. */
      const stepsAdded = (fn: () => void) => {
        // History is capped at 50 steps, so start from empty.
        useGridPage.temporal.getState().clear();
        vi.advanceTimersByTime(1000);
        fn();
        return useGridPage.temporal.getState().pastStates.length;
      };

      it("setGap({ row: -0 }) when the row gap is 0 records no undo step", () => {
        act(() => getState().setGap({ row: 0 }));
        expect(stepsAdded(() => getState().setGap({ row: -0 }))).toBe(0);
        expect(getState().gap.row).toBe(0);
      });

      it("updateTrack value -0 on a 0 track records no undo step", () => {
        const id = getState().columns[0].id;
        act(() => getState().updateTrack("columns", id, { value: 0 }));
        expect(
          stepsAdded(() =>
            getState().updateTrack("columns", id, { value: -0 }),
          ),
        ).toBe(0);
        expect(getState().columns[0].value).toBe(0);
      });
    });

    describe("updateGridItem line numbers", () => {
      // Rule (same as the reload repair): lines are at least 1, a reversed
      // span is swapped, and an empty span is widened to one track.
      const addItem = () => {
        act(() => getState().addItem());
        return getState().items[0].id;
      };
      const spanOf = (id: string) => {
        const i = getState().items.find((item) => item.id === id)!;
        return [
          i.gridColumnStart,
          i.gridColumnEnd,
          i.gridRowStart,
          i.gridRowEnd,
        ];
      };

      it("widens an empty column span (end equal to start) to one track", () => {
        const id = addItem(); // 1 / 2
        act(() => getState().updateGridItem(id, { gridColumnEnd: 1 }));
        expect(spanOf(id)).toEqual([1, 2, 1, 2]);
      });

      it("swaps a reversed row span", () => {
        const id = addItem();
        act(() =>
          getState().updateGridItem(id, { gridRowStart: 4, gridRowEnd: 2 }),
        );
        expect(spanOf(id)).toEqual([1, 2, 2, 4]);
      });

      it("raises line 0 or a negative line to 1", () => {
        const id = addItem();
        act(() =>
          getState().updateGridItem(id, {
            gridColumnStart: 0,
            gridColumnEnd: 3,
          }),
        );
        act(() =>
          getState().updateGridItem(id, { gridRowStart: -2, gridRowEnd: -1 }),
        );
        expect(spanOf(id)).toEqual([1, 3, 1, 2]);
      });

      it("rounds a fractional line to an integer", () => {
        const id = addItem();
        act(() => getState().updateGridItem(id, { gridColumnEnd: 2.6 }));
        expect(spanOf(id)).toEqual([1, 3, 1, 2]);
      });

      it("ignores a non-finite line and keeps the current one", () => {
        const id = addItem();
        act(() =>
          getState().updateGridItem(id, {
            gridColumnEnd: NaN,
            gridRowEnd: Infinity,
          }),
        );
        expect(spanOf(id)).toEqual([1, 2, 1, 2]);
      });

      it("keeps a valid span unchanged", () => {
        const id = addItem();
        act(() =>
          getState().updateGridItem(id, {
            gridColumnStart: 2,
            gridColumnEnd: 4,
            gridRowStart: 3,
            gridRowEnd: 5,
          }),
        );
        expect(spanOf(id)).toEqual([2, 4, 3, 5]);
      });
    });
  });

  describe("selectItem", () => {
    it("selects an item by id", () => {
      act(() => getState().addItem());
      const id = getState().items[0].id;
      act(() => getState().selectItem(id));
      expect(getState().selectedItemId).toBe(id);
    });

    it("deselects when passed null", () => {
      act(() => getState().addItem());
      act(() => getState().selectItem(getState().items[0].id));
      act(() => getState().selectItem(null));
      expect(getState().selectedItemId).toBeNull();
    });
  });

  describe("setAlignment", () => {
    it("sets justifyItems", () => {
      act(() => getState().setAlignment("justifyItems", "center"));
      expect(getState().justifyItems).toBe("center");
    });

    it("sets alignContent", () => {
      act(() => getState().setAlignment("alignContent", "space-between"));
      expect(getState().alignContent).toBe("space-between");
    });
  });

  describe("gridTemplateAreas", () => {
    it("setGridTemplateAreas sets areas matrix", () => {
      const areas = [
        ["header", "header"],
        ["sidebar", "main"],
      ];
      act(() => getState().setGridTemplateAreas(areas));
      expect(getState().gridTemplateAreas).toEqual(areas);
    });

    it("setGridTemplateAreas clears with null", () => {
      act(() => getState().setGridTemplateAreas([["a", "b"]]));
      act(() => getState().setGridTemplateAreas(null));
      expect(getState().gridTemplateAreas).toBeNull();
    });

    it("updateAreaName updates a specific cell", () => {
      const areas = [
        ["header", "header"],
        ["sidebar", "main"],
      ];
      act(() => getState().setGridTemplateAreas(areas));
      act(() => getState().updateAreaName(0, 1, "nav"));
      expect(getState().gridTemplateAreas![0][1]).toBe("nav");
      expect(getState().gridTemplateAreas![0][0]).toBe("header");
    });

    // Requirement: updateAreaName only ever writes a cell that exists, with a
    // name a saved layout accepts on reload (a CSS identifier, or "." for an
    // empty cell). Anything else is ignored and leaves the areas as they were.
    describe("updateAreaName ignores bad input", () => {
      const areas = () => [
        ["header", "header"],
        ["sidebar", "main"],
      ];
      beforeEach(() => {
        act(() => getState().setGridTemplateAreas(areas()));
      });

      it.each([
        ["a row past the end", 2, 0],
        ["a negative row", -1, 0],
        ["a column past the end", 0, 2],
        ["a negative column", 0, -1],
        ["a fractional row", 0.5, 0],
      ])("ignores %s", (_case, row, col) => {
        const before = getState().gridTemplateAreas;
        expect(() => getState().updateAreaName(row, col, "nav")).not.toThrow();
        expect(getState().gridTemplateAreas).toBe(before);
        expect(getState().gridTemplateAreas).toEqual(areas());
      });

      it.each([
        ["an empty name", ""],
        ["a name starting with a digit", "2col"],
        ["a name with a space", "side bar"],
        ["a quoted name", '"main"'],
        ["two dots", ".."],
      ])("ignores %s", (_case, name) => {
        const before = getState().gridTemplateAreas;
        act(() => getState().updateAreaName(0, 1, name));
        expect(getState().gridTemplateAreas).toBe(before);
      });

      it.each([".", "main-2", "_aside", "-x"])("accepts %j", (name) => {
        act(() => getState().updateAreaName(1, 0, name));
        expect(getState().gridTemplateAreas![1][0]).toBe(name);
      });
    });
  });

  describe("reset", () => {
    it("resets to initial state", () => {
      act(() => getState().addColumn());
      act(() => getState().addItem());
      act(() => getState().setGap({ row: 99 }));
      act(() => getState().reset());

      expect(getState().columns).toHaveLength(3);
      expect(getState().items).toHaveLength(0);
      expect(getState().gap.row).toBe(8);
    });
  });

  describe("loadPreset", () => {
    // Guards the preset definitions against accidental change: the loaded
    // layout of each preset (ids removed, key order kept) must match the
    // snapshot taken from the original hand-written presets.
    const PRESET_KEYS = [
      "holy-grail",
      "app-shell",
      "dashboard",
      "blog",
      "split-screen",
      "hero-landing",
      "pricing",
      "kanban",
      "gallery",
    ] as const;

    const layoutWithoutIds = () => {
      const state = getState();
      return JSON.stringify(
        {
          columns: state.columns,
          rows: state.rows,
          gap: state.gap,
          justifyItems: state.justifyItems,
          alignItems: state.alignItems,
          justifyContent: state.justifyContent,
          alignContent: state.alignContent,
          items: state.items,
          selectedItemId: state.selectedItemId,
          gridTemplateAreas: state.gridTemplateAreas,
        },
        (key, value: unknown) => (key === "id" ? undefined : value),
        2,
      );
    };

    it.each(PRESET_KEYS)("%s preset layout is unchanged", (preset) => {
      act(() => getState().loadPreset(preset));
      expect(layoutWithoutIds()).toMatchSnapshot();
    });

    it("the initial layout is unchanged", () => {
      expect(layoutWithoutIds()).toMatchSnapshot();
    });

    it.each(PRESET_KEYS)("%s preset gets fresh, unique ids", (preset) => {
      act(() => getState().loadPreset(preset));
      const { columns, rows, items } = getState();
      const trackIds = [...columns, ...rows].map((t) => t.id);
      const itemIds = items.map((item) => item.id);
      trackIds.forEach((id) => expect(id).toMatch(/^track-\d+$/));
      itemIds.forEach((id) => expect(id).toMatch(/^item-\d+$/));
      expect(new Set([...trackIds, ...itemIds]).size).toBe(
        trackIds.length + itemIds.length,
      );
    });

    it("holy-grail preset loads a valid grid", () => {
      act(() => getState().loadPreset("holy-grail"));
      const state = getState();
      expect(state.columns.length).toBeGreaterThan(0);
      expect(state.rows.length).toBeGreaterThan(0);
      expect(state.items.length).toBeGreaterThan(0);
    });

    it("dashboard preset loads a valid grid", () => {
      act(() => getState().loadPreset("dashboard"));
      const state = getState();
      expect(state.columns.length).toBeGreaterThan(0);
      expect(state.items.length).toBeGreaterThan(0);
    });

    it("gallery preset loads a valid grid", () => {
      act(() => getState().loadPreset("gallery"));
      const state = getState();
      expect(state.columns.length).toBeGreaterThan(0);
      expect(state.items.length).toBeGreaterThan(0);
    });

    it("app-shell preset loads a header + sidebar + main layout", () => {
      act(() => getState().loadPreset("app-shell"));
      const state = getState();
      expect(state.columns).toHaveLength(2);
      expect(state.items.length).toBeGreaterThanOrEqual(3);
      expect(state.gridTemplateAreas).not.toBeNull();
    });

    it("blog preset loads a content + sidebar layout", () => {
      act(() => getState().loadPreset("blog"));
      const state = getState();
      expect(state.columns).toHaveLength(2);
      expect(state.rows).toHaveLength(3);
      expect(state.items.length).toBeGreaterThanOrEqual(4);
    });

    it("split-screen preset loads two equal halves", () => {
      act(() => getState().loadPreset("split-screen"));
      const state = getState();
      expect(state.columns).toHaveLength(2);
      expect(state.rows).toHaveLength(1);
      expect(state.items).toHaveLength(2);
    });

    it("hero-landing preset loads a hero + feature row", () => {
      act(() => getState().loadPreset("hero-landing"));
      const state = getState();
      expect(state.columns).toHaveLength(3);
      expect(state.rows).toHaveLength(3);
      expect(state.items.length).toBeGreaterThanOrEqual(5);
    });

    it("pricing preset loads three tier columns", () => {
      act(() => getState().loadPreset("pricing"));
      const state = getState();
      expect(state.columns).toHaveLength(3);
      expect(state.items).toHaveLength(3);
    });

    it("kanban preset loads three board columns", () => {
      act(() => getState().loadPreset("kanban"));
      const state = getState();
      expect(state.columns).toHaveLength(3);
      expect(state.items).toHaveLength(3);
    });

    it("every preset produces items positioned within its grid", () => {
      const presets = [
        "holy-grail",
        "app-shell",
        "dashboard",
        "blog",
        "split-screen",
        "hero-landing",
        "pricing",
        "kanban",
        "gallery",
      ] as const;
      presets.forEach((preset) => {
        act(() => getState().loadPreset(preset));
        const state = getState();
        const cols = state.columns.length;
        const rows = state.rows.length;
        state.items.forEach((item) => {
          expect(item.gridColumnStart).toBeGreaterThanOrEqual(1);
          expect(item.gridColumnEnd).toBeLessThanOrEqual(cols + 1);
          expect(item.gridColumnEnd).toBeGreaterThan(item.gridColumnStart);
          expect(item.gridRowStart).toBeGreaterThanOrEqual(1);
          expect(item.gridRowEnd).toBeLessThanOrEqual(rows + 1);
          expect(item.gridRowEnd).toBeGreaterThan(item.gridRowStart);
        });
      });
    });
  });

  describe("undo/redo", () => {
    it("undo reverts the last action", () => {
      act(() => getState().addColumn());
      expect(getState().columns).toHaveLength(4);
      act(() => getState().undo());
      expect(getState().columns).toHaveLength(3);
    });

    it("redo re-applies an undone action", () => {
      act(() => getState().addColumn());
      act(() => getState().undo());
      expect(getState().columns).toHaveLength(3);
      act(() => getState().redo());
      expect(getState().columns).toHaveLength(4);
    });
  });
});
