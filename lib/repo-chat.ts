import { query } from "./db";

export type ChatSender = "officer" | "agent";

export interface ChatMessage {
  id: string;
  agentId: string;
  sender: ChatSender;
  text: string;
  createdAt: string;
}

let nextId = 0;

export const messages: ChatMessage[] = [];

async function syncFromDb() {
  try {
    const res = await query("SELECT * FROM chat_messages ORDER BY created_at ASC");
    messages.length = 0;
    for (const row of res.rows) {
      messages.push({
        id: row.id,
        agentId: row.agent_id,
        sender: row.sender as ChatSender,
        text: row.text,
        createdAt: row.created_at,
      });
    }
    const maxId = messages.reduce((max, m) => {
      const match = m.id.match(/MSG-(\d+)/);
      if (match) {
        const val = parseInt(match[1], 10);
        return val > max ? val : max;
      }
      return max;
    }, 0);
    nextId = maxId;
  } catch (err) {
    console.error("Error syncing chat messages from DB:", err);
  }
}

syncFromDb();

export function listByAgent(agentId: string): ChatMessage[] {
  return messages
    .filter((m) => m.agentId === agentId)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export function send(agentId: string, sender: ChatSender, text: string): ChatMessage {
  const msg: ChatMessage = {
    id: `MSG-${String(++nextId).padStart(4, "0")}`,
    agentId,
    sender,
    text,
    createdAt: new Date().toISOString(),
  };
  messages.push(msg);
  query(
    "INSERT INTO chat_messages (id, agent_id, sender, text, created_at) VALUES ($1, $2, $3, $4, $5)",
    [msg.id, msg.agentId, msg.sender, msg.text, msg.createdAt]
  ).catch((err) => console.error("Error inserting message to DB:", err));
  return msg;
}

/** จำนวนข้อความล่าสุดต่อพนักงาน (ใช้แสดงตัวอย่างในรายการ) */
export function lastMessageByAgent(agentId: string): ChatMessage | undefined {
  const list = listByAgent(agentId);
  return list[list.length - 1];
}
