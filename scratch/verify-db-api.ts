import { ensureDbInitialized, pool } from "../lib/db";
import { getLoanById, searchLoans, createLoan, updateLoan, deleteLoan, loans } from "../lib/repo-store";
import { getJobById, createJob, updateJob, jobs } from "../lib/repo-jobs";
import { listRequests, createRequest, decideRequest, requests } from "../lib/repo-requests";
import { send, listByAgent } from "../lib/repo-chat";

async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function runTests() {
  console.log("=== Starting Database & API Repository Verification ===");

  try {
    // 1. Initialize Database
    console.log("\n1. Initializing Database...");
    await ensureDbInitialized();
    console.log("Database initialized successfully!");

    // Wait a brief moment to ensure all async syncFromDb functions complete
    await sleep(1000);

    // 2. Verify Seeding & Initial Counts
    console.log("\n2. Verifying initial data seeding...");
    console.log(`- Seeded Loans count: ${loans.length}`);
    console.log(`- Seeded Jobs count: ${jobs.length}`);
    console.log(`- Seeded Requests count: ${requests.length}`);

    if (loans.length === 0) {
      throw new Error("No loans seeded in the database!");
    }

    // 3. Test Loans Repository
    console.log("\n3. Testing Loans Repository...");
    const targetLoanId = "LOAN-2024-001";
    const loan = getLoanById(targetLoanId);
    if (!loan) {
      throw new Error(`getLoanById failed for existing loan ID: ${targetLoanId}`);
    }
    console.log(`[PASS] getLoanById: Found loan for borrower "${loan.borrowerName}"`);

    const searchResults = searchLoans("สมชาย");
    if (searchResults.length === 0) {
      throw new Error("searchLoans failed to find borrower named 'สมชาย'");
    }
    console.log(`[PASS] searchLoans: Found ${searchResults.length} loan(s) for 'สมชาย'`);

    // Create a temporary test loan
    const newLoan = createLoan({
      contractNo: "TEST-CON-999",
      borrowerName: "ผู้ทดสอบ ระบบ",
      borrowerIdNo: "9-9999-99999-99-9",
      phone: "099-999-9999",
      company: "ธนาคารทดสอบ",
      vehicleInfo: "Test Car 2026",
      licensePlate: "ทส-9999 กรุงเทพฯ",
      chassisNo: "TESTCHASSIS1234567",
      loanAmount: 500000,
      monthlyPayment: 10000,
      startDate: "2026-01-01",
      endDate: "2031-01-01",
      overdueMonths: 2,
      overdueAmount: 20000,
      status: "overdue",
      lastPaymentDate: "2026-06-01",
      notes: "Test loan notes",
    });
    console.log(`[PASS] createLoan: Created test loan with ID: ${newLoan.id}`);

    // Update the test loan
    const updatedLoan = updateLoan(newLoan.id, { notes: "Updated test loan notes" });
    if (!updatedLoan || updatedLoan.notes !== "Updated test loan notes") {
      throw new Error("updateLoan failed to update notes");
    }
    console.log("[PASS] updateLoan: Successfully updated test loan notes");

    // Delete the test loan
    const deleted = deleteLoan(newLoan.id);
    if (!deleted) {
      throw new Error("deleteLoan failed to delete test loan");
    }
    console.log("[PASS] deleteLoan: Successfully deleted test loan");

    // 4. Test Jobs Repository
    console.log("\n4. Testing Repossession Jobs Repository...");
    const targetJobId = "JOBID-0001";
    const job = getJobById(targetJobId);
    if (!job) {
      throw new Error(`getJobById failed for existing job ID: ${targetJobId}`);
    }
    console.log(`[PASS] getJobById: Found job "${job.jobNo}" for borrower "${job.borrowerName}"`);

    const newJob = createJob({
      contractNo: "TEST-CON-999",
      borrowerName: "ผู้ทดสอบ ระบบ",
      debtAmount: 50000,
      brand: "TOYOTA",
      model: "Yaris",
      overdueInfo: "(3-0)",
      statusCode: "75",
      color: "แดง",
      chassisNo: "TESTCHASSIS7890",
      licensePlate: "ตย-9999",
      institutionId: "INS-001",
      assignedAgentId: null,
      status: "new",
      source: "manual",
      notes: "Test job",
    });
    console.log(`[PASS] createJob: Created job with ID: ${newJob.id}`);

    const updatedJob = updateJob(newJob.id, { status: "assigned", assignedAgentId: "AGT-001" });
    if (!updatedJob || updatedJob.status !== "assigned" || updatedJob.assignedAgentId !== "AGT-001") {
      throw new Error("updateJob failed to update status/assignedAgentId");
    }
    console.log("[PASS] updateJob: Successfully assigned agent to test job");

    // 5. Test Requests Repository
    console.log("\n5. Testing Info Requests Repository...");
    const initialRequests = listRequests();
    console.log(`- Current active requests: ${initialRequests.length}`);

    const newRequest = createRequest({
      agentId: "AGT-001",
      loanId: "LOAN-2024-001",
      plate: "กข-1234",
      lat: 13.7563,
      lng: 100.5018,
    });
    console.log(`[PASS] createRequest: Created request with ID: ${newRequest.id}`);

    const decidedReq = decideRequest(newRequest.id, "approved");
    if (!decidedReq || decidedReq.status !== "approved") {
      throw new Error("decideRequest failed to approve request");
    }
    console.log("[PASS] decideRequest: Successfully approved info request");

    // 6. Test Chat Repository
    console.log("\n6. Testing Chat Repository...");
    const agentId = "AGT-001";
    const initialMessages = listByAgent(agentId);
    console.log(`- Initial chat messages for ${agentId}: ${initialMessages.length}`);

    const newMsg = send(agentId, "officer", "สวัสดีครับพี่ยินดีต้อนรับการทดสอบ");
    console.log(`[PASS] send: Sent chat message with ID: ${newMsg.id}`);

    const updatedMessages = listByAgent(agentId);
    if (updatedMessages.length <= initialMessages.length) {
      throw new Error("Chat send did not increase the messages list size");
    }
    console.log(`[PASS] listByAgent: Retransmitted chat messages successfully (${updatedMessages.length} total)`);

    console.log("\n=== ALL TESTS PASSED SUCCESSFULLY! ===");
  } catch (error) {
    console.error("\n[FAIL] Test run failed with error:", error);
    process.exit(1);
  } finally {
    // Close the pool connections to allow the script to exit
    await pool.end();
    console.log("Database connection pool closed.");
  }
}

runTests();
