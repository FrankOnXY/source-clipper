import js from "@eslint/js";
import globals from "globals";

export default [
  js.configs.recommended,
  {
    linterOptions: { reportUnusedDisableDirectives: "error" },
    rules: {
      "no-eval": "error",
      "no-implied-eval": "error",
      "no-new-func": "error",
      "no-script-url": "error",
      "no-extend-native": "error",
      "no-proto": "error",
      "no-throw-literal": "error",
      "no-unmodified-loop-condition": "error",
      "no-promise-executor-return": "error",
      "no-restricted-properties": [
        "error",
        { property: "innerHTML", message: "Use textContent or explicit DOM nodes for source data." },
        { property: "outerHTML", message: "Use DOM methods to replace nodes." },
        { property: "insertAdjacentHTML", message: "Insert text or DOM nodes instead of markup." },
      ],
    },
  },
  {
    files: ["extension/**/*.mjs"],
    languageOptions: { globals: { URL: "readonly", URLSearchParams: "readonly", TextEncoder: "readonly" } },
  },
  {
    files: ["extension/popup.mjs"],
    languageOptions: { globals: { ...globals.browser, chrome: "readonly" } },
  },
  {
    files: ["extension/worker.mjs"],
    languageOptions: { globals: { ...globals.serviceworker, chrome: "readonly" } },
  },
  {
    files: ["tests/**/*.mjs", "eslint.config.mjs"],
    languageOptions: { globals: globals.nodeBuiltin },
  },
  {
    // Puppeteer runs page callbacks in the extension popup.
    files: ["tests/chrome-smoke.mjs"],
    languageOptions: { globals: { ...globals.browser, chrome: "readonly" } },
  },
];
