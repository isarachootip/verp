import { query } from "./db";

export interface Brand {
  id: string;
  name: string;
  active: boolean;
  createdAt: string;
}

let nextId = 100;

export const brands: Brand[] = [];

async function syncFromDb() {
  try {
    const res = await query("SELECT * FROM brands ORDER BY created_at ASC");
    brands.length = 0;
    for (const row of res.rows) {
      brands.push({
        id: row.id,
        name: row.name,
        active: row.active,
        createdAt: row.created_at,
      });
    }
    const maxId = brands.reduce((max, b) => {
      const match = b.id.match(/BRD-(\d+)/);
      if (match) {
        const val = parseInt(match[1], 10);
        return val > max ? val : max;
      }
      return max;
    }, 100);
    nextId = maxId;
  } catch (err) {
    console.error("Error syncing brands from DB:", err);
  }
}

syncFromDb();

export function getBrandById(id: string): Brand | undefined {
  return brands.find((b) => b.id === id);
}

export function createBrand(data: Omit<Brand, "id" | "createdAt">): Brand {
  const brand: Brand = {
    ...data,
    id: `BRD-${String(++nextId).padStart(3, "0")}`,
    createdAt: new Date().toISOString(),
  };
  brands.push(brand);
  query(
    "INSERT INTO brands (id, name, active, created_at) VALUES ($1, $2, $3, $4)",
    [brand.id, brand.name, brand.active, brand.createdAt]
  ).catch((err) => console.error("Error inserting brand to DB:", err));
  return brand;
}

export function updateBrand(id: string, data: Partial<Omit<Brand, "id" | "createdAt">>): Brand | null {
  const idx = brands.findIndex((b) => b.id === id);
  if (idx === -1) return null;
  brands[idx] = { ...brands[idx], ...data };
  query(
    "UPDATE brands SET name = $1, active = $2 WHERE id = $3",
    [brands[idx].name, brands[idx].active, id]
  ).catch((err) => console.error("Error updating brand in DB:", err));
  return brands[idx];
}

export function deleteBrand(id: string): boolean {
  const idx = brands.findIndex((b) => b.id === id);
  if (idx === -1) return false;
  brands.splice(idx, 1);
  query("DELETE FROM brands WHERE id = $1", [id])
    .catch((err) => console.error("Error deleting brand from DB:", err));
  return true;
}
