import type { ComponentType } from "react";
import type { NodeProps } from "@xyflow/react";
import * as Y from "yjs";
import type { ItemType } from "@sporeboard/shared";
import { type BoardAuthor, generateClientId } from "./yjs/doc.js";

export interface SporeNodeData extends Record<string, unknown> {
  itemId: string;
  itemType: ItemType;
  itemMap: Y.Map<unknown>;
  revision: number;
}

// Kontrak plugin ItemKind agar penambahan tipe item baru tidak perlu mengubah inti kanvas.
export interface ItemKindDefinition<TData = Record<string, unknown>> {
  type: ItemType;
  label: string;
  defaultSize?: { width: number; height: number };
  Component?: ComponentType<NodeProps>;
  createDefault: (position: { x: number; y: number }, createdBy: string) => TData;
  createYMap?: (
    id: string,
    position: { x: number; y: number },
    author: BoardAuthor,
    extra?: Record<string, unknown>,
  ) => Y.Map<unknown>;
  serializeForAgent: (data: TData) => string;
  serializeYMapForAgent?: (itemMap: Y.Map<unknown>) => string;
}

// Helper standar pembangun field umum Y.Map item kanvas.
export function buildBaseItemMap(
  id: string,
  type: ItemType,
  position: { x: number; y: number },
  size: { width: number; height: number },
  author: BoardAuthor,
  title: string,
): Y.Map<unknown> {
  const now = Date.now();
  const m = new Y.Map<unknown>();
  m.set("id", id);
  m.set("type", type);
  m.set("x", Math.round(position.x));
  m.set("y", Math.round(position.y));
  m.set("width", size.width);
  m.set("height", size.height);
  m.set("title", title);
  m.set("createdBy", author.userId);
  m.set("createdByName", author.name);
  m.set("isAgent", author.isAgent);
  m.set("createdAt", now);
  m.set("updatedAt", now);
  m.set("deleted", false);
  m.set("deletedAt", 0);
  m.set("votes", new Y.Map<boolean>());
  return m;
}

export class ItemKindRegistry {
  private readonly kinds = new Map<ItemType, ItemKindDefinition>();

  register(def: ItemKindDefinition): void {
    this.kinds.set(def.type, def);
  }

  get(type: ItemType): ItemKindDefinition | undefined {
    return this.kinds.get(type);
  }

  list(): ItemKindDefinition[] {
    return Array.from(this.kinds.values());
  }

  createItemYMap(
    type: ItemType,
    position: { x: number; y: number },
    author: BoardAuthor,
    extra?: Record<string, unknown>,
  ): { id: string; map: Y.Map<unknown> } {
    const def = this.kinds.get(type);
    if (!def) {
      throw new Error(`ItemKind belum terdaftar: ${type}`);
    }
    const id = generateClientId(type);
    if (def.createYMap) {
      return { id, map: def.createYMap(id, position, author, extra) };
    }
    const size = def.defaultSize ?? { width: 260, height: 160 };
    const map = buildBaseItemMap(id, type, position, size, author, def.label);
    return { id, map };
  }

  buildReactFlowNodeTypes(): Record<string, ComponentType<NodeProps>> {
    const out: Record<string, ComponentType<NodeProps>> = {};
    this.kinds.forEach((def, type) => {
      if (def.Component) {
        out[type] = def.Component;
      }
    });
    return out;
  }

  serializeItemForAgent(itemMap: Y.Map<unknown>): string {
    const type = String(itemMap.get("type") ?? "note") as ItemType;
    const def = this.kinds.get(type);
    if (def?.serializeYMapForAgent) {
      return def.serializeYMapForAgent(itemMap);
    }
    const title = String(itemMap.get("title") ?? "");
    return `[${type}] ${title}`;
  }
}
