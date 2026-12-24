<img src="../../../images/iab-tech-lab-logo.jpg" alt="IAB Tech Lab" width="240">

# SIMID 1.1 sample player

This is the SIMID 1.1-era sample player, with later fixes carried over from the repository. The player includes linear and nonlinear creatives. The original linear-only example is available in the [SIMID 1.0 release](https://github.com/InteractiveAdvertisingBureau/SIMID/tree/v.1.0/examples). Use the [hosted demo](https://interactiveadvertisingbureau.github.io/SIMID/_legacy_versions/SIMID-1.1/examples/player/simid_player.html) to try it without a local setup.

## Run locally

1. From the repository root, start a local HTTP server with Python 3.

   ```sh
   python3 -m http.server 8000 --bind 127.0.0.1
   ```

   On Windows, you can use `py -3 -m http.server 8000 --bind 127.0.0.1` instead.

2. Open [http://127.0.0.1:8000/_legacy_versions/SIMID-1.1/examples/player/simid_player.html](http://127.0.0.1:8000/_legacy_versions/SIMID-1.1/examples/player/simid_player.html) in your browser. Serve the repository over HTTP so the player can load its scripts, creatives, and media by relative path.
3. Click **Start ad playback** to run the default linear overlay. To try a different creative, select a template such as **survey** or **banner_nonlinear**, then click **Initialize the creative** and **Start ad playback**.
4. Press **Ctrl+C** in the terminal to stop the local server.

The player code is in [`player/`](player/), the creative templates are in [`creatives/`](creatives/), and the sample media files are in [`media/`](media/). The player and creatives share [`simid_protocol.js`](simid_protocol.js).
