/**
 * (c) 2026, Calliope gGmbH.
 *
 * SPDX-License-Identifier: MIT
 *
 * The Calliope connection widget on the editor's own address
 * (python.calliope.cc): the connect button, the connection banner and the
 * widget's dialogs, which connect a Calliope mini over USB or Bluetooth (the
 * mini 2 included) and transfer programs, as Calliope Campus does for the
 * editor in its frame.
 *
 * The widget is a prebuilt script the build puts next to the editor
 * (`connection-widget/connection-widget.js`, see
 * .github/workflows/calliope-build.yml and docs/connection-widget.md). It is
 * loaded only when the editor runs on its own: in Campus (`controller=2`) the
 * page around the editor has the widget. Without the script (a local build
 * without it) the editor keeps its own WebUSB connection.
 */

/** What the editor uses of `window.CalliopeConnectionWidget` (mini-connection-widget src/bundle). */
export interface ConnectionWidgetState {
  usbStatus: string;
  bleStatus: string;
  jlinkSerialStatus: string;
  jlinkUsbStatus: string;
  status: string;
  calliopeVersion?: "V1" | "V2" | "V3";
}

export interface MountedConnectionWidget {
  openPanel(): void;
  unmount(): void;
}

export interface ConnectionWidgetApi {
  mount(options?: {
    language?: string;
    position?: { top?: string; right?: string; bottom?: string; left?: string };
    appearance?: "dark" | "light" | "icon";
  }): MountedConnectionWidget;
  setLanguage(language: string | undefined): void;
  state: {
    subscribe(callback: (state: ConnectionWidgetState) => void): () => void;
  };
  getState(): ConnectionWidgetState;
  flash(
    hex: string,
    name?: string,
    options?: { programHasBle?: boolean }
  ): Promise<void>;
  onSerialData(callback: (chunk: string) => void): () => void;
  sendSerialData(data: string): Promise<void>;
  setSerialConsumer(owner: string, wantsSerial: boolean): void;
  setTransferProgram(
    owner: string,
    program: { run: () => void | Promise<void> } | null
  ): void;
  pythonBoardId(version: string | undefined): "9900" | "9903" | null;
  version: { commit: string; builtAt: string };
}

declare global {
  interface Window {
    CalliopeConnectionWidget?: ConnectionWidgetApi;
  }
}

const SCRIPT = "connection-widget/connection-widget.js";
const LOAD_TIMEOUT_MS = 10_000;

let widget: ConnectionWidgetApi | undefined;

/** The widget, once `loadConnectionWidget` found it. */
export const getConnectionWidget = (): ConnectionWidgetApi | undefined =>
  widget;

/**
 * Whether the editor connects the mini itself: on its own address, not in a
 * frame and not in Campus's controller mode.
 */
export const wantsConnectionWidget = (): boolean => {
  if (typeof window === "undefined" || window.parent !== window) {
    return false;
  }
  const params = new URLSearchParams(window.location.search);
  const controller = parseInt(params.get("controller") ?? "0", 10);
  if (Number.isFinite(controller) && controller >= 2) {
    return false;
  }
  // The e2e tests run against a mock device (see App.tsx).
  return !document.cookie
    .split("; ")
    .some((row) => row.startsWith("mockDevice="));
};

/**
 * Loads the widget's script when the editor runs on its own. Resolves with
 * the widget, or undefined when it is not wanted or not there.
 */
export const loadConnectionWidget = (): Promise<
  ConnectionWidgetApi | undefined
> => {
  if (!wantsConnectionWidget()) {
    return Promise.resolve(undefined);
  }
  if (window.CalliopeConnectionWidget) {
    widget = window.CalliopeConnectionWidget;
    return Promise.resolve(widget);
  }
  return new Promise((resolve) => {
    const done = (api: ConnectionWidgetApi | undefined) => {
      clearTimeout(timer);
      widget = api;
      resolve(api);
    };
    const timer = setTimeout(() => {
      console.warn(`${SCRIPT} did not load in time; using WebUSB`);
      done(undefined);
    }, LOAD_TIMEOUT_MS);
    const script = document.createElement("script");
    script.src = `${process.env.PUBLIC_URL ?? ""}/${SCRIPT}`;
    script.async = true;
    script.onload = () => done(window.CalliopeConnectionWidget);
    script.onerror = () => {
      console.info(`${SCRIPT} not found; using WebUSB`);
      done(undefined);
    };
    document.head.appendChild(script);
  });
};
