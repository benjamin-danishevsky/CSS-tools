import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { Select } from "../../src/components/ui/Select";
import { ItemRow } from "../../src/components/ui/ItemRow";
import { ALIGNMENT_VALUES } from "../../src/types/grid";

describe("Select", () => {
  it("is named by its label and lists every option", () => {
    render(
      <Select
        label="justify-items"
        value="stretch"
        options={ALIGNMENT_VALUES}
        onChange={() => {}}
        testId="my-select"
      />,
    );
    const select = screen.getByRole("combobox", { name: "justify-items" });
    expect(select).toBe(screen.getByTestId("my-select"));
    expect(select).toHaveValue("stretch");
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual([
      "start",
      "end",
      "center",
      "stretch",
    ]);
  });

  it("can be named by aria-label when it has no visible label", () => {
    render(
      <Select
        ariaLabel="Column 1 unit"
        value="end"
        options={ALIGNMENT_VALUES}
        onChange={() => {}}
      />,
    );
    expect(screen.getByRole("combobox", { name: "Column 1 unit" })).toHaveValue(
      "end",
    );
  });

  it("calls onChange with the chosen option", async () => {
    const onChange = vi.fn();
    render(
      <Select
        label="align"
        value="start"
        options={ALIGNMENT_VALUES}
        onChange={onChange}
      />,
    );
    await userEvent.selectOptions(screen.getByRole("combobox"), "center");
    expect(onChange).toHaveBeenCalledWith("center");
  });

  it("shows an InfoTip for its term beside the label", () => {
    render(
      <Select
        label="justify-items"
        termKey="justify-items"
        value="start"
        options={ALIGNMENT_VALUES}
        onChange={() => {}}
      />,
    );
    expect(
      screen.getByRole("button", { name: "What is justify-items?" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("combobox", { name: "justify-items" }),
    ).toBeInTheDocument();
  });

  describe("allowEmpty", () => {
    it("adds a leading dash option selected when the value is undefined", () => {
      render(
        <Select
          label="align-self"
          allowEmpty
          value={undefined}
          options={ALIGNMENT_VALUES}
          onChange={() => {}}
        />,
      );
      const options = screen.getAllByRole("option");
      expect(options.map((o) => o.textContent)).toEqual([
        "—",
        "start",
        "end",
        "center",
        "stretch",
      ]);
      expect(screen.getByRole("combobox")).toHaveValue("");
    });

    it("maps the dash option to undefined", async () => {
      const onChange = vi.fn();
      render(
        <Select
          label="align-self"
          allowEmpty
          value="center"
          options={ALIGNMENT_VALUES}
          onChange={onChange}
        />,
      );
      await userEvent.selectOptions(screen.getByRole("combobox"), "—");
      expect(onChange).toHaveBeenCalledWith(undefined);
    });

    it("passes a real option through unchanged", async () => {
      const onChange = vi.fn();
      render(
        <Select
          label="align-self"
          allowEmpty
          value={undefined}
          options={ALIGNMENT_VALUES}
          onChange={onChange}
        />,
      );
      await userEvent.selectOptions(screen.getByRole("combobox"), "end");
      expect(onChange).toHaveBeenCalledWith("end");
    });
  });

  it("describes itself with a hint", () => {
    render(
      <Select
        label="align-content"
        value="start"
        options={ALIGNMENT_VALUES}
        onChange={() => {}}
        disabled
        hint="Only applies when wrapping"
      />,
    );
    const select = screen.getByRole("combobox", { name: "align-content" });
    expect(select).toBeDisabled();
    expect(select).toHaveAccessibleDescription("Only applies when wrapping");
  });
});

describe("ItemRow", () => {
  function renderRow(props: Partial<Parameters<typeof ItemRow>[0]> = {}) {
    const onSelect = vi.fn();
    render(
      <ul>
        <ItemRow
          label="Header"
          color="#ff0000"
          selected={false}
          onSelect={onSelect}
          testId="row"
          {...props}
        />
      </ul>,
    );
    return { onSelect };
  }

  it("is a list item holding a button named by the label", () => {
    renderRow();
    const item = screen.getByRole("listitem");
    const button = screen.getByRole("button", { name: "Header" });
    expect(item).toContainElement(button);
    expect(button).toBe(screen.getByTestId("row"));
    expect(button).toHaveAttribute("type", "button");
  });

  it("falls back to 'Untitled item' for an empty label", () => {
    renderRow({ label: "" });
    expect(
      screen.getByRole("button", { name: "Untitled item" }),
    ).toBeInTheDocument();
  });

  it("reports selection with aria-pressed", () => {
    const { rerender } = render(
      <ul>
        <ItemRow
          label="A"
          color="#000"
          selected={false}
          onSelect={() => {}}
          testId="row"
        />
      </ul>,
    );
    const row = () => screen.getByRole("button", { name: "A" });
    expect(row()).toHaveAttribute("aria-pressed", "false");
    rerender(
      <ul>
        <ItemRow
          label="A"
          color="#000"
          selected
          onSelect={() => {}}
          testId="row"
        />
      </ul>,
    );
    expect(row()).toHaveAttribute("aria-pressed", "true");
  });

  it("calls onSelect when clicked", async () => {
    const { onSelect } = renderRow();
    await userEvent.click(screen.getByRole("button", { name: "Header" }));
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it("has hover styles for both states that no inline background overrides", () => {
    renderRow({ selected: true });
    const on = screen.getByRole("button", { name: "Header" });
    expect(on).toHaveClass("group-hover:brightness-95");
    expect(on.style.backgroundColor).toBe("");
  });

  it("has a hover background when not selected", () => {
    renderRow();
    expect(screen.getByRole("button", { name: "Header" })).toHaveClass(
      "group-hover:bg-[var(--color-bg-tertiary)]",
    );
  });

  it("keeps the row hover state while the pointer is on the remove control", () => {
    // The remove control is a sibling of the row button, so the hover has to
    // come from the list item (Tailwind group-hover), not the button itself.
    renderRow();
    expect(screen.getByRole("listitem")).toHaveClass("group");
  });

  it("renders the remove slot inside the row but outside the select button", () => {
    renderRow({
      remove: (
        <button type="button" aria-label="Remove Header">
          ×
        </button>
      ),
    });
    const remove = screen.getByRole("button", { name: "Remove Header" });
    expect(screen.getByRole("listitem")).toContainElement(remove);
    expect(
      screen.getByRole("button", { name: "Header" }).contains(remove),
    ).toBe(false);
  });
});
