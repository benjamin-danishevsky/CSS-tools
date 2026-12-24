import Toolbar from "./components/Toolbar";
import CodePanel from "./components/CodePanel";
import EditorFrame from "./components/EditorFrame";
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
        <EditorFrame />
        <ErrorBoundary key={mode} name="code panel">
          <CodePanel />
        </ErrorBoundary>
      </main>
    </div>
  );
}

export default App;
