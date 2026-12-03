# Augmenta Smooth Filter Simulation

Interactive, browser-based position smoothing. The simulation includes one noisy input, one smoothed output, a live trajectory and a five-second history of the X position.

The three smoothing settings use the position filter's labels and defaults: Min Cutoff (0.1), Beta (1), and Derivative CutOff (1). Input SNR and sample rate only affect the simulated input. The virtual space is 4 × 2.4 m.

Open the [live simulation](https://augmenta-tech.github.io/1E-filter-simulator/). The site is static and served from the default branch. For local testing, serve the repository root with an HTTP static server (ES modules require HTTP).

Credit: inspired by [Géry Casiez's original interactive demonstration](https://gery.casiez.net/1euro/InteractiveDemo/). The new interface and implementation do not load the legacy demo scripts. The original source remains in Git history.
