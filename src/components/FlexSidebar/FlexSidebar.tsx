import FlexContainerControls from "./FlexContainerControls";
import FlexItemList from "./FlexItemList";

export default function FlexSidebar() {
  return (
    <aside
      aria-label="Flexbox controls"
      className="flex w-[280px] shrink-0 flex-col gap-5 overflow-y-auto p-4"
      style={{
        borderRight: "1px solid var(--color-border)",
        backgroundColor: "var(--color-bg-secondary)",
      }}
    >
      <FlexContainerControls />
      <FlexItemList />
    </aside>
  );
}
