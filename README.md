# A.G.R.A. // 2D Anti-Gravity Physics Sandbox

An interactive 2D physics sandbox illustrating hypothetical "anti-gravity" systems under variable environmental conditions, matter densities, and thruster lift parameters.

## Feature Overview

1. **Environmental Gravity Slider**: Adjustable global gravity vector ranging from `-20 m/s²` to `+20 m/s²`. Scaling gravity into negative bounds causes all objects to fall upwards and collide with the ceiling.
2. **Localized Anti-Gravity Field**: An interactive, draggable glowing force-field bubble. When objects enter this bubble, the dampening power (slider range: `0%` to `200%`) modifies their gravitational acceleration:
   - At `0%`: Gravity acts normally inside the bubble.
   - At `100%`: Gravity is fully neutralized (zero-gravity drift).
   - At `200%`: Gravity is fully inverted, causing objects inside the field to float upwards.
3. **Matter Density Dropdown**: Allows toggling between low, standard, and heavy density states when spawning new spheres, cubes, triangles, and hexagons. Density affects:
   - **Mass**: Directly influences momentum, collisions, and response to forces.
   - **Atmospheric Drag**: Low density objects experience more visual drag (helium balloon style), while heavy objects cut through fields with high inertia.
   - **Collision Physics**: Impacts conservation of energy equations.
4. **Propulsion Lift**: Simulates upward vertical thrust forces applied to shapes, demonstrating active thrust anti-gravity mechanics.
5. **Real-time Telemetry Monitor**: Click any shape to inspect its values:
   - **Net Acceleration (\(a\))** in m/s².
   - **Net Kinetic Force (\(F\))** in Newtons (\(F = m \cdot a\)).
   - **Velocity (\(v\))** and **Mass (\(m\))**.
   - **Vector overlays**: Gravity (magenta), Anti-Gravity field reduction (cyan), Propulsion lift (amber), and Net velocity (green).
   - **Rolling chart**: Visualization of Force and Acceleration curves.
6. **Display Settings**: Toggle vector lines, warp lens grid lines, and **Acoustic Sensors** (real-time synthesised collision sounds scaling pitch and volume based on weight and velocity).

---

## Technical Details

- **Language**: Vanilla HTML5, CSS3, ES6 JavaScript.
- **Rendering**: HTML5 Canvas running at a 60 FPS update cycle.
- **Audio synthesis**: Web Audio API (real-time sound oscillators).
- **Physics core**: Custom rigid-body vector integrator with boundary rebounds, elastic momentum resolution, and custom drag constants.

---

## Getting Started

1. Open `index.html` in any web browser to launch the dashboard.
2. Click anywhere inside the main black physics chamber to spawn objects.
3. Left-click and drag objects to throw them.
4. Right-click and drag (or left-click drag the central core of the blue field bubble) to position the localized anti-gravity zone.
5. Experiment with the four preset buttons: **Earth Normal**, **Zero-G Drift**, **Anti-Grav Lift**, and **Field Capture (Orbit)**.
