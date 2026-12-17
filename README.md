# San Francisco · City in Motion

[Explore the live model](https://san-francisco-3d-model.greyblanket32.chatgpt.site/)

[![Waterfront and skyline](dist/preview.jpg)](https://san-francisco-3d-model.greyblanket32.chatgpt.site/)

Search the tech directory, walk through San Francisco or follow a simulated ferry across the Bay. The model uses a fixed geographic snapshot. WebGL 2 provides the most detail. Browsers without WebGL automatically switch to a lighter 3D view with simplified geometry and fewer effects.

## Run locally

From the repository root run

```
python3 -m http.server 8090 --bind 127.0.0.1 --directory dist
```

Open http://127.0.0.1:8090 in Chrome. Press Ctrl+C to stop. Keep the .gz files as binary files without automatic HTTP decompression. Use hardware acceleration. Desktop loads an 8192-pixel ground texture where supported.

## Explore

- Drag to orbit and tilt. Right-drag or Shift-drag to pan. Scroll over a location to zoom. Touch uses drag, pinch and twist. The compass faces north and Home returns to the waterfront.
- Search for ChatGPT, Claude, Cursor, YC, Salesforce, Databricks or a neighborhood. Search also includes cafés, restaurants, bars, museums, viewpoints and named parks. The Tech offices button toggles labels. Explore opens the directory, tours and nearby places.
- Pick OpenAI, choose Open building, then Street view. Drag to look around, walk with WASD or the arrows, switch to Night and choose Explore → Nearby cafés. Close a card with × or Escape. A building can also be picked directly. Only address-matched buildings have tenant lists.
- Use Layers → Bay Area overview to see regional pins, or search by city. Nearby companies share buildings, so only a few labels are shown at a time. Use search to resolve overlaps. The two tours are step-through itineraries.
- Transit opens simulated routes and stops. Selecting an underground route shows its path projected on the surface. Use Clear route to return to the office layer. Share saves a camera, street mode, day/night, tech labels and optional company in the URL. Use the hosted model to share a link with friends. Local links need the same file location or server.

## Scope and remaining work

**Visual fidelity**. The street scene is a geometric reconstruction with photographic surface materials. No location-specific storefront or façade photos are included. The custom landmarks, street furniture, people, trees, cars and signs remain stylized. Water reflections are sampled from a mirrored camera, with simplified waves and wakes. Trees are sparse where public point data are sparse. Unmapped individual windows, doors and signs should not be interpreted as real.

**Geography**. The model includes 165,565 building outlines in the San Francisco area. Survey and tag gaps require height estimates. The footprint importer uses closed ways and omits some multipolygon buildings. Terrain, building plinths and entrances are approximate. Street view snaps to a modeled roadside and allows free walking without collision barriers. Roads may overlap sidewalks or clip on steep grades. Bridges use simplified spans and approaches. Beyond SF, coverage is regional terrain, land use, major roads and campus pins. Zoomed regional cities do not have SF-level buildings or walking detail.

**Directory**. The 324 company-location records represent 313 display names. There are 16 headquarters, 16 principal offices, 2 local offices, 2 former locations and 288 city registrations. These counts include 12 regional headquarters. The latter are approximate campus-level positions. City registrations can outlast a move and are not proof of current physical tenancy. 299 pins are address-matched to 154 distinct footprints. Another 13 use city address points. See dist/offices.json for each address, coordinates, aliases, type, source and date.

**Motion**. Timings are simulated. Cars and pedestrians populate a moving neighborhood. Directed ways, numeric speed limits, simple via-node turn restrictions, stop signs, crosswalk timing, brake lights, blinkers, queues and basic yielding are modeled. There is no complete lane connectivity, conditional restriction parsing, citywide persistent traffic, collision solver or real signal timing. Signal directions use the closest axis. Some vehicles may intersect, reset at dead ends or clip on grades. Train, cable car and ferry runs repeat one mapped direction at illustrative speeds. Route endpoints outside the extract are clipped. No live tracking, timetables or service predictions.

## Project and verification

- dist contains all runtime code, data and license files. PROGRESS.md is the checkpoint log. SOURCES.md records provenance. validation.txt is the data audit.
- Recreate the portable HTML with python3 standalone.py. This does not modify dist.
- For optional tests, install Python packages playwright and shapely, then install Playwright Chromium or set CHROME to an installed Chromium executable. Run python3 validation.py, python3 check.py p5.py, MOBILE=1 python3 check.py p5.py, python3 check.py interaction.py and python3 check.py network.py from this directory. The test harness starts a loopback server on port 8091 and writes review frames to /tmp. Mobile results are emulation.
- The remaining Python utilities document the import process. They use a sibling raw directory, which is not required to run the experience. The raw bulk registry, OSM extract and other caches are excluded. The processed files in dist are authoritative for this build. Upstream data change. Recheck source IDs, office classifications and matches before refreshing. Never replace a working snapshot without rerunning the checks.
