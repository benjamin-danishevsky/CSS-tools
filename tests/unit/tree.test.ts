import { describe, it, expect } from "vitest";
import {
  activeContainer,
  canHaveInner,
  collectIds,
  findRootItem,
  innerContainers,
  setInner,
  updateContainerAt,
} from "../../src/lib/tree";
import { MAX_NESTING_DEPTH } from "../../src/types/layout";
import type {
  FlexContainer,
  FlexItemNode,
  GridContainer,
  GridItemNode,
} from "../../src/types/layout";

function flexItem(id: string): FlexItemNode {
  return {
    id,
    label: id,
    color: "#000000",
    grow: 0,
    shrink: 1,
    basis: { value: 0, unit: "auto" },
    order: 0,
  };
}

function flex(items: FlexItemNode[]): FlexContainer {
  return {
    kind: "flex",
    direction: "row",
    wrap: "nowrap",
    justifyContent: "flex-start",
    alignItems: "stretch",
    alignContent: "stretch",
    gap: { row: 8, column: 8 },
    items,
  };
}

function gridItem(id: string, inner?: FlexContainer): GridItemNode {
  return {
    id,
    label: id,
    color: "#000000",
    gridColumnStart: 1,
    gridColumnEnd: 2,
    gridRowStart: 1,
    gridRowEnd: 2,
    ...(inner && { inner }),
  };
}

const trackIds = ["track-1", "track-2", "track-3"];

function makeRoot(): GridContainer {
  return {
    kind: "grid",
    columns: [
      { id: "track-1", value: 1, unit: "fr" },
      { id: "track-2", value: 1, unit: "fr" },
    ],
    rows: [{ id: "track-3", value: 1, unit: "fr" }],
    gap: { row: 8, column: 8 },
    justifyItems: "stretch",
    alignItems: "stretch",
    justifyContent: "stretch",
    alignContent: "stretch",
    gridTemplateAreas: null,
    items: [gridItem("a", flex([flexItem("a1"), flexItem("a2")])), gridItem("b")],
  };
}

const someFlex = flex([flexItem("x")]);

describe("tree helpers", () => {
  it("allows one level of nesting", () => {
    expect(MAX_NESTING_DEPTH).toBe(1);
  });

  it("findRootItem finds root items only", () => {
    const root = makeRoot();
    expect(findRootItem(root, "b")).toBe(root.items[1]);
    expect(findRootItem(root, "a1")).toBeUndefined();
    expect(findRootItem(root, "")).toBeUndefined();
  });

  it("activeContainer returns the root for null and the inner for an item id", () => {
    const root = makeRoot();
    expect(activeContainer(root, null)).toBe(root);
    expect(activeContainer(root, "a")).toBe(root.items[0].inner);
    expect(activeContainer(root, "b")).toBeNull();
    expect(activeContainer(root, "missing")).toBeNull();
  });

  it("updateContainerAt returns the same root when nothing changes", () => {
    const root = makeRoot();
    expect(updateContainerAt(root, "a", (c) => c)).toBe(root);
    expect(updateContainerAt(root, null, (c) => c)).toBe(root);
  });

  it("updateContainerAt does not call fn for a level with no container", () => {
    const root = makeRoot();
    const fail = (): never => {
      throw new Error("fn must not run");
    };
    expect(updateContainerAt(root, "b", fail)).toBe(root);
    expect(updateContainerAt(root, "missing", fail)).toBe(root);
  });

  it("updateContainerAt replaces the root for the null level", () => {
    const root = makeRoot();
    const result = updateContainerAt(root, null, (c) => ({
      ...c,
      gap: { row: 0, column: 0 },
    }));
    expect(result.gap).toEqual({ row: 0, column: 0 });
    expect(result.items).toBe(root.items);
  });

  it("updateContainerAt replaces only the targeted inner container", () => {
    const root = makeRoot();
    const result = updateContainerAt(root, "a", (c) => ({
      ...c,
      gap: { row: 2, column: 2 },
    }));
    expect(result).not.toBe(root);
    expect(result.kind).toBe("grid");
    expect(result.items[1]).toBe(root.items[1]);
    expect(result.items[0].inner?.gap).toEqual({ row: 2, column: 2 });
    expect(root.items[0].inner?.gap).toEqual({ row: 8, column: 8 });
  });

  it("canHaveInner is false for inner items and unknown ids", () => {
    const root = makeRoot();
    expect(canHaveInner(root, "a")).toBe(true);
    expect(canHaveInner(root, "a1")).toBe(false);
    expect(canHaveInner(root, "nope")).toBe(false);
  });

  it("setInner adds and removes a root item's inner container", () => {
    const root = makeRoot();
    const added = setInner(root, "b", someFlex);
    expect(added.items[1].inner).toBe(someFlex);
    expect(added.items[0]).toBe(root.items[0]);
    const removed = setInner(added, "b", undefined);
    expect("inner" in removed.items[1]).toBe(false);
  });

  it("setInner returns the same root when nothing changes", () => {
    const root = makeRoot();
    expect(setInner(root, "b", undefined)).toBe(root);
    expect(setInner(root, "a", root.items[0].inner)).toBe(root);
    expect(setInner(root, "missing", someFlex)).toBe(root);
  });

  it("setInner works on a flex root", () => {
    const root = flex([flexItem("f")]);
    const result = setInner(root, "f", someFlex);
    expect(result.kind).toBe("flex");
    expect(result.items[0].inner).toBe(someFlex);
  });

  it("setInner refuses to nest below one level", () => {
    const root = makeRoot();
    expect(setInner(root, "a1", someFlex)).toBe(root);
  });

  it("collectIds lists root and inner item and track ids", () => {
    const root = makeRoot();
    expect(collectIds(root).sort()).toEqual(
      [...trackIds, "a", "a1", "a2", "b"].sort(),
    );
  });

  it("collectIds includes the tracks of an inner grid", () => {
    const inner = makeRoot();
    const root = setInner(flex([flexItem("f")]), "f", {
      ...inner,
      items: [gridItem("g")],
    });
    expect(collectIds(root).sort()).toEqual([...trackIds, "f", "g"].sort());
  });

  it("collectIds is empty for an empty flex container", () => {
    expect(collectIds(flex([]))).toEqual([]);
  });

  it("innerContainers reports each root item's inner with its index", () => {
    const root = makeRoot();
    expect(innerContainers(root).map((e) => [e.index, e.item.id])).toEqual([
      [0, "a"],
    ]);
    expect(innerContainers(root)[0].inner).toBe(root.items[0].inner);
    const later = setInner(setInner(root, "a", undefined), "b", someFlex);
    expect(innerContainers(later).map((e) => [e.index, e.item.id])).toEqual([
      [1, "b"],
    ]);
  });
});
