import { query } from "./db";

export type LoanStatus =
  | "active"
  | "overdue"
  | "repossession"
  | "repossessed"
  | "settled";

export interface Loan {
  id: string;
  contractNo: string;
  borrowerName: string;
  borrowerIdNo: string;
  phone: string;
  company: string;
  vehicleInfo: string;
  licensePlate: string;
  chassisNo: string;
  loanAmount: number;
  monthlyPayment: number;
  startDate: string;
  endDate: string;
  overdueMonths: number;
  overdueAmount: number;
  status: LoanStatus;
  lastPaymentDate: string | null;
  notes: string;
  createdAt: string;
}

let nextId = 100;

export const loans: Loan[] = [];

async function syncFromDb() {
  try {
    const res = await query("SELECT * FROM loans ORDER BY created_at ASC");
    loans.length = 0;
    for (const row of res.rows) {
      loans.push({
        id: row.id,
        contractNo: row.contract_no,
        borrowerName: row.borrower_name,
        borrowerIdNo: row.borrower_id_no,
        phone: row.phone,
        company: row.company,
        vehicleInfo: row.vehicle_info,
        licensePlate: row.license_plate,
        chassisNo: row.chassis_no,
        loanAmount: Number(row.loan_amount),
        monthlyPayment: Number(row.monthly_payment),
        startDate: row.start_date instanceof Date ? row.start_date.toISOString().split("T")[0] : row.start_date,
        endDate: row.end_date instanceof Date ? row.end_date.toISOString().split("T")[0] : row.end_date,
        overdueMonths: row.overdue_months,
        overdueAmount: Number(row.overdue_amount),
        status: row.status as LoanStatus,
        lastPaymentDate: row.last_payment_date instanceof Date ? row.last_payment_date.toISOString().split("T")[0] : row.last_payment_date,
        notes: row.notes,
        createdAt: row.created_at,
      });
    }
    const maxId = loans.reduce((max, l) => {
      const match = l.id.match(/LOAN-\d+-(\d+)/);
      if (match) {
        const val = parseInt(match[1], 10);
        return val > max ? val : max;
      }
      return max;
    }, 100);
    nextId = maxId;
  } catch (err) {
    console.error("Error syncing loans from DB:", err);
  }
}

syncFromDb();

export function getLoanById(id: string): Loan | undefined {
  return loans.find((l) => l.id === id);
}

export function searchLoans(q: string): Loan[] {
  const queryText = q.toLowerCase().trim();
  if (!queryText) return [];
  return loans.filter(
    (l) =>
      l.contractNo.toLowerCase().includes(queryText) ||
      l.borrowerIdNo.replace(/-/g, "").includes(queryText.replace(/-/g, "")) ||
      l.licensePlate.toLowerCase().includes(queryText) ||
      l.borrowerName.toLowerCase().includes(queryText)
  );
}

/** ค้นหาจากทะเบียนรถ (partial match) — ใช้ในพอร์ทัลพนักงานสนาม */
export function searchByPlate(plate: string): Loan[] {
  const p = plate.toLowerCase().replace(/\s+/g, "");
  if (!p) return [];
  return loans.filter((l) => l.licensePlate.toLowerCase().replace(/\s+/g, "").includes(p));
}

export function createLoan(data: Omit<Loan, "id" | "createdAt">): Loan {
  const loan: Loan = {
    ...data,
    id: `LOAN-${new Date().getFullYear()}-${String(++nextId).padStart(3, "0")}`,
    createdAt: new Date().toISOString(),
  };
  loans.push(loan);
  query(
    `INSERT INTO loans (
      id, contract_no, borrower_name, borrower_id_no, phone, company,
      vehicle_info, license_plate, chassis_no, loan_amount, monthly_payment,
      start_date, end_date, overdue_months, overdue_amount, status,
      last_payment_date, notes, created_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19)`,
    [
      loan.id, loan.contractNo, loan.borrowerName, loan.borrowerIdNo, loan.phone, loan.company,
      loan.vehicleInfo, loan.licensePlate, loan.chassisNo, loan.loanAmount, loan.monthlyPayment,
      loan.startDate, loan.endDate, loan.overdueMonths, loan.overdueAmount, loan.status,
      loan.lastPaymentDate, loan.notes, loan.createdAt
    ]
  ).catch((err) => console.error("Error inserting loan to DB:", err));
  return loan;
}

export function updateLoan(id: string, data: Partial<Omit<Loan, "id" | "createdAt">>): Loan | null {
  const idx = loans.findIndex((l) => l.id === id);
  if (idx === -1) return null;
  loans[idx] = { ...loans[idx], ...data };
  query(
    `UPDATE loans SET
      contract_no = $1, borrower_name = $2, borrower_id_no = $3, phone = $4, company = $5,
      vehicle_info = $6, license_plate = $7, chassis_no = $8, loan_amount = $9, monthly_payment = $10,
      start_date = $11, end_date = $12, overdue_months = $13, overdue_amount = $14, status = $15,
      last_payment_date = $16, notes = $17
     WHERE id = $18`,
    [
      loans[idx].contractNo, loans[idx].borrowerName, loans[idx].borrowerIdNo, loans[idx].phone, loans[idx].company,
      loans[idx].vehicleInfo, loans[idx].licensePlate, loans[idx].chassisNo, loans[idx].loanAmount, loans[idx].monthlyPayment,
      loans[idx].startDate, loans[idx].endDate, loans[idx].overdueMonths, loans[idx].overdueAmount, loans[idx].status,
      loans[idx].lastPaymentDate, loans[idx].notes, id
    ]
  ).catch((err) => console.error("Error updating loan in DB:", err));
  return loans[idx];
}

export function deleteLoan(id: string): boolean {
  const idx = loans.findIndex((l) => l.id === id);
  if (idx === -1) return false;
  loans.splice(idx, 1);
  query("DELETE FROM loans WHERE id = $1", [id])
    .catch((err) => console.error("Error deleting loan from DB:", err));
  return true;
}
