import { query } from "./db";

export type JobStatus =
  | "new"          // เพิ่งสร้าง ยังไม่มอบหมาย
  | "assigned"     // มอบหมายพนักงานสนามแล้ว
  | "in_progress"  // กำลังลงพื้นที่
  | "found"        // พบรถแล้ว
  | "repossessed"  // ยึดรถสำเร็จ
  | "closed"       // ปิดงาน
  | "cancelled";   // ยกเลิก

export interface Job {
  id: string;
  jobNo: string;
  contractNo: string;
  borrowerName: string;
  debtAmount: number;
  brand: string;
  model: string;
  overdueInfo: string;     // เช่น "(48-47)-1" จากเอกสารต้นฉบับ
  statusCode: string;      // รหัสสถานะจากเอกสารต้นฉบับ เช่น "75"
  color: string;
  chassisNo: string;
  licensePlate: string;
  institutionId: string | null;
  assignedAgentId: string | null;
  status: JobStatus;
  source: "pdf" | "manual";
  notes: string;
  createdAt: string;
}

export type JobInput = Omit<Job, "id" | "jobNo" | "createdAt">;

let nextId = 0;

export const jobs: Job[] = [];

async function syncFromDb() {
  try {
    const res = await query("SELECT * FROM repossession_jobs ORDER BY created_at ASC");
    jobs.length = 0;
    for (const row of res.rows) {
      jobs.push({
        id: row.id,
        jobNo: row.job_no,
        contractNo: row.contract_no,
        borrowerName: row.borrower_name,
        debtAmount: Number(row.debt_amount),
        brand: row.brand,
        model: row.model,
        overdueInfo: row.overdue_info,
        statusCode: row.status_code,
        color: row.color,
        chassisNo: row.chassis_no,
        licensePlate: row.license_plate,
        institutionId: row.institution_id,
        assignedAgentId: row.assigned_agent_id,
        status: row.status as JobStatus,
        source: row.source as "pdf" | "manual",
        notes: row.notes || "",
        createdAt: row.created_at,
      });
    }
    const maxId = jobs.reduce((max, j) => {
      const match = j.id.match(/JOBID-(\d+)/);
      if (match) {
        const val = parseInt(match[1], 10);
        return val > max ? val : max;
      }
      return max;
    }, 0);
    nextId = maxId;
  } catch (err) {
    console.error("Error syncing repossession jobs from DB:", err);
  }
}

syncFromDb();

function makeJob(data: Partial<JobInput>): Job {
  const seq = ++nextId;
  return {
    id: `JOBID-${String(seq).padStart(4, "0")}`,
    jobNo: `JOB-${new Date().getFullYear()}-${String(seq).padStart(4, "0")}`,
    contractNo: data.contractNo ?? "",
    borrowerName: data.borrowerName ?? "",
    debtAmount: Number(data.debtAmount) || 0,
    brand: data.brand ?? "",
    model: data.model ?? "",
    overdueInfo: data.overdueInfo ?? "",
    statusCode: data.statusCode ?? "",
    color: data.color ?? "",
    chassisNo: data.chassisNo ?? "",
    licensePlate: data.licensePlate ?? "",
    institutionId: data.institutionId ?? null,
    assignedAgentId: data.assignedAgentId ?? null,
    status: (data.status as JobStatus) ?? (data.assignedAgentId ? "assigned" : "new"),
    source: data.source ?? "manual",
    notes: data.notes ?? "",
    createdAt: new Date().toISOString(),
  };
}

export function getJobById(id: string): Job | undefined {
  return jobs.find((j) => j.id === id);
}

export function createJob(data: Partial<JobInput>): Job {
  const job = makeJob({ ...data, source: data.source ?? "manual" });
  jobs.push(job);
  query(
    `INSERT INTO repossession_jobs (
      id, job_no, contract_no, borrower_name, debt_amount, brand, model,
      overdue_info, status_code, color, chassis_no, license_plate,
      institution_id, assigned_agent_id, status, source, notes, created_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)`,
    [
      job.id, job.jobNo, job.contractNo, job.borrowerName, job.debtAmount, job.brand, job.model,
      job.overdueInfo, job.statusCode, job.color, job.chassisNo, job.licensePlate,
      job.institutionId, job.assignedAgentId, job.status, job.source, job.notes, job.createdAt
    ]
  ).catch((err) => console.error("Error inserting job to DB:", err));
  return job;
}

export function createJobsBulk(rows: Partial<JobInput>[]): Job[] {
  const created = rows.map((r) => makeJob({ ...r, source: r.source ?? "pdf" }));
  jobs.push(...created);
  for (const job of created) {
    query(
      `INSERT INTO repossession_jobs (
        id, job_no, contract_no, borrower_name, debt_amount, brand, model,
        overdue_info, status_code, color, chassis_no, license_plate,
        institution_id, assigned_agent_id, status, source, notes, created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)`,
      [
        job.id, job.jobNo, job.contractNo, job.borrowerName, job.debtAmount, job.brand, job.model,
        job.overdueInfo, job.statusCode, job.color, job.chassisNo, job.licensePlate,
        job.institutionId, job.assignedAgentId, job.status, job.source, job.notes, job.createdAt
      ]
    ).catch((err) => console.error("Error inserting job to DB in bulk:", err));
  }
  return created;
}

export function updateJob(id: string, data: Partial<JobInput>): Job | null {
  const idx = jobs.findIndex((j) => j.id === id);
  if (idx === -1) return null;
  jobs[idx] = { ...jobs[idx], ...data };
  query(
    `UPDATE repossession_jobs SET
      contract_no = $1, borrower_name = $2, debt_amount = $3, brand = $4, model = $5,
      overdue_info = $6, status_code = $7, color = $8, chassis_no = $9, license_plate = $10,
      institution_id = $11, assigned_agent_id = $12, status = $13, source = $14, notes = $15
     WHERE id = $16`,
    [
      jobs[idx].contractNo, jobs[idx].borrowerName, jobs[idx].debtAmount, jobs[idx].brand, jobs[idx].model,
      jobs[idx].overdueInfo, jobs[idx].statusCode, jobs[idx].color, jobs[idx].chassisNo, jobs[idx].licensePlate,
      jobs[idx].institutionId, jobs[idx].assignedAgentId, jobs[idx].status, jobs[idx].source, jobs[idx].notes, id
    ]
  ).catch((err) => console.error("Error updating job in DB:", err));
  return jobs[idx];
}

export function deleteJob(id: string): boolean {
  const idx = jobs.findIndex((j) => j.id === id);
  if (idx === -1) return false;
  jobs.splice(idx, 1);
  query("DELETE FROM repossession_jobs WHERE id = $1", [id])
    .catch((err) => console.error("Error deleting job from DB:", err));
  return true;
}
