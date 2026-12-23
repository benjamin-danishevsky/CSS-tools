import Toolbar from "./components/Toolbar";
import Sidebar from "./components/Sidebar";
import Canvas from "./components/Canvas";
import CodePanel from "./components/CodePanel";
import FlexSidebar from "./components/FlexSidebar";
import FlexCanvas from "./components/FlexCanvas";
import ErrorBoundary from "./components/ErrorBoundary";
import { useModeStore } from "./store/modeStore";

function App() {
  const mode = useModeStore((s) => s.mode);

  return (
    <div
      className="flex h-screen flex-col"
      style={{ backgroundColor: "var(--color-bg)" }}
    >
      <Toolbar />
      <main className="flex flex-1 overflow-hidden">
        {mode === "grid" ? (
          <>
            <Sidebar />
            <ErrorBoundary key="grid-canvas" name="canvas">
              <Canvas />
            </ErrorBoundary>
          </>
        ) : (
          <>
            <FlexSidebar />
            <ErrorBoundary key="flex-canvas" name="canvas">
              <FlexCanvas />
            </ErrorBoundary>
          </>
        )}
        <ErrorBoundary key={mode} name="code panel">
          <CodePanel />
        </ErrorBoundary>
      </main>
    </div>
  );
}

export default App;
