import { createRoot } from "react-dom/client";
import { identity } from "./identity/client";
import { WorkspaceBoundary } from "./boot/boundary";
import { StartupStatus } from "./boot/status";

const root = createRoot(document.getElementById("root")!);
async function startWorkspace() {
  root.render(<StartupStatus />);
  try {
    const account = await identity.signIn();
    const { default: App } = await import("./app.jsx");
    root.render(
      <WorkspaceBoundary>
        <App account={account} />
      </WorkspaceBoundary>,
    );
  } catch {
    root.render(<StartupStatus failed />);
  }
}
if (identity.isSignedOut) {
  root.render(<StartupStatus signIn={startWorkspace} />);
} else {
  void startWorkspace();
}

// A history snapshot must pass through the current organizational session again.
window.addEventListener("pagehide", (event) => {
  if (event.persisted) document.getElementById("root")!.hidden = true;
});
window.addEventListener("pageshow", (event) => {
  if (event.persisted) location.reload();
});
