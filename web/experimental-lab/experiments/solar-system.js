/* Solar System experiment module for the shared ARRCC laboratory shell. */
(function (global) {
  "use strict";
  const runtime = global.ARRCCLabRuntime;
  if (!runtime) throw new Error("ARRCC shared laboratory runtime must load before experiment modules.");

  runtime.registerExperiment({
    id: "solar-system",
    title: { fr: "Système solaire", en: "Solar System" },
    initialize(api) {
      api.seedExperiment(api.experimentSeed);
      api.setSeedInput(api.experimentSeed);
      api.initializeSolarSystem();
      api.refreshObjectList();
      api.updateMolecularWorkspace();
      api.prepareInterface();
    }
  });
})(window);
