export const routes = ["repeat", "trial", "development"] as const;
export function validQualification(value: unknown) {
  if (!value || typeof value !== "object") return false;
  const q = value as Record<string, unknown>;
  return (
    routes.some((r) => q.route === r) &&
    ["coordinator", "need", "specification", "timing"].every(
      (k) =>
        typeof q[k] === "string" &&
        q[k].trim().length > 0 &&
        q[k].length <= 300,
    )
  );
}
