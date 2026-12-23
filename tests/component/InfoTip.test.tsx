import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import InfoTip from "../../src/components/InfoTip";
import { GLOSSARY } from "../../src/lib/glossary";

const trigger = (key: "gap" | "units") =>
  screen.getByRole("button", { name: `What is ${GLOSSARY[key].term}?` });

describe("InfoTip", () => {
  it("renders an accessible trigger button", () => {
    render(<InfoTip termKey="gap" />);
    expect(trigger("gap").tagName).toBe("BUTTON");
    expect(trigger("gap")).toHaveAttribute("aria-label");
  });

  it("hides the definition by default", () => {
    render(<InfoTip termKey="gap" />);
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("reveals the definition on keyboard focus", () => {
    render(<InfoTip termKey="gap" />);
    fireEvent.focus(trigger("gap"));
    const content = screen.getByRole("tooltip");
    expect(content).toBeInTheDocument();
    expect(content.textContent).toContain(GLOSSARY.gap.short);
  });

  it("hides the definition again on blur", () => {
    render(<InfoTip termKey="gap" />);
    const button = trigger("gap");
    fireEvent.focus(button);
    expect(screen.getByRole("tooltip")).toBeInTheDocument();
    fireEvent.blur(button);
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("reveals the definition on hover", () => {
    render(<InfoTip termKey="units" />);
    fireEvent.mouseEnter(trigger("units"));
    expect(screen.getByRole("tooltip")).toHaveTextContent(GLOSSARY.units.short);
  });

  it("exposes the tooltip via aria-describedby when open", () => {
    render(<InfoTip termKey="gap" />);
    const button = trigger("gap");
    fireEvent.focus(button);
    const content = screen.getByRole("tooltip");
    expect(button.getAttribute("aria-describedby")).toBe(content.id);
    expect(content).toHaveAttribute("role", "tooltip");
  });

  it("renders the popover fixed and portaled out of the trigger's container so a scrolling ancestor can't clip it", () => {
    const { container } = render(
      <div style={{ overflow: "auto" }}>
        <InfoTip termKey="gap" />
      </div>,
    );
    fireEvent.focus(trigger("gap"));
    const content = screen.getByRole("tooltip") as HTMLElement;
    // Fixed positioning is viewport-relative, immune to ancestor overflow clipping.
    expect(content.style.position).toBe("fixed");
    // Portaled to document.body, not nested inside the rendered wrapper.
    expect(container.contains(content)).toBe(false);
    expect(document.body.contains(content)).toBe(true);
  });
});
