# Macro controlled material proof
No private pictures, input recipes or reference-dependent outputs are committed. Synthetic fixture only. Copy the existing own-source dependency modules into a temporary `native/` directory: PLAYER web/texturas_core.js and Studio Games scripts/shaded_surface.py + lighting_v11.py. Use Python with numpy, Pillow and OpenCV already available; no install is performed. Use a separate output directory.
  node make_fixture.js out/plan.json
  node macro_maps.js out/plan.json out
  python macro.py out
All five fixture panels rendered locally. Normal/dirt/blend effects are functional but weak, not visual fidelity; the GGX point shows a dry/wet specular difference; native Studio height-field ray test provides independent occlusion and shadow. Height is procedural units, not measured millimeters. No IBL, global illumination, scanning or path tracing. No automatic promotions or human verdicts. N9/N10 remain structurally unverified. Stop rather than rerun same data without new feedback or measured inputs.
