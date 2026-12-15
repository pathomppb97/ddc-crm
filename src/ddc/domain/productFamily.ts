/** Resolve a catalog classification through its current parent hierarchy. */
export function buildFamilyLookup(
  nodes: ReadonlyArray<Record<string, unknown>>,
) {
  const byId = new Map(nodes.map((node) => [String(node.id), node]));
  return (nodeId: unknown): string | number | null => {
    const visited = new Set<string>();
    let id = nodeId;
    while (id != null && !visited.has(String(id))) {
      visited.add(String(id));
      const node = byId.get(String(id));
      if (!node) return null;
      if (node.level === "family") {
        return typeof node.id === "string" || typeof node.id === "number"
          ? node.id
          : null;
      }
      id = node.parent_id;
    }
    return null;
  };
}
