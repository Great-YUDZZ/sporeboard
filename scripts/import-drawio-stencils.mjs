#!/usr/bin/env node
// Mengonversi stencil draw.io (XML mxStencil) menjadi data bentuk TypeScript
// untuk katalog Sporeboard. Jalankan manual saat ingin memperbarui bentuk:
//
//   node scripts/import-drawio-stencils.mjs \
//     --set "Umum=/tmp/stencils/basic.xml" \
//     --set "Diagram Alir=/tmp/stencils/flowchart.xml" \
//     --set "Panah=/tmp/stencils/arrows.xml"
//
// Sumber XML diambil dari https://app.diagrams.net/stencils/<nama>.xml
// (draw.io, Apache-2.0). Hasilnya ditulis ke
// packages/board/src/items/drawioShapes.generated.ts

import { readFileSync, writeFileSync } from "node:fs";
import { basename, resolve } from "node:path";

const args = process.argv.slice(2);
const sets = [];
let outPath = "packages/board/src/items/drawioShapes.generated.ts";

for (let i = 0; i < args.length; i += 1) {
  if (args[i] === "--set") {
    const [category, file] = String(args[i + 1]).split("=");
    sets.push({ category, file });
    i += 1;
  } else if (args[i] === "--out") {
    outPath = args[i + 1];
    i += 1;
  }
}

if (sets.length === 0) {
  console.error("Tidak ada --set. Contoh: --set \"Panah=/tmp/arrows.xml\"");
  process.exit(1);
}

function parseAttributes(text) {
  const attrs = {};
  for (const match of text.matchAll(/([a-zA-Z0-9-]+)="([^"]*)"/g)) {
    attrs[match[1]] = match[2];
  }
  return attrs;
}

function slugify(name) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// Mengubah isi blok <background>/<foreground> menjadi satu string path SVG.
function convertBlock(block) {
  let d = "";
  let currentX = 0;
  let currentY = 0;
  const num = (value, fallback = 0) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  };

  for (const match of block.matchAll(/<([a-zA-Z-]+)([^>]*?)\/?>/g)) {
    const [, tag, attrText] = match;
    const attrs = parseAttributes(attrText);
    switch (tag) {
      case "move":
        currentX = num(attrs.x);
        currentY = num(attrs.y);
        d += ` M ${currentX} ${currentY}`;
        break;
      case "line":
        currentX = num(attrs.x);
        currentY = num(attrs.y);
        d += ` L ${currentX} ${currentY}`;
        break;
      case "quad":
        d += ` Q ${num(attrs.x1)} ${num(attrs.y1)} ${num(attrs.x2)} ${num(attrs.y2)}`;
        currentX = num(attrs.x2);
        currentY = num(attrs.y2);
        break;
      case "curve":
        d += ` C ${num(attrs.x1)} ${num(attrs.y1)} ${num(attrs.x2)} ${num(attrs.y2)} ${num(attrs.x3)} ${num(attrs.y3)}`;
        currentX = num(attrs.x3);
        currentY = num(attrs.y3);
        break;
      case "arc": {
        // mxStencil arc memakai koordinat titik akhir absolut (x, y).
        const rx = num(attrs.rx);
        const ry = num(attrs.ry);
        const rotation = num(attrs["x-axis-rotation"]);
        const largeArc = num(attrs["large-arc-flag"]);
        const sweep = num(attrs["sweep-flag"]);
        currentX = num(attrs.x);
        currentY = num(attrs.y);
        d += ` A ${rx} ${ry} ${rotation} ${largeArc} ${sweep} ${currentX} ${currentY}`;
        break;
      }
      case "close":
        d += " Z";
        break;
      case "rect": {
        const x = num(attrs.x);
        const y = num(attrs.y);
        const w = num(attrs.w);
        const h = num(attrs.h);
        d += ` M ${x} ${y} L ${x + w} ${y} L ${x + w} ${y + h} L ${x} ${y + h} Z`;
        currentX = x;
        currentY = y;
        break;
      }
      case "roundrect": {
        const x = num(attrs.x);
        const y = num(attrs.y);
        const w = num(attrs.w);
        const h = num(attrs.h);
        const r = Math.min(num(attrs.arcsize), w / 2, h / 2);
        d += ` M ${x + r} ${y} L ${x + w - r} ${y} A ${r} ${r} 0 0 1 ${x + w} ${y + r}`;
        d += ` L ${x + w} ${y + h - r} A ${r} ${r} 0 0 1 ${x + w - r} ${y + h}`;
        d += ` L ${x + r} ${y + h} A ${r} ${r} 0 0 1 ${x} ${y + h - r}`;
        d += ` L ${x} ${y + r} A ${r} ${r} 0 0 1 ${x + r} ${y} Z`;
        currentX = x;
        currentY = y;
        break;
      }
      case "ellipse": {
        const x = num(attrs.x);
        const y = num(attrs.y);
        const w = num(attrs.w);
        const h = num(attrs.h);
        const rx = w / 2;
        const ry = h / 2;
        d += ` M ${x} ${y + ry} A ${rx} ${ry} 0 1 0 ${x + w} ${y + ry} A ${rx} ${ry} 0 1 0 ${x} ${y + ry} Z`;
        currentX = x + w;
        currentY = y + ry;
        break;
      }
      default:
        // Perintah gaya (stroke, fillstroke, save, restore, dashed, ...) tidak
        // menghasilkan geometri; gaya diterapkan seragam saat render.
        break;
    }
  }
  return d.trim();
}

const shapes = [];
for (const set of sets) {
  const xml = readFileSync(set.file, "utf8");
  for (const match of xml.matchAll(/<shape\b([\s\S]*?)<\/shape>/g)) {
    const block = match[1];
    const openTag = block.slice(0, block.indexOf(">") + 1);
    const attrs = parseAttributes(openTag);
    const name = attrs.name ?? "Tanpa nama";
    const width = Number(attrs.w) || 100;
    const height = Number(attrs.h) || 100;
    const backgroundMatch = block.match(/<background>([\s\S]*?)<\/background>/);
    const foregroundMatch = block.match(/<foreground>([\s\S]*?)<\/foreground>/);
    const background = backgroundMatch ? convertBlock(backgroundMatch[1]) : "";
    const foreground = foregroundMatch ? convertBlock(foregroundMatch[1]) : "";
    if (!background && !foreground) continue;

    // Titik koneksi bawaan stencil: inilah "ujung panah" yang dimaksud draw.io.
    const connectionsMatch = block.match(/<connections>([\s\S]*?)<\/connections>/);
    const connections = [];
    if (connectionsMatch) {
      for (const constraint of connectionsMatch[1].matchAll(/<constraint\b([^>]*?)\/>/g)) {
        const attrs = parseAttributes(constraint[1]);
        const cx = Number(attrs.x);
        const cy = Number(attrs.y);
        if (Number.isFinite(cx) && Number.isFinite(cy)) {
          connections.push({
            name: attrs.name ?? "",
            x: Number(cx.toFixed(4)),
            y: Number(cy.toFixed(4)),
          });
        }
      }
    }

    // Kotak teks stencil (bila ada) jadi acuan awal posisi label di dalam bentuk.
    const textMatch = block.match(/<text\b([^>]*?)\/?>/);
    let textX;
    let textY;
    if (textMatch) {
      const textAttrs = parseAttributes(textMatch[1]);
      if (textAttrs.x !== undefined && textAttrs.y !== undefined) {
        const tx = Number(textAttrs.x) || 0;
        const ty = Number(textAttrs.y) || 0;
        const tw = Number(textAttrs.w) || 0;
        const th = Number(textAttrs.h) || 0;
        textX = Number(((tx + tw / 2) / width).toFixed(4));
        textY = Number(((ty + th / 2) / height).toFixed(4));
      }
    }

    // Prefix memakai nama berkas set agar id tetap unik walau satu kategori
    // berisi beberapa set stencil.
    const setKey = slugify(basename(set.file).replace(/\.xml$/, ""));
    shapes.push({
      id: `${setKey}/${slugify(name)}`,
      label: name,
      category: set.category,
      width,
      height,
      background,
      foreground,
      ...(connections.length > 0 ? { connections } : {}),
      ...(textX !== undefined && textY !== undefined ? { textX, textY } : {}),
    });
  }
}

const header = `// BERKAS HASIL GENERATE. Jangan diedit manual.
// Dihasilkan oleh scripts/import-drawio-stencils.mjs dari stencil draw.io
// (https://app.diagrams.net/stencils, Apache-2.0, atribusi di docs/LICENSE_AUDIT.md).

export interface DrawioShapeData {
  id: string;
  label: string;
  category: string;
  width: number;
  height: number;
  background: string;
  foreground: string;
  // Titik koneksi bawaan stencil sebagai fraksi 0..1.
  connections?: Array<{ name: string; x: number; y: number }>;
  // Posisi tengah kotak teks stencil sebagai fraksi 0..1 (bila stencil mendefinisikannya).
  textX?: number;
  textY?: number;
}

export const DRAWIO_SHAPES: readonly DrawioShapeData[] = `;

writeFileSync(resolve(outPath), header + JSON.stringify(shapes, null, 2) + ";\n");
console.log(`Ditulis ${shapes.length} bentuk ke ${outPath}`);
