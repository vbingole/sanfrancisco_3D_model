# Rebuilding the photo atlas

The release includes the packed texture and needs no external photography service. For each entry in tiles.json, download its image URL to the listed local filename in this directory, or copy those nine JPEGs from the extracted SF-Photo-Library photos folder. Verify the dimensions w × h. Wikimedia thumbnails can change. Keep the original author and license information when reusing any photo.

Serve this directory locally with `python3 -m http.server --bind 127.0.0.1 8099`. Visit http://127.0.0.1:8099/compile.html in Chromium and save the result as dist/fast/frontage.webp in the project. The compiler resamples the four source corners of each patch to straighten tilted windows and align repeated bays. WebP bytes may vary by browser version. The ordering matches the shader slots in dist/app.js and dist/architecture.js.

See [SOURCES.md](../SOURCES.md) for credit, usage and licenses. The full reference archive stays separate from the scene download.
