import { Pool } from "pg";
import fs from "fs";
import path from "path";

const connectionString = process.env.DATABASE_URL;

export const pool = new Pool({
  connectionString,
});

let isInitialized = false;
let initPromise: Promise<void> | null = null;

export async function ensureDbInitialized() {
  if (isInitialized) return;
  if (!initPromise) {
    initPromise = (async () => {
      try {
        const schemaPath = path.join(process.cwd(), "lib", "schema.sql");
        const schemaSql = fs.readFileSync(schemaPath, "utf8");

        // Execute schema SQL to create tables and indexes
        await pool.query(schemaSql);

        // Seed tables if empty
        await seedIfEmpty();

        isInitialized = true;
      } catch (err) {
        console.error("Database initialization failed:", err);
        initPromise = null;
        throw err;
      }
    })();
  }
  return initPromise;
}

export async function query(text: string, params?: any[]) {
  await ensureDbInitialized();
  return pool.query(text, params);
}

async function seedIfEmpty() {
  // Check & seed brands
  const brandsRes = await pool.query("SELECT COUNT(*) FROM brands");
  if (parseInt(brandsRes.rows[0].count, 10) === 0) {
    const brandNames = [
      "TOYOTA", "ISUZU", "NISSAN", "MITSUBISHI", "HONDA",
      "CHEVROLET", "MAZDA", "FORD", "HYUNDAI", "MG"
    ];
    for (let i = 0; i < brandNames.length; i++) {
      const id = `BRD-${String(i + 1).padStart(3, "0")}`;
      await pool.query(
        "INSERT INTO brands (id, name, active, created_at) VALUES ($1, $2, $3, $4)",
        [id, brandNames[i], true, "2024-01-01T00:00:00Z"]
      );
    }
  }

  // Check & seed institutions
  const instsRes = await pool.query("SELECT COUNT(*) FROM institutions");
  if (parseInt(instsRes.rows[0].count, 10) === 0) {
    const insts = [
      { name: "ธนชาต DRIVE", code: "TBANK", contactName: "ฝ่ายเร่งรัดหนี้สิน", phone: "02-217-8000" },
      { name: "กรุงศรี ออโต้", code: "KSA", contactName: "ฝ่ายติดตามทรัพย์", phone: "02-740-7400" },
      { name: "ทิสโก้ ออโต้", code: "TISCO", contactName: "ฝ่ายบริหารหนี้", phone: "02-633-6000" },
      { name: "เอสซีบี ลีสซิ่ง", code: "SCBL", contactName: "ฝ่ายยึดทรัพย์", phone: "02-544-1000" },
      { name: "เมืองไทย แคปปิตอล", code: "MTC", contactName: "ฝ่ายติดตาม", phone: "02-483-8888" },
    ];
    for (let i = 0; i < insts.length; i++) {
      const id = `INS-${String(i + 1).padStart(3, "0")}`;
      const inst = insts[i];
      await pool.query(
        "INSERT INTO institutions (id, name, code, contact_name, phone, active, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7)",
        [id, inst.name, inst.code, inst.contactName, inst.phone, true, "2024-01-01T00:00:00Z"]
      );
    }
  }

  // Check & seed field_agents
  const agentsRes = await pool.query("SELECT COUNT(*) FROM field_agents");
  if (parseInt(agentsRes.rows[0].count, 10) === 0) {
    const agents = [
      { name: "อนุชา ทองดี",    username: "anucha",    password: "1234", email: "anucha@autofinance.co.th",    phone: "081-111-2222", address: "เขตบางนา กรุงเทพฯ",   zone: "กรุงเทพฯ และปริมณฑล", status: "available" },
      { name: "สมเกียรติ ภักดี", username: "somkiat",   password: "1234", email: "somkiat@autofinance.co.th",   phone: "082-333-4444", address: "อ.เมือง เชียงใหม่",   zone: "ภาคเหนือ",            status: "busy" },
      { name: "ธีรพงษ์ แก้วมณี",  username: "teerapong", password: "1234", email: "teerapong@autofinance.co.th", phone: "083-555-6666", address: "อ.เมือง ขอนแก่น",    zone: "ภาคอีสาน",           status: "available" },
      { name: "วีระศักดิ์ พูนผล", username: "weerasak",  password: "1234", email: "weerasak@autofinance.co.th",  phone: "084-777-8888", address: "อ.หาดใหญ่ สงขลา",    zone: "ภาคใต้",             status: "off" },
      { name: "ณัฐวุฒิ ศรีสุข",   username: "nattawut",  password: "1234", email: "nattawut@autofinance.co.th",  phone: "085-999-0000", address: "อ.เมือง นครปฐม",     zone: "ภาคกลาง",           status: "available" },
    ];
    for (let i = 0; i < agents.length; i++) {
      const id = `AGT-${String(i + 1).padStart(3, "0")}`;
      const agent = agents[i];
      await pool.query(
        "INSERT INTO field_agents (id, name, username, password, email, phone, address, zone, newsletter, status, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)",
        [id, agent.name, agent.username, agent.password, agent.email, agent.phone, agent.address, agent.zone, false, agent.status, "2024-01-01T00:00:00Z"]
      );
    }
  }

  // Check & seed loans
  const loansRes = await pool.query("SELECT COUNT(*) FROM loans");
  if (parseInt(loansRes.rows[0].count, 10) === 0) {
    const loans = [
      {
        id: "LOAN-2024-001",
        contractNo: "CNT-2024-001",
        borrowerName: "สมชาย ใจดี",
        borrowerIdNo: "1-1001-23456-78-9",
        phone: "081-234-5678",
        company: "ไทยพาณิชย์ ลีสซิ่ง",
        vehicleInfo: "Toyota Fortuner 2.4G 4WD 2022 (สีขาว)",
        licensePlate: "กข-1234 กรุงเทพมหานคร",
        chassisNo: "MR0FR22G701234567",
        loanAmount: 1200000,
        monthlyPayment: 22500,
        startDate: "2022-03-01",
        endDate: "2027-03-01",
        overdueMonths: 5,
        overdueAmount: 112500,
        status: "repossession",
        lastPaymentDate: "2024-01-15",
        notes: "ติดต่อไม่ได้ 3 ครั้ง — ส่งจดหมายแจ้งเตือนแล้ว",
        createdAt: "2022-03-01T08:00:00Z",
      },
      {
        id: "LOAN-2024-002",
        contractNo: "CNT-2024-002",
        borrowerName: "วิไล สุขใจ",
        borrowerIdNo: "3-4002-56789-01-2",
        phone: "089-987-6543",
        company: "กรุงศรี ออโต้",
        vehicleInfo: "Honda CR-V 1.5 Turbo EL 4WD 2021 (สีดำ)",
        licensePlate: "คง-5678 เชียงใหม่",
        chassisNo: "MRHRW2860MP012345",
        loanAmount: 980000,
        monthlyPayment: 18200,
        startDate: "2021-07-01",
        endDate: "2026-07-01",
        overdueMonths: 3,
        overdueAmount: 54600,
        status: "overdue",
        lastPaymentDate: "2024-03-10",
        notes: "แจ้งเตือนทางโทรศัพท์ 2 ครั้ง",
        createdAt: "2021-07-01T08:00:00Z",
      },
      {
        id: "LOAN-2024-003",
        contractNo: "CNT-2024-003",
        borrowerName: "ประสิทธิ์ มีสุข",
        borrowerIdNo: "5-5003-34567-23-4",
        phone: "062-111-2222",
        company: "ทิสโก้ ออโต้",
        vehicleInfo: "Isuzu D-Max 1.9 Ddi L 2020 (สีเทา)",
        licensePlate: "งจ-9012 ขอนแก่น",
        chassisNo: "MPATFS85JKT067890",
        loanAmount: 750000,
        monthlyPayment: 13800,
        startDate: "2020-11-01",
        endDate: "2025-11-01",
        overdueMonths: 0,
        overdueAmount: 0,
        status: "active",
        lastPaymentDate: "2024-05-28",
        notes: "",
        createdAt: "2020-11-01T08:00:00Z",
      },
      {
        id: "LOAN-2024-004",
        contractNo: "CNT-2024-004",
        borrowerName: "นิรันดร์ แสงทอง",
        borrowerIdNo: "1-2004-45678-34-5",
        phone: "095-333-4444",
        company: "ธนชาต DRIVE",
        vehicleInfo: "Mitsubishi Pajero Sport GT Premium 4WD 2023 (สีเงิน)",
        licensePlate: "ฉช-3456 นครราชสีมา",
        chassisNo: "JMYLYV98WNJ045678",
        loanAmount: 1550000,
        monthlyPayment: 28700,
        startDate: "2023-01-01",
        endDate: "2028-01-01",
        overdueMonths: 7,
        overdueAmount: 200900,
        status: "repossessed",
        lastPaymentDate: "2023-11-05",
        notes: "ยึดรถแล้ว — รถอยู่ที่ลานจอด ซ.ลาดพร้าว 87",
        createdAt: "2023-01-01T08:00:00Z",
      },
      {
        id: "LOAN-2024-005",
        contractNo: "CNT-2024-005",
        borrowerName: "อารีย์ เพชรสวย",
        borrowerIdNo: "2-6005-56789-45-6",
        phone: "098-555-6666",
        company: "เมืองไทย ลีสซิ่ง",
        vehicleInfo: "Mazda CX-5 2.0 C 2021 (สีแดง)",
        licensePlate: "ซฌ-7890 ภูเก็ต",
        chassisNo: "JM0KFA2W600123456",
        loanAmount: 890000,
        monthlyPayment: 16500,
        startDate: "2021-05-01",
        endDate: "2026-05-01",
        overdueMonths: 0,
        overdueAmount: 0,
        status: "settled",
        lastPaymentDate: "2024-05-01",
        notes: "ปิดบัญชีครบถ้วน",
        createdAt: "2021-05-01T08:00:00Z",
      },
      {
        id: "LOAN-2024-006",
        contractNo: "CNT-2024-006",
        borrowerName: "บุญมา รักดี",
        borrowerIdNo: "3-8006-67890-56-7",
        phone: "086-777-8888",
        company: "FORD PRIME MOTOR CO., LTD.",
        vehicleInfo: "Ford Ranger 2.0 Turbo Wildtrak 4WD 2022 (สีน้ำเงิน)",
        licensePlate: "ญฐ-1234 สุราษฎร์ธานี",
        chassisNo: "MNCLSFE50NW056789",
        loanAmount: 1050000,
        monthlyPayment: 19400,
        startDate: "2022-09-01",
        endDate: "2027-09-01",
        overdueMonths: 2,
        overdueAmount: 38800,
        status: "overdue",
        lastPaymentDate: "2024-03-28",
        notes: "รอการชำระงวดค้าง",
        createdAt: "2022-09-01T08:00:00Z",
      },
    ];
    for (const loan of loans) {
      await pool.query(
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
      );
    }
  }

  // Check & seed repossession_jobs
  const jobsRes = await pool.query("SELECT COUNT(*) FROM repossession_jobs");
  if (parseInt(jobsRes.rows[0].count, 10) === 0) {
    const jobs = [
      {
        id: "JOBID-0001", jobNo: "JOB-2026-0001", contractNo: "25201601534", borrowerName: "น.ส.จันทร์เพ็ญ มากดี",
        debtAmount: 23847, brand: "ISUZU", model: "D-Max", overdueInfo: "(48-47)-1", statusCode: "75", color: "ขาว",
        chassisNo: "MP1FR86JE007738", licensePlate: "1ผค6199", institutionId: "INS-001",
        assignedAgentId: "AGT-001", status: "in_progress", source: "pdf", notes: "",
        createdAt: "2026-06-23T01:00:00Z"
      },
      {
        id: "JOBID-0002", jobNo: "JOB-2026-0002", contractNo: "25201601535", borrowerName: "นายธีรวัฒน์ อังคนาวิน",
        debtAmount: 91869, brand: "ISUZU", model: "Hilux Vigo Champ", overdueInfo: "(2-7)-5", statusCode: "75", color: "ดำ",
        chassisNo: "MR0GR58G60K081093", licensePlate: "ผก1199", institutionId: "INS-002",
        assignedAgentId: null, status: "new", source: "pdf", notes: "",
        createdAt: "2026-06-23T01:00:00Z"
      },
      {
        id: "JOBID-0003", jobNo: "JOB-2026-0003", contractNo: "25201601542", borrowerName: "นายปวริศ สังข์ทอง",
        debtAmount: 374645, brand: "TOYOTA", model: "Hilux Vigo", overdueInfo: "(76-39)-37", statusCode: "75", color: "เทา",
        chassisNo: "MR0FR22G70K560903", licensePlate: "5199", institutionId: "INS-003",
        assignedAgentId: "AGT-003", status: "repossessed", source: "pdf", notes: "รถอยู่ลานจอด",
        createdAt: "2026-06-23T01:00:00Z"
      }
    ];
    for (const job of jobs) {
      await pool.query(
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
      );
    }
  }

  // Check & seed info_requests
  const reqsRes = await pool.query("SELECT COUNT(*) FROM info_requests");
  if (parseInt(reqsRes.rows[0].count, 10) === 0) {
    const reqs = [
      {
        id: "REQ-0001",
        agentId: "AGT-002",
        loanId: "LOAN-2024-003",
        plate: "งจ-9012",
        status: "pending",
        photos: [],
        lat: 18.7883,
        lng: 98.9853,
        note: "",
        createdAt: "2026-06-23T01:00:00Z",
        decidedAt: null
      }
    ];
    for (const req of reqs) {
      await pool.query(
        `INSERT INTO info_requests (
          id, agent_id, loan_id, plate, status, photos, lat, lng, note, created_at, decided_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
        [
          req.id, req.agentId, req.loanId, req.plate, req.status, req.photos, req.lat, req.lng, req.note, req.createdAt, req.decidedAt
        ]
      );
    }
  }

  // Check & seed chat_messages
  const chatRes = await pool.query("SELECT COUNT(*) FROM chat_messages");
  if (parseInt(chatRes.rows[0].count, 10) === 0) {
    const chatSeed = [
      { id: "MSG-0001", agentId: "AGT-001", sender: "officer", text: "พี่อนุชา ฝากตามเคส 25201601534 ISUZU D-Max ขาว ทะเบียน 1ผค6199 ด้วยครับ", createdAt: "2026-06-23T01:10:00Z" },
      { id: "MSG-0002", agentId: "AGT-001", sender: "agent", text: "รับทราบครับ กำลังลงพื้นที่ย่านบางนา เดี๋ยวอัปเดตให้", createdAt: "2026-06-23T01:25:00Z" },
      { id: "MSG-0003", agentId: "AGT-001", sender: "agent", text: "เจอรถแล้วครับ จอดอยู่หน้าบ้าน กำลังประสานเจ้าของ", createdAt: "2026-06-23T02:40:00Z" },
      { id: "MSG-0004", agentId: "AGT-002", sender: "officer", text: "พี่สมเกียรติ เคสเชียงใหม่อัปเดตยังครับ", createdAt: "2026-06-23T03:00:00Z" }
    ];
    for (const msg of chatSeed) {
      await pool.query(
        "INSERT INTO chat_messages (id, agent_id, sender, text, created_at) VALUES ($1, $2, $3, $4, $5)",
        [msg.id, msg.agentId, msg.sender, msg.text, msg.createdAt]
      );
    }
  }
}
