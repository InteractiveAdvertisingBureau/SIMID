<img src="images/iab-tech-lab-logo.jpg" alt="IAB Tech Lab" width="240">

# Secure Interactive Media Interface Definition (SIMID)

Read the current [SIMID 1.2 specification](SIMID_1.2_spec.md).

See the [release notes](SIMID_release_notes.md) for the version history and repository path changes. IAB Tech Lab maintains the [SIMID standards page](https://iabtechlab.com/standards/simid/).

## Previous versions

- [SIMID 1.1 release archive](https://interactiveadvertisingbureau.github.io/SIMID/_legacy_versions/SIMID-1.1/SIMID_1.1_spec_release_archive.html)
- [SIMID 1.1 post-release living-standard snapshot](https://interactiveadvertisingbureau.github.io/SIMID/_legacy_versions/SIMID-1.1/SIMID_1.1_spec_post_release.html)
- [SIMID 1.0.1](https://interactiveadvertisingbureau.github.io/SIMID/_legacy_versions/SIMID-1.0.1/SIMID_1.0.1_spec.html)
- [SIMID 1.0](https://interactiveadvertisingbureau.github.io/SIMID/_legacy_versions/SIMID-1.0/SIMID_1.0_spec.html)

Try the [archived SIMID 1.1 sample player](https://interactiveadvertisingbureau.github.io/SIMID/_legacy_versions/SIMID-1.1/examples/player/simid_player.html) or [run the legacy demo locally](_legacy_versions/SIMID-1.1/examples/README.md).

## Examples

Run the [SIMID 1.2 CTV and SSAI demo](examples/simid-1.2-ctv/README.md) locally. It includes a stitched HLS ad break, five SIMID placements, and a Native Menu tile on a simulated CTV home screen. Use the keyboard as a D-pad to navigate both screens.

## Contributing

Propose edits to the current specification in [`SIMID_1.2_spec.md`](SIMID_1.2_spec.md).

For maintenance of the SIMID 1.1 post-release snapshot, edit [`index.bs`](_legacy_versions/SIMID-1.1/index.bs) and run [`scripts/build.sh`](_legacy_versions/SIMID-1.1/scripts/build.sh) to regenerate [`SIMID_1.1_spec_post_release.html`](_legacy_versions/SIMID-1.1/SIMID_1.1_spec_post_release.html). Run [`scripts/watch.sh`](_legacy_versions/SIMID-1.1/scripts/watch.sh) to rebuild when `index.bs` changes. Include the source and its rebuilt HTML in the same pull request.
