import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
fs.mkdirSync(dist, { recursive: true });

const esm = fs.readFileSync(path.join(root, "src", "index.mjs"), "utf8");
const css = fs.readFileSync(path.join(root, "src", "vanilla-toast.css"), "utf8");

fs.writeFileSync(path.join(dist, "vanilla-toast.mjs"), esm, "utf8");
fs.writeFileSync(path.join(dist, "vanilla-toast.css"), css, "utf8");

const cjs = esm.replace("export function createToaster", "function createToaster") + "\nmodule.exports = { createToaster };\n";
fs.writeFileSync(path.join(dist, "vanilla-toast.cjs"), cjs, "utf8");

const globalBundle = `(function (global) {\n  "use strict";\n${esm.replace("export function createToaster", "  function createToaster").replace(/\n/g, "\n  ")}\n  global.VanillaToast = { createToaster: createToaster };\n})(typeof window !== "undefined" ? window : globalThis);\n`;
fs.writeFileSync(path.join(dist, "vanilla-toast.global.js"), globalBundle, "utf8");

const dts = `export type ToastType = "info" | "success" | "warning" | "error";
export type ToastPosition = "top-right" | "top-left" | "top-center" | "bottom-right" | "bottom-left" | "bottom-center";
export type ToastTheme = "graphite" | "midnight" | "light" | "sunset" | "ocean" | "minimal";

export interface ToastAction {
  label: string;
  onClick: (id: string) => void;
  dismissOnClick?: boolean;
}

export interface ToastOptions {
  title?: string;
  message?: string;
  type?: ToastType;
  duration?: number;
  dismissible?: boolean;
  sound?: boolean;
  action?: ToastAction;
}

export interface ToasterConfig {
  position?: ToastPosition;
  theme?: ToastTheme;
  duration?: number;
  maxVisible?: number;
  pauseOnHover?: boolean;
  dismissOnEscape?: boolean;
  sound?: boolean;
  onDismiss?: (id: string) => void;
  document?: Document;
}

export interface Toaster {
  show(input: string | ToastOptions, opts?: Omit<ToastOptions, "message">): string;
  info(message: string, opts?: Omit<ToastOptions, "message" | "type">): string;
  success(message: string, opts?: Omit<ToastOptions, "message" | "type">): string;
  warning(message: string, opts?: Omit<ToastOptions, "message" | "type">): string;
  error(message: string, opts?: Omit<ToastOptions, "message" | "type">): string;
  dismiss(id: string): boolean;
  clear(): void;
  setPosition(position: ToastPosition): ToastPosition;
  setTheme(theme: ToastTheme): ToastTheme;
  setSound(enabled: boolean): boolean;
  destroy(): void;
  readonly size: number;
}

export function createToaster(initialOptions?: ToasterConfig): Toaster;
`;
fs.writeFileSync(path.join(dist, "index.d.ts"), dts, "utf8");
console.log("Built dist/vanilla-toast.{mjs,cjs,global.js,css} and index.d.ts");
