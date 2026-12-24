import FlexContainerControls from "./FlexContainerControls";
import FlexItemList from "./FlexItemList";
import { InsideHeader } from "../ui/InnerLayoutControls";

export default function FlexSidebar() {
  return (
    <aside
      aria-label="Flexbox controls"
      className="flex w-[280px] shrink-0 flex-col gap-5 overflow-y-auto p-4 border-r border-border bg-surface-secondary"
    >
      <InsideHeader />
      <FlexContainerControls />
      <FlexItemList />
    </aside>
  );
}
