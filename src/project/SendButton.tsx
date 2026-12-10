/**
 * (c) 2021, Micro:bit Educational Foundation and contributors
 *
 * SPDX-License-Identifier: MIT
 */
import {
  Button,
  ButtonGroup,
  HStack,
  Menu,
  MenuItem,
  MenuList,
  Portal,
  ThemeTypings,
  Tooltip,
} from "@chakra-ui/react";
import React, { ForwardedRef, useCallback, useRef } from "react";
import { RiUsbLine } from "react-icons/ri";
import { FormattedMessage, useIntl } from "react-intl";
import { zIndexAboveTerminal } from "../common/zIndex";
import { ConnectionAction, ConnectionStatus } from "../device/device";
import { useConnectionStatus, useDevice } from "../device/device-hooks";
import { WidgetDeviceConnection } from "../device/widget-device";
import MoreMenuButton from "./MoreMenuButton";
import { useProjectActions } from "./project-hooks";
import { useUrl } from "../common/use-url";

interface SendButtonProps {
  size?: ThemeTypings["components"]["Button"]["sizes"];
  sendButtonRef: React.RefObject<HTMLButtonElement>;
}

const SendButton = React.forwardRef(
  (
    { size, sendButtonRef }: SendButtonProps,
    ref: ForwardedRef<HTMLButtonElement>
  ) => {
    const status = useConnectionStatus();
    const connected = status === ConnectionStatus.CONNECTED;
    const actions = useProjectActions();
    const { isMobile, isControllerApp } = useUrl();
    const device = useDevice();
    // The connection widget has its own connect button and panel, and its
    // transfer dialog says how the program gets onto the mini: the menu and
    // the "Connect via WebUSB" hover text are the editor's own connection's.
    const widgetConnection = device instanceof WidgetDeviceConnection;
    const ownConnectMenu = !isControllerApp && !widgetConnection;
    const handleToggleConnected = useCallback(async () => {
      if (connected) {
        await actions.disconnect(menuButtonRef);
      } else {
        await actions.connect(false, ConnectionAction.CONNECT, menuButtonRef);
      }
    }, [connected, actions]);
    const intl = useIntl();
    const flashing = useRef<{ flashing: boolean; lastCompleteFlash: number }>({
      flashing: false,
      lastCompleteFlash: 0,
    });
    const handleSendToMicrobit = useCallback(async () => {
      if (flashing.current.flashing) {
        // Ignore repeated clicks.
        return;
      }
      flashing.current = {
        flashing: true,
        lastCompleteFlash: flashing.current.lastCompleteFlash,
      };
      try {
        await actions.flash(sendButtonRef);
      } finally {
        flashing.current = {
          flashing: false,
          lastCompleteFlash: new Date().getTime(),
        };
      }
    }, [flashing, actions, sendButtonRef]);
    const handleFocus = useCallback(
      (e) => {
        const inProgress = flashing.current.flashing;
        const delta = new Date().getTime() - flashing.current.lastCompleteFlash;
        if (inProgress || delta < 200) {
          // Avoid the tooltip obscuring the "micro:bit flashed" text just above the button.
          // This does not prevent focus, just the Tooltip's handler running.
          e.preventDefault();
        }
      },
      [flashing]
    );
    const menuButtonRef = useRef<HTMLButtonElement>(null);

    if (isMobile) {
      return null;
    }

    return (
      <HStack>
        <Menu>
          <ButtonGroup isAttached>
            <Tooltip
              hasArrow
              placement="top-start"
              isDisabled={widgetConnection}
              label={intl.formatMessage({
                id: "send-hover",
              })}
            >
              <Button
                ref={ref}
                onFocus={handleFocus}
                size={size}
                variant="solid"
                leftIcon={<RiUsbLine />}
                onClick={handleSendToMicrobit}
              >
                <FormattedMessage id="send-action" />
              </Button>
            </Tooltip>
            {ownConnectMenu && (
              <>
                <MoreMenuButton
                  ref={menuButtonRef}
                  variant="solid"
                  aria-label={intl.formatMessage({ id: "more-connect-options" })}
                  data-testid="more-connect-options"
                  size={size}
                />
                <Portal>
                  <MenuList zIndex={zIndexAboveTerminal}>
                    <MenuItem icon={<RiUsbLine />} onClick={handleToggleConnected}>
                      <FormattedMessage
                        id={connected ? "disconnect-action" : "connect-action"}
                      />
                    </MenuItem>
                  </MenuList>
                </Portal>
              </>
            )}
          </ButtonGroup>
        </Menu>
      </HStack>
    );
  }
);

export default SendButton;
