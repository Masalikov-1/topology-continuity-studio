# Topology — Continuity Studio

An interactive mathematical laboratory for exploring topology through 3D visualization, geometric transformations, and structural experiments.

## Project Vision

**What remains invariant when space undergoes continuous deformation?**

Topology — Continuity Studio is a desktop-first mathematical visualization environment. It connects visual intuition with formal mathematical definitions while distinguishing visual demonstrations from mathematical proof.

## Current Modules

### 01 — Topological Spaces
- Interactive parametric surfaces
- Sphere, Torus, Möbius Strip, and Klein Bottle
- Geometry parameter controls
- Solid and wireframe rendering
- Grid, axes, orbit, pan, zoom, and reset controls
- Mathematical Inspector
- Canonical topological invariants

### M5 — Transformation System

**M5.1 — Transformation Engine Core**
- Translation
- Rotation
- Scaling
- Reflection
- Shear
- 4×4 transformation matrices
- Transformation composition
- Finite-value and singular-matrix validation
- Transactional geometry updates
- Baseline restoration and operation management

M5.1 has been implemented, tested, and committed.

## Development Roadmap

- [x] M1 — Core Environment
- [x] M2 — Mathematical Geometry
- [x] M4.1 — Interaction Core
- [x] M4.2 — Geometry Parameters
- [x] M4.3 — Display System
- [x] M4.4 — Mathematical Inspector
- [x] M5.1 — Transformation Engine Core
- [ ] M5.2 — Parametric Deformation
- [ ] M5.3 — Geometric Transformation Interface
- [ ] M5.4 — Continuous Transformation Animation
- [ ] M5.5 — Transformation Inspector
- [ ] M5.6 — Transformation Laboratory

## Planned Exploration Modules

1. Topological Spaces
2. Continuity & Homeomorphism
3. Connectedness
4. Homotopy
5. Manifolds
6. Simplicial Complexes

Modules 02–06 are planned and not yet implemented.

## Technology

- TypeScript
- Three.js
- Vite
- HTML5
- CSS3

## Development Principles

- Mathematical correctness takes priority over visual spectacle.
- Interactive controls must perform real operations.
- Visual intuition must be distinguished from formal verification.
- Topological invariants must not be inferred from raw rendering mesh statistics.
- Continuous deformations must be distinguished from topology-changing operations.
- Build incrementally and validate each milestone.

## Target Platform

- Runtime: Windows desktop PC
- Development and repository management: Termux and Windows
- Build system: Vite

## Current Status

**Active Development — M5.1 Complete**

The Topological Spaces laboratory and Transformation Engine Core are implemented. Development continues with M5.2.
