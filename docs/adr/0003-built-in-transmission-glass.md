# 0003. Use three's built-in transmission for glass

- **Status:** Accepted
- **Date:** 2026-11-29
- **Deviates from:** SPEC §4.4 and §6, which named drei `MeshTransmissionMaterial` for the high tier

## Context

Every hive is a glass prism. drei `MeshTransmissionMaterial` renders an extra pass per object, which multiplies the cost by the number of hives. Weak GPUs, and SwiftShader in CI, are sensitive to both draw calls and per-pixel cost.

## Options considered

1. **`MeshTransmissionMaterial` on the high tier.** Richer refraction, but N extra passes.
2. **Built-in `MeshPhysicalMaterial` transmission on all tiers.** One shared transmission pass. Its limitation is that transmissive meshes cannot see each other.

## Decision

- All tiers use `MeshPhysicalMaterial` transmission.
- The medium tier samples it at half resolution (`transmissionResolutionScale = 0.5`) and drops anisotropy and clearcoat.
- The frost comes from sandblasted bands, not a global blur.

## Consequences

- Combs, bees, the ground and anything else that must show through glass stay opaque.
- Measure any new transmissive mesh with SwiftShader FPS before merging (see [`.claude/rules/scene.md`](../../.claude/rules/scene.md)).
