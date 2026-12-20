import type { Node } from "@xyflow/react";
import type { SporeNodeData } from "../registry.js";
import type { BoardItemSnapshot } from "../yjs/doc.js";

// Menyelaraskan array Node React Flow dari snapshot Yjs sambil mempertahankan
// properti internal React Flow v12 (`measured`, `dragging`, `selected`) serta identitas
// referensi objek untuk node yang tidak berubah.
// Tanpa `measured` / `width` / `height`, React Flow v12 menyetel `visibility: hidden`
// dan menghapus `handleBounds` di setiap frame geser sehingga item berkedip.
export function reconcileNodesFromYjs(
  prevNodes: Node<SporeNodeData>[],
  snapshots: BoardItemSnapshot[],
  revision: number,
  draggingIds: ReadonlySet<string>,
): Node<SporeNodeData>[] {
  const prevById = new Map<string, Node<SporeNodeData>>();
  for (const n of prevNodes) {
    prevById.set(n.id, n);
  }

  let changed = prevNodes.length !== snapshots.length;
  const nextNodes: Node<SporeNodeData>[] = new Array(snapshots.length);

  for (let i = 0; i < snapshots.length; i++) {
    const item = snapshots[i];
    const prev = prevById.get(item.id);

    if (prev) {
      const isDragging = draggingIds.has(item.id) || Boolean(prev.dragging);
      const nextX = isDragging ? prev.position.x : item.x;
      const nextY = isDragging ? prev.position.y : item.y;
      const samePos = prev.position.x === nextX && prev.position.y === nextY;
      const layer = Number(item.rawMap.get("layer") ?? 0) || 0;
      const sameLayer = (prev.zIndex ?? 0) === layer;
      const parentId = String(item.rawMap.get("parentId") ?? "") || undefined;
      const sameParent = (prev.parentId ?? undefined) === parentId;
      const sameSize =
        prev.width === item.width &&
        prev.height === item.height &&
        prev.style?.width === item.width &&
        prev.style?.height === item.height;
      const sameType = prev.type === item.type;
      const sameData =
        prev.data.itemMap === item.rawMap &&
        prev.data.revision === revision &&
        prev.data.itemType === item.type;
      const hasMeasured =
        prev.measured?.width !== undefined && prev.measured?.height !== undefined;

      if (samePos && sameSize && sameType && sameData && sameLayer && sameParent && hasMeasured) {
        nextNodes[i] = prev;
        if (prevNodes[i] !== prev) {
          changed = true;
        }
        continue;
      }

      changed = true;
      const preservedMeasured = sameSize && hasMeasured
        ? prev.measured
        : {
            width: prev.measured?.width && sameSize ? prev.measured.width : item.width,
            height: prev.measured?.height && sameSize ? prev.measured.height : item.height,
          };

      nextNodes[i] = {
        ...prev,
        type: item.type,
        position: samePos ? prev.position : { x: nextX, y: nextY },
        width: item.width,
        height: item.height,
        initialWidth: item.width,
        initialHeight: item.height,
        measured: preservedMeasured,
        zIndex: layer,
        parentId,
        // Frame hanya bisa digeser lewat judulnya agar isi di dalamnya tetap bisa diklik.
        dragHandle: item.type === "frame" ? ".sb-frame-header" : undefined,
        style: sameSize ? prev.style : { ...prev.style, width: item.width, height: item.height },
        data: sameData
          ? prev.data
          : {
              itemId: item.id,
              itemType: item.type,
              itemMap: item.rawMap,
              revision,
            },
      };
    } else {
      changed = true;
      const layer = Number(item.rawMap.get("layer") ?? 0) || 0;
      const parentId = String(item.rawMap.get("parentId") ?? "") || undefined;
      nextNodes[i] = {
        id: item.id,
        type: item.type,
        position: { x: item.x, y: item.y },
        width: item.width,
        height: item.height,
        initialWidth: item.width,
        initialHeight: item.height,
        measured: { width: item.width, height: item.height },
        zIndex: layer,
        parentId,
        dragHandle: item.type === "frame" ? ".sb-frame-header" : undefined,
        style: { width: item.width, height: item.height },
        selected: false,
        data: {
          itemId: item.id,
          itemType: item.type,
          itemMap: item.rawMap,
          revision,
        },
      };
    }
  }

  if (!changed) return prevNodes;

  // Parent (frame) harus berada sebelum child-nya di array React Flow.
  const byId = new Map(nextNodes.map((node) => [node.id, node]));
  const depthOf = (node: Node<SporeNodeData>): number => {
    let depth = 0;
    let parentId = node.parentId;
    while (parentId) {
      depth += 1;
      parentId = byId.get(parentId)?.parentId;
    }
    return depth;
  };
  return [...nextNodes].sort((a, b) => depthOf(a) - depthOf(b));
}
