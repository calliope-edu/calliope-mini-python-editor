# The connection widget on python.calliope.cc

Inside Calliope Campus (`controller=2`) the page around the editor connects
the Calliope mini (mini-connection-widget, USB and Bluetooth) and the editor
hands it programs and the serial console over `postMessage`
(`src/device/iframe-device.ts`). On its own address (python.calliope.cc,
python-dev.calliope.cc) the editor brings the widget itself, instead of its
own WebUSB connection, which reaches neither a mini 2 nor Bluetooth:

- **The widget's prebuilt script** (`connection-widget/connection-widget.js`,
  built from calliope-edu/mini-connection-widget with `pnpm build:bundle`)
  lies next to the root build. Only the root build has it; the Campus variant
  (`/editors/python/`) never loads it.
- **`src/device/connection-widget.ts`** loads it before the app starts, when
  the editor is neither framed nor in controller mode (nor under the e2e
  tests' mock device). The widget puts its connect button (top right), banner
  and dialogs on the page, in the editor's language
  (`ConnectionWidgetLanguage.tsx`).
- **`src/device/widget-device.ts`** is the editor's device then: connected
  while the widget holds a link, the serial console from and to the widget,
  and "Send to Calliope mini" builds the hex for the board the widget detected
  (mini 1/2: 9900, mini 3: 9903) and hands it to the widget, which transfers
  it over USB or Bluetooth or asks how. The editor's own connect menu and
  WebUSB help dialogs stay out of the way.

Without the script (a local build without it) the editor keeps its own WebUSB
connection, as before.

## Builds

The `calliope-build` workflow builds the script with the widget repository's
action (`calliope-edu/mini-connection-widget/.github/actions/bundle`) and
copies it into the root build as `connection-widget/`. dev builds take the
widget's newest commit on `master`, live builds `CONNECTION_WIDGET_LIVE` (in
the workflow). The widget commit goes into `BUILD.json` (`widget`) and the
version line.

## Locally

Build the script in a widget checkout and put it into `public/` (ignored by
git):

```sh
cd ../mini-connection-widget && pnpm install && pnpm build:bundle
cd ../calliope-mini-python-editor
mkdir -p public/connection-widget && cp ../mini-connection-widget/dist/bundle/* public/connection-widget/
npm start
```
