import { createRoot } from "react-dom/client";
import "../styles/base.css";
import "../styles/workspace.css";
import WorkspaceApp from "../workspace/WorkspaceApp.jsx";

createRoot(document.getElementById("root")).render(<WorkspaceApp />);
