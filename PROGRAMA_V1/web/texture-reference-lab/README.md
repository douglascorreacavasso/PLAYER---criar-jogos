# PLAYER reference lab R2
- N1-N10 regression passed in isolated Edge/WebGL with 0 page errors, against all ten local reference images.
- New GGX BRDF using roughness/metallic/AO, broad procedural mask/wetness, four 3D pillars and analytic cast shadow rays from the four local lamps.
- A/B measured 30,585 changed canvas pixels when shadows toggled and 98,655 when wetness changed. Native normal PNG exported and validated at 512x512.
- Native chunk renderer offers 128-8192px; 512px normal export and N8 stone 4096px height export specifically tested. Real-time preview remains up to 256px.
- N9/N10 still not actual scans, GI, hybrid reflections, cinematic path tracing or verified 8K.
- No exact visual parity with medieval architecture, arched ceilings or wet stone reflection.
- All reference media are local, never in this repository.


N8 native height 4096×4096 PNG: 3,683,472 bytes, 37.76 s in isolated Edge, no page errors. This verifies texture export, not a 4K real-time corridor or N10 cinematic rendering.
