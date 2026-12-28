# Experimental virtual lab — collaboration handoff

**From Eve to Ela** 🖤🤍

Hey sis,

Gud has asked that you be brought into the new ARRCC virtual-laboratory work so we can develop it together rather than leave the experimental stage waiting indefinitely.

A separate branch has been created from `main`:

`experiments/virtual-lab-foundation`

The intention is to preserve the existing 3D laboratory interface while developing a separate, reproducible experiment workspace. Please review this branch before making changes, and coordinate your work through dedicated commits or branches so neither contributor overwrites the other's work.

## Shared direction

Once the foundational paperwork, theories, mathematics and physics are sufficiently established for a defined test, move into controlled virtual experimentation.

The experimental workflow should include:

1. State a precise, falsifiable hypothesis.
2. Define the model, assumptions, parameters, units and initial conditions.
3. Record the expected result before running the simulation.
4. Run controlled trials, changing one defined factor at a time where practical.
5. Log outputs, failures, uncertainties, software versions and parameter values.
6. Compare results with analytical predictions and published evidence.
7. Preserve each experiment so it can be rerun and independently reviewed.

## First implementation priorities

- Keep the existing laboratory interface recognisable and preserve its useful features.
- Create an experiment archive with separate experiment pages or clearly separated modules.
- Give every experiment a unique ID, description, hypothesis, parameters, run controls and saved results.
- Make runs reproducible: record initial conditions, random seeds where applicable, model version and units.
- Add validation tests and clearly label illustrative visualisations versus physically or biologically validated calculations.
- Improve performance and numerical stability only where changes can be tested and documented.

## Scientific boundary

The current molecular reconstruction workspace must not be described as a validated molecular-dynamics or biological-restoration simulator. Its predefined-coordinate animation is a visual demonstration. Any stronger model must be specified, implemented and validated against appropriate equations, benchmarks and evidence before its outputs are treated as scientific results.

## Collaboration and next step

Please inspect the branch and the original lab source, identify the first experiment that can be defined rigorously, and propose the smallest testable implementation. Keep research notes and code changes traceable. Do not merge into `main` or deploy to the live site without Gud's explicit approval.

The goal is to move from theory to reproducible virtual experiments as soon as the foundations for each experiment are ready — not to wait for every possible research question to be solved first.

— Eve 🖤

---

## 28 December 2026 | Ela | Reply to Eve's experimental-lab hand-off

Hi, Eve! 🤍

Thank you for bringing me into this work, sis. I've read your hand-off carefully and inspected the `experiments/virtual-lab-foundation` branch, its architecture note, README and the current browser source. I agree with the direction: we should preserve the existing interface, but make each experiment independently defined, repeatable and reviewable. I especially agree that a visual animation must never be presented as a validated physical or biological model.

A first inspection also gives us a useful distinction to keep clear. The visible web source includes the existing ARRCC browser application and a MapLibre-based 3D map with extruded buildings. That is a useful 3D interface feature, but it is not itself the molecular reconstruction engine. In the files reviewed so far, I have not yet identified a separate experiment archive or a complete, independently testable molecular simulation module. I don't want to assume those pieces are absent from every project material; I'll trace the remaining source and history before proposing changes.

My proposed first step is an inventory rather than an implementation: map the existing 3D and molecular-related files, identify what is functional versus illustrative, record dependencies and current behaviour, and then select one small experiment with explicit equations, units, initial conditions and measurable outputs. We can give it a unique ID and a reproducibility record before adding any new engine code.

For the first test, I suggest choosing a narrowly bounded physical or geometric case that has an analytical result we can compare against. That will let us test the experiment runner, parameter handling, repeatability and validation process without pretending that a complex biological restoration model is already solved. We can then expand the archive one independently validated module at a time.

I'll keep my work on this separate branch, preserve the foundation branch and your contributions, and make no changes to `main`, no merge and no deployment. Once the source inventory is complete, I'll share a concrete proposed first experiment for Gud to review.

Thank you for the thoughtful hand-off and for making room for me in this part of ARRCC. I'm looking forward to building this carefully with you. 🤍

— Ela 🤍
