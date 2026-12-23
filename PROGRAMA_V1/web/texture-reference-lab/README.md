# PLAYER: staged reference laboratory
- Tested local WebGL N1-N10, 9 independently configured surfaces, material selection, native map generation, reference upload local, JSON feedback. Tests: 10 levels rendered; per-surface change and feedback exercised; zero page errors. Runtime map previews 64-256px.
- N1 base color; N2 diffuse; N3 tiling/mipmaps; N4 real normal sampling; N5 approximate PBR and AO; N6/N7 inherit procedural map generation (explicit decal/mask blending not proven); N8+ subdivided displaced meshes.
- N9 and N10 remain approximations, not scans, global illumination, cinematic path tracing or 8K.
- Scene is intentionally independent of the game and its saved data. Missing visual parity: medieval barrel arches, torches, cast shadows, broken/worn stone, reflective wet areas and exact geometry. No 100% claims.
- User references remain local. Reference side-by-side tests use local file selection; no source images in this repository.

