import { query } from "./db";

export type RequestStatus = "pending" | "approved" | "rejected";

export interface InfoRequest {
  id: string;
  agentId: string;
  loanId: string;
  plate: string;
  status: RequestStatus;
  photos: string[];          // data URLs (demo)
  lat: number | null;
  lng: number | null;
  note: string;
  createdAt: string;
  decidedAt: string | null;
}

let nextId = 0;

export const requests: InfoRequest[] = [];

async function syncFromDb() {
  try {
    const res = await query("SELECT * FROM info_requests ORDER BY created_at ASC");
    requests.length = 0;
    for (const row of res.rows) {
      requests.push({
        id: row.id,
        agentId: row.agent_id,
        loanId: row.loan_id,
        plate: row.plate,
        status: row.status as RequestStatus,
        photos: Array.isArray(row.photos) ? row.photos : [],
        lat: row.lat !== null ? Number(row.lat) : null,
        lng: row.lng !== null ? Number(row.lng) : null,
        note: row.note || "",
        createdAt: row.created_at,
        decidedAt: row.decided_at,
      });
    }
    const maxId = requests.reduce((max, r) => {
      const match = r.id.match(/REQ-(\d+)/);
      if (match) {
        const val = parseInt(match[1], 10);
        return val > max ? val : max;
      }
      return max;
    }, 0);
    nextId = maxId;
  } catch (err) {
    console.error("Error syncing info requests from DB:", err);
  }
}

syncFromDb();

export function getRequestById(id: string): InfoRequest | undefined {
  return requests.find((r) => r.id === id);
}

/** Latest request by this agent for this loan (or undefined). */
export function findRequest(agentId: string, loanId: string): InfoRequest | undefined {
  return [...requests].reverse().find((r) => r.agentId === agentId && r.loanId === loanId);
}

export function listRequests(filter: { status?: RequestStatus; agentId?: string } = {}): InfoRequest[] {
  return requests.filter(
    (r) => (!filter.status || r.status === filter.status) && (!filter.agentId || r.agentId === filter.agentId),
  );
}

export function createRequest(data: { agentId: string; loanId: string; plate: string; lat?: number | null; lng?: number | null }): InfoRequest {
  const req: InfoRequest = {
    id: `REQ-${String(++nextId).padStart(4, "0")}`,
    agentId: data.agentId,
    loanId: data.loanId,
    plate: data.plate,
    status: "pending",
    photos: [],
    lat: data.lat ?? null,
    lng: data.lng ?? null,
    note: "",
    createdAt: new Date().toISOString(),
    decidedAt: null,
  };
  requests.push(req);
  query(
    `INSERT INTO info_requests (id, agent_id, loan_id, plate, status, photos, lat, lng, note, created_at, decided_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
    [req.id, req.agentId, req.loanId, req.plate, req.status, req.photos, req.lat, req.lng, req.note, req.createdAt, req.decidedAt]
  ).catch((err) => console.error("Error inserting request to DB:", err));
  return req;
}

export function decideRequest(id: string, status: "approved" | "rejected"): InfoRequest | null {
  const req = getRequestById(id);
  if (!req) return null;
  req.status = status;
  req.decidedAt = new Date().toISOString();
  query(
    "UPDATE info_requests SET status = $1, decided_at = $2 WHERE id = $3",
    [req.status, req.decidedAt, id]
  ).catch((err) => console.error("Error deciding request in DB:", err));
  return req;
}

export function addPhoto(id: string, dataUrl: string): InfoRequest | null {
  const req = getRequestById(id);
  if (!req) return null;
  req.photos.push(dataUrl);
  query(
    "UPDATE info_requests SET photos = $1 WHERE id = $2",
    [req.photos, id]
  ).catch((err) => console.error("Error adding photo to request in DB:", err));
  return req;
}
