/* ARRCC shared laboratory runtime.
 * The shell and renderer are shared; experiment modules register only their
 * own initialization logic. No experiment should create a second lab UI.
 */
(function (global) {
  "use strict";

  const experiments = new Map();
  let state = "idle";
  let activeExperiment = null;

  function registerExperiment(definition) {
    if (!definition || typeof definition.id !== "string" || !definition.id.trim()) {
      throw new TypeError("An experiment must provide a non-empty id.");
    }
    if (typeof definition.initialize !== "function") {
      throw new TypeError("Experiment " + definition.id + " must provide initialize(api).");
    }
    if (experiments.has(definition.id)) {
      throw new Error("Duplicate ARRCC experiment id: " + definition.id);
    }
    experiments.set(definition.id, Object.freeze({
      id: definition.id,
      title: definition.title || definition.id,
      initialize: definition.initialize
    }));
  }

  async function start(options) {
    if (state === "starting" || state === "ready") {
      throw new Error("The ARRCC laboratory has already been started.");
    }
    const settings = options || {};
    const experiment = experiments.get(settings.experimentId);
    if (!experiment) {
      throw new Error("Unknown ARRCC experiment: " + String(settings.experimentId));
    }
    if (typeof settings.initializeEngine !== "function" ||
        typeof settings.startRenderLoop !== "function") {
      throw new TypeError("The shared laboratory engine is missing a startup function.");
    }

    state = "starting";
    activeExperiment = experiment.id;
    try {
      await settings.initializeEngine();
      await experiment.initialize(Object.freeze(settings.api || {}));
      await settings.startRenderLoop();
      state = "ready";
      if (typeof settings.onReady === "function") settings.onReady(experiment);
      return experiment;
    } catch (error) {
      state = "failed";
      if (typeof settings.onError === "function") settings.onError(error, experiment);
      throw error;
    }
  }

  function getState() {
    return Object.freeze({ state, activeExperiment, experimentIds: Array.from(experiments.keys()) });
  }

  global.ARRCCLabRuntime = Object.freeze({ registerExperiment, start, getState });
})(window);
