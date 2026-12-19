# Handoff · ChatGPT · 2026-12-19
- Install button now absolute beneath the wooden drawer, outside its flow (only visible while open and install eligible). Existing install handling unchanged.
- Replaced repeated procedural drawer grain with ambientCG Wood092 (CC0, source in docs/drawer-texture.md), horizontal grain, warm shading, recessed wells and apron. Dice-box renderer untouched.
- Grain on clipped transform layer tracks the carousel at exactly the same horizontal offset and snap easing; apron stays fixed as drawer front. Rubberband limited to 80px.
- Both drawer gesture suites pass, with new assertions for wood drag/snap synchronization. Visual texture checked; physical-device/browser rendering QA pending. Main untouched.
