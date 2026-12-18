# Waterfront trial, December 18, 2026

These are actual Chromium screenshots. Before and after show each version’s default camera and light. The newer shot is closer to the skyline with a lower perspective. Night shows the revised camera after a lighting change. Mobile is a 390 × 844 emulated browser. Third Street illustrates the main unresolved issue, generic ground-floor glazing.

Local HTTP startup measurements using profile.py in fresh Chromium sessions with SwiftShader at 1100 × 700. The timer ends when the application exposes its controls after submitting its initial render. It includes parsing and scene setup. It does not measure GPU presentation, a live network, the public GitHub sync loader or the offline HTML download. Bytes are the sum of completed Resource Timing encodedBodySize values at that point. The loading image is included in the revised count. Deferred assets still transfer later.

| Version | Startup sample | Resource bodies | Render calls at sample |
| --- | ---: | ---: | ---: |
| 3c040e4 | 21,667 ms | 76,959,964 B | 858 |
| Waterfront | 7,544 ms | 11,802,051 B | 674 |

These are individual runs. Device timings will vary. The reduction comes from WebP textures, a lighter HDR, precalculated street lighting and deferred loading of outer districts. Run profile.py against each dist folder to repeat. Start in the project directory and set CHROME to a Chromium executable as needed. The benchmark depends on the Python Playwright package.
