import { query } from "./db";

export type AgentStatus = "available" | "busy" | "off";

export interface FieldAgent {
  id: string;
  name: string;
  username: string;
  password: string;     // demo only — never returned by the public GET
  email: string;
  phone: string;
  address: string;
  zone: string;
  newsletter: boolean;
  status: AgentStatus;
  createdAt: string;
}

/** Agent record safe to expose to the client (password removed). */
export type PublicAgent = Omit<FieldAgent, "password">;

export function sanitizeAgent(a: FieldAgent): PublicAgent {
  return {
    id: a.id, name: a.name, username: a.username, email: a.email, phone: a.phone,
    address: a.address, zone: a.zone, newsletter: a.newsletter, status: a.status, createdAt: a.createdAt,
  };
}

let nextId = 100;

export const agents: FieldAgent[] = [];

async function syncFromDb() {
  try {
    const res = await query("SELECT * FROM field_agents ORDER BY created_at ASC");
    agents.length = 0;
    for (const row of res.rows) {
      agents.push({
        id: row.id,
        name: row.name,
        username: row.username,
        password: row.password,
        email: row.email,
        phone: row.phone,
        address: row.address,
        zone: row.zone,
        newsletter: row.newsletter,
        status: row.status as AgentStatus,
        createdAt: row.created_at,
      });
    }
    const maxId = agents.reduce((max, a) => {
      const match = a.id.match(/AGT-(\d+)/);
      if (match) {
        const val = parseInt(match[1], 10);
        return val > max ? val : max;
      }
      return max;
    }, 100);
    nextId = maxId;
  } catch (err) {
    console.error("Error syncing field agents from DB:", err);
  }
}

syncFromDb();

export function getAgentById(id: string): FieldAgent | undefined {
  return agents.find((a) => a.id === id);
}

/** Find an agent by username/email (case-insensitive) or phone (digits only). */
export function findAgentByLogin(login: string): FieldAgent | undefined {
  const u = login.trim().toLowerCase();
  const digits = login.replace(/\D/g, "");
  return agents.find(
    (a) => a.username.toLowerCase() === u || a.email.toLowerCase() === u ||
      (digits.length >= 6 && a.phone.replace(/\D/g, "") === digits),
  );
}

/** True if the email or phone is already registered. */
export function isContactTaken(email: string, phone: string): boolean {
  const e = email.trim().toLowerCase();
  const p = phone.replace(/\D/g, "");
  return agents.some((a) => (!!e && a.email.toLowerCase() === e) || (p.length >= 6 && a.phone.replace(/\D/g, "") === p));
}

export function createAgent(data: Omit<FieldAgent, "id" | "createdAt">): FieldAgent {
  const agent: FieldAgent = {
    ...data,
    id: `AGT-${String(++nextId).padStart(3, "0")}`,
    createdAt: new Date().toISOString(),
  };
  agents.push(agent);
  query(
    `INSERT INTO field_agents (id, name, username, password, email, phone, address, zone, newsletter, status, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
    [agent.id, agent.name, agent.username, agent.password, agent.email, agent.phone, agent.address, agent.zone, agent.newsletter, agent.status, agent.createdAt]
  ).catch((err) => console.error("Error inserting agent to DB:", err));
  return agent;
}

export function updateAgent(id: string, data: Partial<Omit<FieldAgent, "id" | "createdAt">>): FieldAgent | null {
  const idx = agents.findIndex((a) => a.id === id);
  if (idx === -1) return null;
  agents[idx] = { ...agents[idx], ...data };
  query(
    `UPDATE field_agents SET name = $1, username = $2, password = $3, email = $4, phone = $5, address = $6, zone = $7, newsletter = $8, status = $9
     WHERE id = $10`,
    [
      agents[idx].name,
      agents[idx].username,
      agents[idx].password,
      agents[idx].email,
      agents[idx].phone,
      agents[idx].address,
      agents[idx].zone,
      agents[idx].newsletter,
      agents[idx].status,
      id,
    ]
  ).catch((err) => console.error("Error updating agent in DB:", err));
  return agents[idx];
}

export function deleteAgent(id: string): boolean {
  const idx = agents.findIndex((a) => a.id === id);
  if (idx === -1) return false;
  agents.splice(idx, 1);
  query("DELETE FROM field_agents WHERE id = $1", [id])
    .catch((err) => console.error("Error deleting agent from DB:", err));
  return true;
}
