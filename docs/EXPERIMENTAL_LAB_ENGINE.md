# ARRCC Experimental 3D Laboratory

## Purpose

The browser-based laboratory provides a shared 3D environment for repeatable exploratory runs. It combines a particle-physics teaching scene, a solar-system and celestial-body scene, black-hole visualisations, spacetime display layers, and a separate molecular-geometry demonstration workspace.

The standalone entry point is `web/experimental-lab/index.html`. It can be served as a static page. The interface loads the pinned Three.js release 0.128.0 from a public content network, with a second host as fallback.

## Changes in this experimental revision

- Physics updates now use a fixed 120 Hz simulation step, independent of display refresh rate, with a bounded accumulator to prevent unbounded catch-up after slow frames.
- The simulation pauses while the page is hidden and resumes only if it was running before the page became hidden.
- Stochastic choices use a seeded xorshift32 generator. Applying a seed resets the initial scene. The same seed and ordered user actions reproduce the same seeded random choices.
- An experiment-record export captures the seed and generator state, model version, time settings, particle states, black-hole states, celestial-body states, and molecular-zone summary.
- Existing scientific caveats remain visible in the interface and are repeated in exported records.

## Reproducibility protocol

For a comparable run:

1. Use the same exact source revision.
2. Enter the same integer seed.
3. Apply the seed and reset the scene.
4. Perform the same ordered sequence of actions and parameter changes.
5. Export the experiment record and retain it with the run notes.

The record is a state and provenance snapshot, not a complete replay file. Exact deterministic replay across different browsers, hardware, or runtime versions is not guaranteed. A future experiment recorder should log timestamped user actions and all model parameters, then provide a validated replay mechanism.

## Scientific scope and limitations

This application is an educational, reduced-order visual simulation. It is not a validated astrophysical hydrocode, precision N-body ephemeris, general-relativity solver, quantum chromodynamics solver, or complete Standard Model interaction engine.

The molecular workspace animates predefined reference coordinates and bonds. Its restoration action moves displayed atoms back toward those coordinates. It does not calculate molecular dynamics, quantum chemistry, reaction pathways, cellular mechanisms, tissue repair, or biological restoration.

Visual plausibility must not be reported as scientific validation. Each new physical or molecular model should have explicit assumptions, units, initial conditions, numerical tests, comparison data, uncertainty bounds, and an independently reviewable validation status.

## Branch and release boundary

This revision is isolated on `research/ela-virtual-lab-engine`. It does not change `main`, merge another branch, or deploy a website. It is available for review and controlled testing before any production integration.
