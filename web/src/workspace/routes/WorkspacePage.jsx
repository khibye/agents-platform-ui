import { HomePage } from "../home/HomePage";
import { Connections } from "../screens/collections/Connections";
import { Orchestration } from "../screens/orchestration/Orchestration";

export function Workspace({ area, ...props }) {
  if (area === "Orchestration") return <Orchestration />;
  if (area !== "Connections") return <HomePage {...props} />;
  return <Connections agents={props.agents} />;
}
