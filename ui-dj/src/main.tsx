import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { OsdkProvider } from "@osdk/react";
import { OsdkThemeProvider } from "@osdk/react-components/experimental/theme";
import { App } from "./App";
import { createLocalOsdkRuntime } from "./osdk/localClient";
import "./styles/dj-console.css";

const runtime = createLocalOsdkRuntime();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <OsdkProvider client={runtime.client}>
      <OsdkThemeProvider defaultTheme="dark">
        <App runtime={runtime} />
      </OsdkThemeProvider>
    </OsdkProvider>
  </StrictMode>,
);
