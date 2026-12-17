# Local verification · 17 December 2026

## What was tested

The original published dist matched a69240a. The baseline is frozen in recovery/sf-original.bundle in the downloadable project. Verification used real draws from Chromium with Three r160 and ANGLE SwiftShader on Linux. Viewport emulation does not test mobile GPUs, iOS Safari or a physical phone. No remote or production change was made.

| Check | Observation |
| --- | --- |
| Geometry | 165,565 original polygons inspected by the data check. The runtime skips some underground or duplicated features and substitutes landmark meshes. |
| Pins | 333 records for 320 names. 303 links to 158 footprints passed the within-1.5-m polygon test. The original address geocode may be offset by up to 22.1 m. The 30 other pins are address, campus or corridor approximations. |
| Evidence | 289 registrations, 16 headquarters, 16 principal offices, 6 local offices, 2 community campuses, 1 engineering office, 1 reported lease, 2 former locations. The geometry test does not prove occupancy. |
| Mobility | 24,714 segments and 1,934 restrictions. No failures in the 2,862 evaluated via-node turn comparisons. All six representative signal approaches held traffic in the simulated crossing phase. Minimum separation in the two-car Bluxome stop test was 6.1 m between centers. |
| Transit | 17 route geometries, 405 stop records. Every extracted stop is within 95 m of its route. Some alignments are clipped to the source region. Four onboard/follow views were rendered. |
| Interaction | Desktop 1050 × 660 and emulated phone 390 × 844. Search ChatGPT → OpenAI → 1455 Third Street → Street view → Night → Nearby cafés → Plentea. Exact pose and camera matrix retained on night and label change. Additional tests covered building picking, tour, route selection, share reload, filters, aliases, cinematic mode and the local file build. |
| Render review | 40 camera and lighting combinations per build. Ten locations, street and aerial, daylight and night. Reviewed initial and revised night lighting. Separate Ferry Building rooftop, street and skyline passes. The review test verifies all 80 JPEGs decode and each pairing differs. |
| Weather | All nine setters preserved pose, goal, camera position and quaternion. Individual weather effects inspected in the sky and water capture sets. Audio is user-activated. The mix was not evaluated through speakers. |

## Timing method

The bench.py test uses the default moving waterfront. It waits for a rendered simulation frame and reads back a single pixel each frame to force GPU completion. That synchronization is deliberately expensive. It discards four warm-up frames, times the following eight during adaptation, then times twelve settled frames. Software rendering is not representative of hardware-accelerated Chrome. The sample is short, excludes startup and does not measure navigating through a dense scene.

| Viewport | Initial build of the upgrade, 8 frames | Adaptive pass, first 8 | Steady camera, next 12 | Final buffer |
| --- | ---: | ---: | ---: | ---: |
| Desktop | 0.40 FPS | 1.42 FPS | 15.20 FPS | 656 × 412 |
| Emulated phone | 0.70 FPS | 2.03 FPS | 13.19 FPS | 243 × 527 |

The optimization caches the static color and logarithmic depth in a half-float target when performance drops. It keeps people, cars, boats, water, sky and nearby foliage live. The selected low setting also reduces distant traffic detail. The desktop draw count in the cached pass fell from about 860 to 7. Pan, orbit, lighting, layer and viewport changes invalidate the cache. Moving-camera rates can be much lower. The 60 FPS desktop and 30 FPS mobile goals have not been demonstrated. Timing samples precede the final Mission Bay material and landmark edits. For the short instrumented run see measurements.json.

## Gaps to prioritize

1. Acquire authorized, date-stamped ground photography or licensed mesh coverage with the right to render and redistribute. No paid key was available. The shipped local implementation has no paid dependency. Address-specific façades, storefront interiors, paving and material aging are still the largest visual gap.
2. Model missing façades and landmark details, Alameda and peninsula context and the Bay Bridge approaches. Check overpasses, shoreline seams, the switchback walls and attached front doors against more survey control points. The camera can enter geometry.
3. Add more licensed skeletons, gait blending, reliable feet and hand placement, additional vehicle classes, passenger interiors, lane and turn connectivity, timed signal plans and pathfinding. There is no guarantee against collisions. No authentic schedule or live transit feed is implied.
4. Obtain current tenant evidence for registrations. Preserve the distinction between filings, mailing addresses and physical occupancy. Check regional point accuracy individually before treating pins as building entrances.
5. Profile on physical desktop and mobile GPUs. Verify frame pacing, texture memory, loading, accessibility and audio on those devices. Sky and local light are approximations. Fog layers, cached reflections and canopy occlusion are not a physically solved atmosphere or full ray tracing.

## Final visual pass

The comparison reuses unaffected views from the local development passes. All four Mission Bay upgrades were replaced following the arena and glazing revisions. The last office check first revealed a side-on sidewalk view that failed to show the destination. Building-linked records now use the opposite pavement and face the pin. The desktop and phone captures in captures/interaction show the new view. The approach is geometric and does not verify an entrance or a safe pedestrian path. The two final tests used the single-file local edition on desktop and the loopback server for phone emulation.
