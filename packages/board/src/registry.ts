import type { ItemType } from "@sporeboard/shared";

// Kontrak plugin ItemKind agar setiap tipe item baru tidak perlu mengubah inti kanvas.
export interface ItemKindDefinition<TData = Record<string, unknown>> {
  type: ItemType;
  label: string;
  createDefault: (position: { x: number; y: number }, createdBy: string) => TData;
  serializeForAgent: (data: TData) => string;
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
}
