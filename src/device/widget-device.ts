/**
 * (c) 2026, Calliope gGmbH.
 *
 * SPDX-License-Identifier: MIT
 *
 * DeviceConnection over the Calliope connection widget in the editor's own
 * page (see connection-widget.ts): the editor on its own address, where the
 * widget owns the mini as Campus does for the editor in its frame
 * (iframe-device.ts). The widget connects over USB or Bluetooth, shows its
 * own connect button, banner, dialogs and transfer progress; this class
 * hands it the program and relays the serial console.
 */
import EventEmitter from "events";
import { BoardId } from "./board-id";
import type {
  ConnectionWidgetApi,
  ConnectionWidgetState,
  MountedConnectionWidget,
} from "./connection-widget";
import {
  ConnectionStatus,
  DeviceConnection,
  EVENT_SERIAL_DATA,
  EVENT_SERIAL_RESET,
  EVENT_STATUS,
  FlashDataSource,
} from "./device";

/** Every link the widget counts as a connected mini (the mini 2's J-Link ones too). */
const isConnected = (s: ConnectionWidgetState): boolean =>
  s.usbStatus === "connected" ||
  s.bleStatus === "connected" ||
  s.jlinkSerialStatus === "connected" ||
  s.jlinkUsbStatus === "connected";

export class WidgetDeviceConnection
  extends EventEmitter
  implements DeviceConnection
{
  status: ConnectionStatus = ConnectionStatus.NOT_CONNECTED;

  private mounted: MountedConnectionWidget | undefined;
  private unsubscribe: Array<() => void> = [];
  private wasConnected = false;
  private language: string | undefined;
  /** The name the widget gives the program it transfers (its hex download too). */
  projectName = "main";

  constructor(private widget: ConnectionWidgetApi) {
    super();
  }

  async initialize(): Promise<void> {
    if (this.mounted) {
      return;
    }
    this.mounted = this.widget.mount({
      language: this.language,
      // Beside the editor's own header buttons, as in Campus.
      position: { top: "0.5rem", right: "0.75rem" },
    });
    // The serial console reads the mini: a mini 2 connected for transfers
    // only gets the widget's offer to open its serial port too.
    this.widget.setSerialConsumer("python", true);
    this.unsubscribe.push(
      this.widget.state.subscribe((s) => {
        const connected = isConnected(s);
        const status = connected
          ? ConnectionStatus.CONNECTED
          : ConnectionStatus.NOT_CONNECTED;
        if (connected !== this.wasConnected) {
          this.wasConnected = connected;
          // A new link: the console starts afresh, as after a WebUSB connect.
          this.emit(EVENT_SERIAL_RESET, {});
        }
        if (status !== this.status) {
          this.status = status;
          this.emit(EVENT_STATUS, status);
        }
      }),
      this.widget.onSerialData((chunk) => {
        if (chunk) {
          this.emit(EVENT_SERIAL_DATA, chunk);
        }
      })
    );
    this.emit(EVENT_STATUS, this.status);
  }

  dispose() {
    this.unsubscribe.forEach((u) => u());
    this.unsubscribe = [];
    this.widget.setSerialConsumer("python", false);
    this.mounted?.unmount();
    this.mounted = undefined;
    this.removeAllListeners();
  }

  /** The widget's texts follow the editor's language. */
  setLanguage(languageId: string) {
    this.language = languageId;
    this.widget.setLanguage(languageId);
  }

  /** Opens the widget's connection panel, where the user connects. */
  async connect(): Promise<ConnectionStatus> {
    this.mounted?.openPanel();
    return this.status;
  }

  async disconnect(): Promise<void> {
    // The widget's panel disconnects; nothing to do for the editor.
  }

  /**
   * Builds a hex for the board the widget detected (a mini 1 or 2 gets the
   * nRF51 build, a mini 3 or an unknown one the nRF52 build) and hands it to
   * the widget, which transfers it over the link it holds or asks how.
   */
  async flash(
    dataSource: FlashDataSource,
    options: {
      partial: boolean;
      progress: (percentage: number | undefined, partial: boolean) => void;
    }
  ): Promise<void> {
    const boardId = BoardId.parse(
      this.widget.pythonBoardId(this.widget.getState().calliopeVersion) ??
        "9903"
    );
    const hexBytes = await dataSource.fullFlashData(boardId);
    const hex = new TextDecoder("ascii").decode(hexBytes);
    try {
      // MicroPython programs never leave Bluetooth running.
      await this.widget.flash(hex, this.projectName, { programHasBle: false });
    } finally {
      options.progress(undefined, false);
    }
  }

  async serialWrite(data: string): Promise<void> {
    await this.widget.sendSerialData(data);
  }

  clearDevice(): void {
    // The widget owns device selection.
  }
}
