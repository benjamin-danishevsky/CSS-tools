import Toolbar from "./components/Toolbar";
import Sidebar from "./components/Sidebar";
import Canvas from "./components/Canvas";
import CodePanel from "./components/CodePanel";
import FlexSidebar from "./components/FlexSidebar";
import FlexCanvas from "./components/FlexCanvas";
import ErrorBoundary from "./components/ErrorBoundary";
import { useModeStore } from "./store/modeStore";
import { useActiveContainer } from "./store/editor";

function App() {
  const mode = useModeStore((s) => s.mode);
  // At page level the active container's kind always equals the mode.
  const kind = useActiveContainer()?.kind;

  return (
    <div
      className="flex h-screen flex-col"
      style={{ backgroundColor: "var(--color-bg)" }}
    >
      <Toolbar />
      <main className="flex flex-1 overflow-hidden">
        {kind === "grid" ? (
          <>
            <Sidebar />
            <ErrorBoundary key="grid-canvas" name="canvas">
              <Canvas />
            </ErrorBoundary>
          </>
        ) : kind === "flex" ? (
          <>
            <FlexSidebar />
            <ErrorBoundary key="flex-canvas" name="canvas">
              <FlexCanvas />
            </ErrorBoundary>
          </>
        ) : null}
        <ErrorBoundary key={mode} name="code panel">
          <CodePanel />
        </ErrorBoundary>
      </main>
    </div>
  );
}

export default App;
