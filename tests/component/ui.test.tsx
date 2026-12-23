import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { Select } from "../../src/components/ui/Select";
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
    expect(screen.getByTestId("infotip-justify-items")).toBeInTheDocument();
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
