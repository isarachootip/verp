import { query } from "./db";

export interface Institution {
  id: string;
  name: string;
  code: string;
  contactName: string;
  phone: string;
  active: boolean;
  createdAt: string;
}

let nextId = 100;

export const institutions: Institution[] = [];

async function syncFromDb() {
  try {
    const res = await query("SELECT * FROM institutions ORDER BY created_at ASC");
    institutions.length = 0;
    for (const row of res.rows) {
      institutions.push({
        id: row.id,
        name: row.name,
        code: row.code,
        contactName: row.contact_name,
        phone: row.phone,
        active: row.active,
        createdAt: row.created_at,
      });
    }
    const maxId = institutions.reduce((max, inst) => {
      const match = inst.id.match(/INS-(\d+)/);
      if (match) {
        const val = parseInt(match[1], 10);
        return val > max ? val : max;
      }
      return max;
    }, 100);
    nextId = maxId;
  } catch (err) {
    console.error("Error syncing institutions from DB:", err);
  }
}

syncFromDb();

export function getInstitutionById(id: string): Institution | undefined {
  return institutions.find((x) => x.id === id);
}

export function createInstitution(data: Omit<Institution, "id" | "createdAt">): Institution {
  const inst: Institution = {
    ...data,
    id: `INS-${String(++nextId).padStart(3, "0")}`,
    createdAt: new Date().toISOString(),
  };
  institutions.push(inst);
  query(
    `INSERT INTO institutions (id, name, code, contact_name, phone, active, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [inst.id, inst.name, inst.code, inst.contactName, inst.phone, inst.active, inst.createdAt]
  ).catch((err) => console.error("Error inserting institution to DB:", err));
  return inst;
}

export function updateInstitution(id: string, data: Partial<Omit<Institution, "id" | "createdAt">>): Institution | null {
  const idx = institutions.findIndex((x) => x.id === id);
  if (idx === -1) return null;
  institutions[idx] = { ...institutions[idx], ...data };
  query(
    `UPDATE institutions SET name = $1, code = $2, contact_name = $3, phone = $4, active = $5
     WHERE id = $6`,
    [
      institutions[idx].name,
      institutions[idx].code,
      institutions[idx].contactName,
      institutions[idx].phone,
      institutions[idx].active,
      id,
    ]
  ).catch((err) => console.error("Error updating institution in DB:", err));
  return institutions[idx];
}

export function deleteInstitution(id: string): boolean {
  const idx = institutions.findIndex((x) => x.id === id);
  if (idx === -1) return false;
  institutions.splice(idx, 1);
  query("DELETE FROM institutions WHERE id = $1", [id])
    .catch((err) => console.error("Error deleting institution from DB:", err));
  return true;
}
