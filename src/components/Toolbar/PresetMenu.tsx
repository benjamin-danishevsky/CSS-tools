import { useEffect, useRef, useState } from "react";
import { FLEX_PRESET_OPTIONS, GRID_PRESET_OPTIONS } from "../../lib/presets";
import { useActiveContainer, useEditor } from "../../store/editor";

export default function PresetMenu() {
  const container = useActiveContainer();
  const isFlex = container?.kind === "flex";
  // In an entered item with no inner layout there is nothing to load into.
  const disabled = container === null;
  const loadPreset = useEditor((s) => s.loadPreset);
  const presets = (isFlex ? FLEX_PRESET_OPTIONS : GRID_PRESET_OPTIONS).map(
    (p) => ({ ...p, load: () => loadPreset(p.key) }),
  );
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  /** Close the menu and put focus back on the Presets button. */
  function closeAndRefocus() {
    setOpen(false);
    triggerRef.current?.focus();
  }

  function focusItem(index: number) {
    const count = presets.length;
    itemRefs.current[(index + count) % count]?.focus();
  }

  function onMenuKeyDown(e: React.KeyboardEvent) {
    const current = itemRefs.current.findIndex(
      (el) => el === document.activeElement,
    );
    if (e.key === "ArrowDown") focusItem(current + 1);
    else if (e.key === "ArrowUp") focusItem(current <= 0 ? -1 : current - 1);
    else if (e.key === "Home") focusItem(0);
    else if (e.key === "End") focusItem(-1);
    else if (e.key === "Tab") {
      // Move focus to the trigger first, so the browser's own Tab continues
      // from there once the menu (and the focused item) is gone.
      triggerRef.current?.focus();
      setOpen(false);
      return;
    } else return;
    e.preventDefault();
  }

  useEffect(() => {
    if (open) itemRefs.current[0]?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        // Claim the key, so Escape closes only the menu.
        e.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        data-testid="presets-btn"
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors disabled:opacity-40"
        style={{
          backgroundColor: "var(--color-accent-bg)",
          color: "var(--color-accent)",
          cursor: disabled ? "not-allowed" : undefined,
        }}
      >
        Presets
        <span aria-hidden="true" className="text-[9px]">
          ▾
        </span>
      </button>

      {open && !disabled && (
        <div
          role="menu"
          data-testid="presets-menu"
          onKeyDown={onMenuKeyDown}
          className="absolute left-0 top-full z-50 mt-1 flex w-44 flex-col gap-0.5 rounded-lg p-1"
          style={{
            backgroundColor: "var(--color-bg)",
            border: "1px solid var(--color-border)",
            boxShadow: "var(--shadow-lg)",
          }}
        >
          {presets.map((preset, index) => (
            <button
              key={preset.key}
              ref={(el) => {
                itemRefs.current[index] = el;
              }}
              role="menuitem"
              tabIndex={-1}
              data-testid={`preset-${preset.key}`}
              onClick={() => {
                preset.load();
                closeAndRefocus();
              }}
              className="rounded-md px-2.5 py-1.5 text-left text-xs font-medium transition-colors hover:brightness-95"
              style={{ color: "var(--color-text-secondary)" }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor =
                  "var(--color-accent-bg)";
                e.currentTarget.style.color = "var(--color-accent)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = "transparent";
                e.currentTarget.style.color = "var(--color-text-secondary)";
              }}
            >
              {preset.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
