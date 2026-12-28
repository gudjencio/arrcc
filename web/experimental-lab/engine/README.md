# ARRCC shared 3D laboratory

The laboratory is one shared browser shell and rendering engine. Experiment branches
must contribute experiment modules, not duplicate the shell, renderer, controls or
language interface.

## Runtime contract

- `engine/lab-runtime.js` owns experiment registration and startup sequencing.
- `engine/lab-engine.js` owns the shared Three.js renderer, camera, simulation loop, controls and existing model services.
- `experiments/*.js` register one experiment by a stable, unique ID.
- The HTML shell selects an experiment with `data-experiment`.
- An experiment receives a narrow API from the shared shell. It initializes its own
  model and must not create another canvas, renderer or page shell.
- The renderer and simulation loop remain owned by the shared laboratory. The engine is now loaded as a separate source file rather than embedded in the HTML page.

The current Solar System module is the first adapter. The existing physical model is
still hosted by the laboratory page; extracting individual scientific models into
independent modules is the next migration step. This commit establishes the registry
and startup boundary without rewriting or discarding the existing model.

## Adding an experiment

1. Add `experiments/<id>.js` and register a unique ID with
   `ARRCCLabRuntime.registerExperiment({ id, title, initialize(api) })`.
2. Load that module in the shared HTML shell.
3. Set `data-experiment="<id>"` for the branch's selected experiment.
4. Keep model parameters, random seed and experiment-specific initialization inside
   the module; use the shared API for renderer and common controls.
5. Never edit the original Ela engine branch as part of this process.

## Current limitations

This is an incremental integration boundary, not a claim that every existing model
has already been extracted. The shared renderer and legacy model code are now in
`web/experimental-lab/engine/lab-engine.js`. The current scientific models are still
co-located in that engine file; each model needs a separate extraction and smoke test
before it can be considered independently portable.
