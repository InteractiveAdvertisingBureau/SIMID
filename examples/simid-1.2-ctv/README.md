<img src="../../images/iab-tech-lab-logo.jpg" alt="IAB Tech Lab" width="240">

# SIMID 1.2 CTV and SSAI demo

This local desktop-browser prototype shows one server-stitched linear HLS ad break and SIMID 1.2 overlay, squeezeback, Pause, Screensaver, and In-Scene ads. A simulated home screen demonstrates a separate Native Menu ad. It uses the [SIMID 1.1 archive](../../_legacy_versions/SIMID-1.1/examples/README.md) as the reference for creative isolation, message flow, and existing test content.

## Run locally

You need Node.js 20 or newer, npm, and FFmpeg with `libx264` on your path. Set `FFMPEG_PATH` to the full executable path when needed.

```sh
cd examples/simid-1.2-ctv
npm install
npm start
```

Open [http://127.0.0.1:8080](http://127.0.0.1:8080) in a browser with native HLS or Media Source Extensions. The server packages short excerpts from the archived fixtures into a temporary directory at startup. It binds to loopback by default. Set `PORT` to use another port. Stop the server with Ctrl+C.

## Try the demo

1. Press **Enter** on **Play**. The program enters the stitched linear break at about 12 seconds and returns around 18 seconds. The player keeps the same HLS source through both boundaries.
2. Watch the SIMID overlay appear around 21 seconds while the program continues. Use **Right** or **Left** to move focus, then **Enter** on **Dismiss overlay**. **Escape** or a browser Back key also dismisses it. The host restores focus to Play.
3. At about 32 seconds, the squeezeback shrinks the playing video into the upper-left corner. Use the D-pad to select **Dismiss squeezeback**, or press **Escape**. The video returns to its full layout without reloading the stream. If the ad expires around 41 seconds, the layout restores automatically.
4. During the program, select **Pause** with the D-pad and press **Enter**. The Pause ad appears over the frozen program frame. Select **Play** and press **Enter** again to close the ad and resume from that frame. If you dismiss the ad while paused, it stays closed until you pause again.
5. Leave the ready screen or paused program idle for **six seconds**. The Screensaver ad covers the playback area. Press a D-pad direction or **Enter** to dismiss it and return focus. The first press only dismisses the ad, so paused playback stays paused.
6. Around **1:03**, look for the Trail Club sign in the meadow. The SIMID card opens about a second later. Use the D-pad to select **Dismiss in-scene ad** and press **Enter**. The card closes and focus returns to the player. The baked sign remains until the shot ends around **1:11**.
7. Open **Stream log** to inspect the break events and SIMID handshake. Use **Down** and **Enter** to toggle **Simulate creative timeout**. Seek out of the overlay window and back into it with **−5 sec** or **+5 sec**. After the timeout, media continues without the overlay.
8. Use **Space** or a media Play/Pause key to pause and resume. The overlay follows the actual playhead as it pauses or seeks.

## Try the Native Menu tile

Open [CTV Home](http://127.0.0.1:8080/home) directly, or choose **Home** from the playback controls. Press **Right** to focus the sponsored **Trail Club** tile and **Enter** to open its local destination. Press **Back** or **Escape** to return to Home with focus on the sponsored tile. Use **Left** and **Enter** on **Big Buck Bunny** to open the player.

The [fixture](fixtures/native-menu.json) contains a paired OpenRTB request and response. The home screen decodes their Native 1.2 payloads, matches the returned title, image, and description by asset ID, and uses the bid’s click-through URL. The sample logs impressions and selections to local endpoints. The image-only Menu tile runs on the home screen independently of the player’s VAST and SIMID placements.

## D-pad verification checklist

Use **Left** and **Right** to move between controls and **Enter** to select. Use **−5 sec** and **+5 sec** to reach timed placements. The linear break at **0:12–0:18** is the SSAI playback baseline. The program and inserted segments play from one HLS source.

| Ad Portfolio format | What to verify |
| --- | --- |
| Pause | Select **Pause** during the program. The playhead freezes and the ad appears. Select **Play** to close the ad and resume from the same point. |
| Screensaver | Leave the ready screen or paused program idle for six seconds. Press a D-pad direction to close the Screensaver ad and restore focus. If the program was paused, the first press leaves it paused. |
| Overlay | At **0:21**, the creative appears over the playing program. Select **Dismiss overlay**. The card closes, focus returns, and video continues. |
| Squeezeback | At **0:32**, the playing video shrinks to make room for the ad. Select **Dismiss squeezeback** and confirm that the original layout and focus return while video continues. |
| In-Scene | The baked sign appears at **1:03** and the SIMID card at **1:04**. Select **Dismiss in-scene ad**. The card closes and the sign stays in the video until **1:11**. |
| Menu | In **Home**, press **Right** to focus the sponsored **Trail Club** tile, **Enter** to open its Native fixture destination, and **Escape** to return to the focused tile. |

The checklist uses keyboard input in desktop Edge. Testing with a physical remote, a CTV device, or an Android TV emulator is still pending.

## How it works

FFmpeg packages the program opening, ad, and resumed program as compatible MPEG-TS segments. The Node.js server orders all three into a single HLS VOD playlist with discontinuity boundaries. A companion response derives the stitched break and timed placement windows from the packaged segment durations. The player uses one HLS source through the break and all five SIMID placements.

The creative runs in an opaque-origin sandboxed iframe. It initializes a SIMID 1.2 session and acknowledges `Player:init`, `Player:startCreative`, and `Player:adStopped`. The squeezeback also sends `Creative:requestResize` using host-approved dimensions. The player resizes the existing video element and iframe, then restores the video and returns focus when the ad closes. The overlay, squeezeback, and In-Scene layer are timed by the demo sidecar. FFmpeg composites the Trail Club sign into a prepared meadow shot when it packages the program. The sign is part of the encoded video; the timed SIMID layer is a separate creative. The Pause and Screensaver ads use the same local creative. The Pause ad follows program playback state, and the Screensaver ad replaces it after inactivity. The idle timer stays off during playback and during a stitched ad break. The host layout is a CTV demonstration of the L-shaped presentation. Live VAST decisioning, third-party tracking, adaptive bitrate ladders, and Android TV device validation are outside the demo.
