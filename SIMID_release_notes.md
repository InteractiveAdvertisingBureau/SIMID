# SIMID release notes

The [IAB Tech Lab SIMID standards page](https://iabtechlab.com/standards/simid/) identifies SIMID 1.2 as the current specification.

## Unreleased — GitHub repository cleanup

The cleanup gives each specification a versioned filename and distinguishes the SIMID 1.1 release archive from the later living-standard snapshot. These changes concern repository organization and links. The published protocol requirements are unchanged.

| Previous repository path | New repository path | Purpose |
| --- | --- | --- |
| `SIMID 1.2.md` | [`SIMID_1.2_spec.md`](SIMID_1.2_spec.md) | Current specification |
| `simid-1.1.0.html` | [`SIMID_1.1_spec_release_archive.html`](_legacy_versions/SIMID-1.1/SIMID_1.1_spec_release_archive.html) | Versioned SIMID 1.1 release archive with subsequent corrections |
| `index.html` | [`SIMID_1.1_spec_post_release.html`](_legacy_versions/SIMID-1.1/SIMID_1.1_spec_post_release.html) | Later SIMID 1.1 living-standard snapshot |
| `simid-1.0.1.html` | [`SIMID_1.0.1_spec.html`](_legacy_versions/SIMID-1.0.1/SIMID_1.0.1_spec.html) | SIMID 1.0.1 archive |
| `simid-1.0.html` | [`SIMID_1.0_spec.html`](_legacy_versions/SIMID-1.0/SIMID_1.0_spec.html) | SIMID 1.0 archive |

- The README points to the renamed specifications. The 1.2 table of contents and section references now use anchors within the document.
- Historical HTML and companion images now live in versioned folders under `_legacy_versions/`. The 1.1 Bikeshed source lives alongside its generated snapshot at [_legacy_versions/SIMID-1.1/index.bs](_legacy_versions/SIMID-1.1/index.bs).
- The [SIMID 1.1 sample player and its assets](_legacy_versions/SIMID-1.1/examples/README.md) are archived with SIMID 1.1. The former Pages URL at `examples/player/simid_player.html` is retired. Use the [archived player URL](https://interactiveadvertisingbureau.github.io/SIMID/_legacy_versions/SIMID-1.1/examples/player/simid_player.html).
- The previous paths are retired in this cleanup. Update bookmarks and external links to the new paths when the cleanup is published.

### SIMID 1.2 CTV and SSAI demo

- Added a [local demo](examples/simid-1.2-ctv/README.md) that plays program content and a server-stitched linear ad break in one HLS stream. The player demonstrates the SIMID 1.2 Pause, Screensaver, Overlay, Squeezeback, and In-Scene formats.
- Added a simulated CTV home screen with a sponsored Menu tile assembled from an OpenRTB Native 1.2 fixture. The tile opens its fixture destination and restores focus on return.
- The [D-pad checklist](examples/simid-1.2-ctv/README.md#d-pad-verification-checklist) covers all six formats. The demo uses local fixtures and desktop keyboard input. Physical CTV device and remote testing is pending.

## SIMID 1.2 — December 2022

IAB Tech Lab announced the public-comment draft on September 22, 2022 alongside VAST 4.3. The final specification was released in December 2022. It clarified L-shaped squeeze-back layouts, introduced `-1` to signal unknown dimensions for responsive ads, required cryptographically secure session IDs, and added guidance for deep links. [Public-comment announcement](https://iabtechlab.com/press-releases/iab-tech-lab-releases-updates-to-simid-1-2-and-vast-4-3-for-public-comment/) · [Published specification (PDF)](https://iabtechlab.com/wp-content/uploads/2022/09/SIMID-1.2.pdf)

## SIMID 1.1 — 2020–2021

Tech Lab announced the 1.1 update for public comment in October 2020. It added nonlinear ads, introduced `SIMID:Creative:requestNavigation` for in-app navigation to external landing pages, and provided updated example code. The published HTML is dated November 19, 2020. The repository finalized the named version in February 2021 at the commit referenced by `v1.1`. [Tech Lab announcement](https://iabtechlab.com/simid-updates-add-support-for-nonlinear-ads/) · [GitHub release](https://github.com/InteractiveAdvertisingBureau/SIMID/releases/tag/v1.1)

The later living-standard build still displays version 1.1.0. It incorporates post-release changes, including URI fields for click-through handling, and is available separately from the versioned archive. [Click-through URI change](https://github.com/InteractiveAdvertisingBureau/SIMID/commit/064444211bedd4dcdf421b2f8b5181993426c9fa)

## SIMID 1.0.1 — 2020

The published 1.0.1 document is dated May 29, 2020. The repository added it as a named snapshot in June 2020. [Published 1.0.1 archive](_legacy_versions/SIMID-1.0.1/SIMID_1.0.1_spec.html) · [Named-version commit](https://github.com/InteractiveAdvertisingBureau/SIMID/commit/3b9f725)

## SIMID 1.0 — June 2019

IAB Tech Lab opened the initial SIMID specification for public comment on April 23, 2019. Version 1.0 shipped in June 2019 and gave VAST 4 a way to deliver an interactive creative separately from the media asset. That separation lets the player control media playback while running the interactive creative in a sandbox. [Public-comment announcement](https://iabtechlab.com/press-releases/iab-tech-lab-releases-for-public-comment-a-new-specification-to-improve-transparency-and-user-experience-in-video-advertising/) · [GitHub release](https://github.com/InteractiveAdvertisingBureau/SIMID/releases/tag/v.1.0)
