# San Francisco · City in Motion

Waterfront release, December 18, 2026. [Open the public model](https://san-francisco-3d-model.greyblanket32.chatgpt.site/). All data and rendering assets needed at runtime are included.

## Start

To stream the optimized build, run this from the repository root.

```sh
python3 -m http.server 8090 --bind 127.0.0.1 --directory dist
```

Open [the local map](http://127.0.0.1:8090/) in a current browser with WebGL 2 and hardware acceleration. Stop with Ctrl+C. No login, token, build server or package install is needed. The site reads the local .gz assets directly. Use the supplied offline HTML edition to open the experience without Python. Both editions use smaller ground and aerial atlases. The offline file includes all neighborhoods in the download. Regenerate it with `python3 standalone.py` from this directory. It writes one HTML file beside the project directory. Download it fully and open in Chrome. A file viewer may block scripts.

## Try these views

- [Waterfront](http://127.0.0.1:8090/#3218,-2825,490,-124,23,0,0,0,,clear), [low roof at sunset](http://127.0.0.1:8090/#3130,-2750,325,-130,12,0,0,0,,sunset), [Ferry Building clock](http://127.0.0.1:8090/#3150,-2771,1.8,52,-18,1,0,0,,clear), [bridge in fog](http://127.0.0.1:8090/#-4098,-5328,1980,68,23,0,0,0,,fog) and [Alamo Square](http://127.0.0.1:8090/#-279,-686,1.8,82,-6,1,0,0,,clear). These links target the loopback server above.
- Drag to rotate and tilt. Right-drag or Shift-drag to pan. Zoom toward the cursor. Pinch and twist with two fingers. Use Street view, then WASD, arrows or the on-screen buttons. The compass resets north. Home returns to the waterfront.
- Press / to search for ChatGPT, Claude, Cursor, a16z, SPC or a neighborhood. Choose OpenAI → Open building → Street view → Night → Explore → Nearby cafés. Click a footprint to see company records tied to that address. Tech offices opens pin and directory filters. Turn it off to clear filters. Search always covers the complete index.
- Sky changes light and weather and optionally enables synthesized audio. Layers includes fullscreen where supported and a cinematic orbit. C hides or shows the controls. Escape or the corner arrow leaves cinematic mode.
- Transit offers stops, following and a simulated forward passenger camera. A tunnel is shown as a surface projection. Select Exit ride to return. Explore includes two step-through tours. Share saves the view, lighting and selected record to a local URL. It does not publish the build.
- To generate the before-and-after review, run `python3 -m zipfile -e review-captures.zip .` then `python3 comparison.py`. Open the generated SF-Render-Review.html in the parent directory. The original captures are in captures/legacy. Daylight upgrades are in captures/final. The final after-dark captures are in captures/night. The older night pass under captures/final is included to show the lighting correction. The review always uses the later night pass.

## Evidence and limits

Read AUDIT.md, SOURCES.md, PROGRESS.md, VERIFICATION.md and validation.txt. The previous release is available in commit a69240a. The separate project download includes its recovery bundle. No credentials or personal browser data are required. The 165,565 polygons in the source database include omitted structures, underground features and replaced landmarks. Most building heights use tags or estimates. The 8 m heightfield includes resampled 1 m survey data where valid, and interpolated older elevations elsewhere. The ground and roof shading uses local aerial imagery. No building has a verified site-specific photo façade. Close views still look procedural. The scenery beyond SF has broad terrain, land cover and pins, with no detailed regional walking model.

The directory includes 333 records, 320 distinct display names and 3,275 other discovery places. 289 company records represent registrations. No directory entry guarantees current staff presence, access or a current lease. Each record includes evidence and a review date. The filters preserve the source distinctions, including former locations and reported leases. Sectors are editorial classifications. Nearby distances are straight-line.

This is a sampled simulation. Lanes, permissions and signal phases are incomplete. The model supports OSM one-way and numeric speed tags and simple via-node turn rules. Some traffic can overlap, reset or clip, especially on bridge approaches. Transit uses one direction and illustrative speeds. It has no live timetables. People share one walk cycle with a pool of 18 nearby skeletons. Props, bikes, ships, interiors, plantings and wakes are simplified. No collision-free walk guarantee. Lighting, haze, wet asphalt and water are approximations. The canvas fallback is considerably simpler.

## Reproduce

The dist directory is authoritative. Both builds use dist/fast assets including a 2K aerial. The 8K and 4K originals are retained as sources. Rebuild textures with bash optimize.sh and python3 bake-light.py. To measure local startup, run OUT=/tmp/waterfront python3 profile.py using Playwright and Chromium. Use POSTER=1 to also capture the scene without controls and the night view. The earlier release is preserved at 3c040e4. The optional Python import utilities use raw inputs outside the repository, including a BBBike extract and city registration downloads. These raw bulk data are excluded. Refreshing data is unnecessary for use. See directory.py for extra records and relief.py, ortho.py, build_tiles.py and urban_field.py for spatial transformations. Source refreshes require validation because upstream data change.

Install Playwright for Python, Chromium and Shapely for the tests. CHROME can point to a local Chromium binary. Run the commands below individually.

```sh
python3 validation.py
NOSNAP=1 python3 check.py p5.py
MOBILE=1 NOSNAP=1 python3 check.py p5.py
NOSNAP=1 python3 check.py interaction.py
NOSNAP=1 python3 check.py experience.py
NOSNAP=1 python3 check.py bench.py
W=680 H=396 python3 qa.py rerender matrix
TRAFFIC=1 TRAVEL=1 python3 qa.py routes market roof
python3 comparison.py
python3 review_test.py
```

Set DIST to the older dist directory to reproduce the before pass. The photographic comparison uses fixed cameras and paused simulation samples. Frame timing uses a separate running simulation. Re-run the benchmark on the target GPU before making performance claims.

## Publishing improvements

The shared ChatGPT Site checks the public main branch for changes under dist/ on page load. Commit tested static assets together. Reload an open tab to check for updates. If GitHub is unavailable, the site can use a previously cached release or its bundled version. Changes to Python scripts or documentation alone have no effect on the displayed model.
