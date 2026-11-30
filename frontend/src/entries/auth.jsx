import { createRoot } from "react-dom/client";
import "../styles/base.css";
import "../styles/marketing.css";
import AuthPage from "../auth/AuthPage.jsx";

createRoot(document.getElementById("root")).render(<AuthPage />);
