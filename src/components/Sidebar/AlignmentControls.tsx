import { useEditor, useGridContainer } from "../../store/editor";
import { ALIGNMENT_VALUES, CONTENT_ALIGNMENT_VALUES } from "../../types/grid";
import type { GridState } from "../../types/grid";
import type { TermKey } from "../../lib/glossary";
import { SectionHeader } from "../ui/SectionHeader";
import { Select } from "../ui/Select";

type AlignProperty =
  "justifyItems" | "alignItems" | "justifyContent" | "alignContent";

type AlignOptions = {
  [K in AlignProperty]: readonly GridState[K][];
};

const OPTIONS: AlignOptions = {
  justifyItems: ALIGNMENT_VALUES,
  alignItems: ALIGNMENT_VALUES,
  justifyContent: CONTENT_ALIGNMENT_VALUES,
  alignContent: CONTENT_ALIGNMENT_VALUES,
};

interface AlignDropdownProps<K extends AlignProperty> {
  property: K;
  label: string;
  termKey: TermKey;
}

function AlignDropdown<K extends AlignProperty>({
  property,
  label,
  termKey,
}: AlignDropdownProps<K>) {
  const value = useGridContainer((c): GridState[K] => {
    // Widened in two steps: TypeScript cannot index the container by a
    // generic K directly.
    const settings: Pick<GridState, AlignProperty> = c;
    const narrowed: Pick<GridState, K> = settings;
    return narrowed[property];
  });
  const setAlignment = useEditor((s) => s.setAlignment);

  return (
    <Select
      label={label}
      termKey={termKey}
      testId={`align-${property}`}
      value={value}
      options={OPTIONS[property]}
      onChange={(next) => setAlignment(property, next)}
    />
  );
}

export default function AlignmentControls() {
  return (
    <div>
      <SectionHeader title="Alignment" />
      <div className="grid grid-cols-2 gap-2">
        <AlignDropdown
          property="justifyItems"
          label="justify-items"
          termKey="justify-items"
        />
        <AlignDropdown
          property="alignItems"
          label="align-items"
          termKey="align-items"
        />
        <AlignDropdown
          property="justifyContent"
          label="justify-content"
          termKey="justify-content"
        />
        <AlignDropdown
          property="alignContent"
          label="align-content"
          termKey="align-content"
        />
      </div>
    </div>
  );
}
