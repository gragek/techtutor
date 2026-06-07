import { createRoot } from "react-dom/client";
import App from "./App";
import { ThemeProvider } from "@/components/theme-provider";
import { ReduceMotionSync } from "@/components/reduce-motion-sync";
import { registerServiceWorker } from "@/pwa";
import "./index.css";

registerServiceWorker();

createRoot(document.getElementById("root")!).render(
  <ThemeProvider>
    <ReduceMotionSync />
    <App />
  </ThemeProvider>,
);
