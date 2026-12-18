#!/usr/bin/env bash
set -eu
cd dist
mkdir -p fast
convert clouds.hdr -resize 512x256 fast/sky.hdr
convert city-small.png -filter box -resize 2048x2048 -quality 86 fast/city.webp
convert bay.png -filter box -resize 1536x1536 -quality 80 fast/bay.webp
convert canopy.png -filter box -resize 2048x2048 -quality 91 fast/canopy.webp
convert ortho-mobile.jpg -resize 2048x2048 -quality 83 fast/ortho.webp
for t in asphalt_02 concrete_pavement red_brick_03 grey_plaster asphalt_02nor_gl concrete_pavementnor_gl asphalt_02rough concrete_pavementrough; do
 convert "$t.jpg" -resize 512x512 -quality 85 "fast/$t.webp"
done
du -ah fast
