/**
 * (c) 2026, Calliope gGmbH.
 *
 * SPDX-License-Identifier: MIT
 */
import { useEffect } from "react";
import { useSettings } from "../settings/settings";
import { WidgetDeviceConnection } from "./widget-device";

/**
 * Keeps the connection widget's texts in the editor's language (German, else
 * English). Renders nothing.
 */
const ConnectionWidgetLanguage = ({
  device,
}: {
  device: WidgetDeviceConnection;
}) => {
  const [{ languageId }] = useSettings();
  useEffect(() => {
    device.setLanguage(languageId);
  }, [device, languageId]);
  return null;
};

export default ConnectionWidgetLanguage;
