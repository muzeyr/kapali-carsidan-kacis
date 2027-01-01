#!/bin/sh
# Eşyaları küçültür: sadeleştir, doku 512 webp. Kullanım: gercek_kucult.sh <indirme> <public/gercek> <gltf-transform yolu>
set -e; mkdir -p "$2/esya"
for s in exterior_aircon_unit:0.03 street_lamp_01:0.07 metal_trash_can:0.12 planter_box_01:0.08 trashbag:0.4 cardboard_box_01:0.05 plastic_monobloc_chair_01:0.35 round_wooden_table_02:0.25 utility_box_01:0.5 plastic_crate_02:0.15 wooden_crate_01:0.15 machete:0.6 hatchet:0.4 baseball_bat:0.5 service_pistol:0.07; do
  a=${s%:*}; r=${s#*:}; "$3" optimize "$1/$a/$a.gltf" "$2/esya/$a.glb" --compress quantize --texture-compress webp --texture-size 512 --simplify true --simplify-ratio $r --simplify-error 0.06 --palette false >/dev/null; echo "$a $(($(wc -c < "$2/esya/$a.glb")/1024)) KB"
done
