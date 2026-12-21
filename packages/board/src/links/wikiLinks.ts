import * as Y from "yjs";
import type { SporeBoardDoc } from "../yjs/doc.js";

// Wiki-link antar kartu: teks [[Judul Kartu]] di dalam isi item menjadi tautan
// ke kartu lain. Graf ini diturunkan ulang dari isi dokumen, tidak disimpan
// sebagai data terpisah.

export interface WikiLink {
  // Kunci stabil untuk id edge turunan.
  key: string;
  fromId: string;
  toId: string;
  label: string;
}

export interface WikiGraph {
  links: WikiLink[];
  outgoingByItem: Map<string, WikiLink[]>;
  backlinksByItem: Map<string, WikiLink[]>;
  titleById: Map<string, string>;
  unresolved: Array<{ fromId: string; label: string }>;
}

const WIKI_LINK_PATTERN = /\[\[([^\]\n]{1,120})\]\]/g;

export function extractWikiLinkLabels(text: string): string[] {
  const labels: string[] = [];
  for (const match of text.matchAll(WIKI_LINK_PATTERN)) {
    const label = match[1].trim();
    if (label) labels.push(label);
  }
  return labels;
}

// Teks yang ikut dicari tautannya: isi catatan/kode dan label bentuk.
function itemSearchText(map: Y.Map<unknown>): string {
  const parts: string[] = [];
  for (const key of ["text", "label"]) {
    const value = map.get(key);
    if (value instanceof Y.Text) parts.push(value.toString());
    else if (typeof value === "string") parts.push(value);
  }
  return parts.join("\n");
}

function pushTo(map: Map<string, WikiLink[]>, key: string, link: WikiLink): void {
  const list = map.get(key);
  if (list) list.push(link);
  else map.set(key, [link]);
}

// Judul kartu dipakai sebagai target tautan (case-insensitive); id item juga
// diterima untuk tautan yang ditulis manual.
export function buildWikiGraph(boardDoc: SporeBoardDoc): WikiGraph {
  const items = boardDoc.listItems();
  const titleById = new Map<string, string>();
  const idByTitle = new Map<string, string>();
  for (const item of items) {
    titleById.set(item.id, item.title);
    const title = item.title.trim().toLowerCase();
    if (title && !idByTitle.has(title)) idByTitle.set(title, item.id);
  }

  const links: WikiLink[] = [];
  const outgoingByItem = new Map<string, WikiLink[]>();
  const backlinksByItem = new Map<string, WikiLink[]>();
  const unresolved: Array<{ fromId: string; label: string }> = [];

  for (const item of items) {
    const seen = new Set<string>();
    for (const label of extractWikiLinkLabels(itemSearchText(item.rawMap))) {
      const targetId = idByTitle.get(label.toLowerCase()) ?? (titleById.has(label) ? label : null);
      if (!targetId || targetId === item.id) {
        unresolved.push({ fromId: item.id, label });
        continue;
      }
      const key = `${item.id}->${targetId}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const link: WikiLink = { key, fromId: item.id, toId: targetId, label };
      links.push(link);
      pushTo(outgoingByItem, item.id, link);
      pushTo(backlinksByItem, targetId, link);
    }
  }

  return { links, outgoingByItem, backlinksByItem, titleById, unresolved };
}
