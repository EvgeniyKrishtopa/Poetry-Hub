import type { ReactElement } from "react";

import { buildThemeInitScript } from "../../model/build-theme-init-script";

/** The inline script the root layout renders in `<head>`. */
export function ThemeScript(): ReactElement {
  const source = buildThemeInitScript();
  // Built from this project's constants only; no reader's value reaches the markup.
  const html = { __html: source };
  return <script dangerouslySetInnerHTML={html} />;
}
