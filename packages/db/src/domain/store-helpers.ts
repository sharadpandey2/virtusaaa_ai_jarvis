import type { PoolClient } from "pg";

export function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

/** True when both slices serialize to the same JSON. Used to skip unchanged tables. */
export function sameSlice(a: unknown, b: unknown): boolean {
  if (a === undefined || b === undefined) return false;
  return JSON.stringify(a) === JSON.stringify(b);
}

export async function bulkInsert(
  client: PoolClient,
  table: string,
  columns: string[],
  rows: unknown[][],
): Promise<void> {
  const chunkSize = 100;
  for (let start = 0; start < rows.length; start += chunkSize) {
    const chunk = rows.slice(start, start + chunkSize);
    const placeholders = chunk
      .map(
        (_, rowIndex) =>
          `(${columns
            .map((__, columnIndex) => `$${rowIndex * columns.length + columnIndex + 1}`)
            .join(",")})`,
      )
      .join(",");
    await client.query(
      `INSERT INTO ${table} (${columns.join(",")}) VALUES ${placeholders}`,
      chunk.flat(),
    );
  }
}

export function priorityToInt(priority: string): number {
  if (priority === "P1") return 1;
  if (priority === "P2") return 2;
  return 3;
}

export function intToPriority(value: unknown): string {
  if (Number(value) === 1) return "P1";
  if (Number(value) === 2) return "P2";
  return "P3";
}
