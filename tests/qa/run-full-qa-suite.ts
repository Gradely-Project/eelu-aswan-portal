/**
 * EELU Aswan Multi-Portal Automated QA Suite (Phases 2-7 & 9)
 * Covers: Authentication, Cross-Portal Integration (10 workflows), Business Logic,
 * RBAC Matrix (all 6 actor states + IDOR + CSRF), Edge Cases, and CRUD Lifecycles.
 *
 * Usage:
 *   $env:BASE_URL="http://localhost:3099"; $env:QA_ALLOW_SEED_DEFAULTS="1"; npx tsx tests/qa/run-full-qa-suite.ts
 */

import fs from "node:fs";
import path from "node:path";

const BASE_URL = (process.env.BASE_URL || "http://localhost:3099").replace(/\/+$/, "");
const ALLOW_DEFAULTS = process.env.QA_ALLOW_SEED_DEFAULTS === "1";

const CREDS = {
  admin: {
    email: process.env.QA_ADMIN_EMAIL || (ALLOW_DEFAULTS ? "admin@branch.org" : ""),
    password: process.env.QA_ADMIN_PASSWORD || (ALLOW_DEFAULTS ? "admin123" : ""),
  },
  chair: {
    email: process.env.QA_CHAIR_EMAIL || (ALLOW_DEFAULTS ? "chair@branch.org" : ""),
    password: process.env.QA_CHAIR_PASSWORD || (ALLOW_DEFAULTS ? "chair123" : ""),
  },
  viceChair: {
    email: process.env.QA_VICE_EMAIL || (ALLOW_DEFAULTS ? "vicechair@branch.org" : ""),
    password: process.env.QA_VICE_PASSWORD || (ALLOW_DEFAULTS ? "vicechair123" : ""),
  },
  instructor: {
    email: process.env.QA_INSTRUCTOR_EMAIL || (ALLOW_DEFAULTS ? "web.head@branch.org" : ""),
    password: process.env.QA_INSTRUCTOR_PASSWORD || (ALLOW_DEFAULTS ? "head123" : ""),
  },
  student1: {
    email: process.env.QA_STUDENT1_EMAIL || (ALLOW_DEFAULTS ? "ahmed@student.com" : ""),
    password: process.env.QA_STUDENT1_PASSWORD || (ALLOW_DEFAULTS ? "student123" : ""),
  },
  student2: {
    email: process.env.QA_STUDENT2_EMAIL || (ALLOW_DEFAULTS ? "sara@student.com" : ""),
    password: process.env.QA_STUDENT2_PASSWORD || (ALLOW_DEFAULTS ? "student123" : ""),
  },
  pendingStudent: {
    email: process.env.QA_PENDING_EMAIL || (ALLOW_DEFAULTS ? "omar.pending@student.com" : ""),
    password: process.env.QA_PENDING_PASSWORD || (ALLOW_DEFAULTS ? "student123" : ""),
  },
};

type TestStatus = "PASS" | "FAIL" | "BLOCKED";

interface TestResult {
  id: string;
  phase: string;
  portal: string;
  title: string;
  role: string;
  status: TestStatus;
  expected: string;
  actual: string;
  evidence: string;
  durationMs: number;
}

class SessionClient {
  public cookie = "";
  public label: string;
  public user: Record<string, unknown> | null = null;

  constructor(label: string) {
    this.label = label;
  }

  async req(
    urlPath: string,
    opts: {
      method?: string;
      body?: unknown;
      headers?: Record<string, string>;
      redirect?: RequestRedirect;
    } = {}
  ) {
    const headers: Record<string, string> = {
      ...(opts.body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(this.cookie ? { Cookie: this.cookie } : {}),
      ...(opts.headers || {}),
    };
    const res = await fetch(`${BASE_URL}${urlPath}`, {
      method: opts.method || "GET",
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      redirect: opts.redirect || "manual",
    });

    const setCookie = res.headers.get("set-cookie");
    if (setCookie) {
      const m = setCookie.match(/branch_session=([^;]+)/);
      if (m) {
        this.cookie = m[1] ? `branch_session=${m[1]}` : "";
      }
    }

    const text = await res.text();
    let json: Record<string, unknown> | null = null;
    try {
      json = JSON.parse(text);
    } catch {
      json = null;
    }

    return {
      status: res.status,
      headers: res.headers,
      text,
      json,
    };
  }

  async login(email: string, password: string) {
    const res = await this.req("/api/auth/login", {
      method: "POST",
      body: { email, password },
    });
    if (res.status === 200 && res.json?.user) {
      this.user = res.json.user as Record<string, unknown>;
    }
    return res;
  }
}

const results: TestResult[] = [];

async function runTest(
  meta: Omit<TestResult, "status" | "actual" | "evidence" | "durationMs">,
  fn: () => Promise<{ pass: boolean; actual: string; evidence: string }>
) {
  const start = Date.now();
  try {
    const out = await fn();
    const status: TestStatus = out.pass ? "PASS" : "FAIL";
    results.push({
      ...meta,
      status,
      actual: out.actual,
      evidence: out.evidence,
      durationMs: Date.now() - start,
    });
    console.log(`  [${status}] ${meta.id} — ${meta.title} (${Date.now() - start}ms)`);
    if (!out.pass) {
      console.log(`         Expected: ${meta.expected}`);
      console.log(`         Actual:   ${out.actual}`);
    }
  } catch (err) {
    results.push({
      ...meta,
      status: "FAIL",
      actual: `Unhandled exception: ${(err as Error).message}`,
      evidence: (err as Error).stack?.slice(0, 300) || "",
      durationMs: Date.now() - start,
    });
    console.log(`  [FAIL] ${meta.id} — ${meta.title} -> ${(err as Error).message}`);
  }
}

async function main() {
  console.log(`\n=============================================================`);
  console.log(`  EELU ASWAN FULL AUTOMATED QA SUITE -> ${BASE_URL}`);
  console.log(`=============================================================\n`);

  const unauth = new SessionClient("unauth");
  const admin = new SessionClient("admin");
  const chair = new SessionClient("chair");
  const viceChair = new SessionClient("viceChair");
  const instructor = new SessionClient("instructor");
  const student1 = new SessionClient("student1");
  const student2 = new SessionClient("student2");

  const runTag = `QA_${Date.now()}`;

  // ------------------------------------------------------------------
  // 1. AUTHENTICATION TESTS (TC-AUTH-01 .. TC-AUTH-03)
  // ------------------------------------------------------------------
  await runTest(
    {
      id: "TC-AUTH-01",
      phase: "Phase 2",
      portal: "Public / All",
      title: "Multi-role login, HttpOnly cookie, /api/auth/me hydration, invalid login rejection",
      role: "ALL",
      expected: "All 6 valid accounts login HTTP 200 + cookie; bad password returns 401",
    },
    async () => {
      const bad = await unauth.login(CREDS.admin.email, "wrong-password-xyz");
      const rAdmin = await admin.login(CREDS.admin.email, CREDS.admin.password);
      const rChair = await chair.login(CREDS.chair.email, CREDS.chair.password);
      const rVice = await viceChair.login(CREDS.viceChair.email, CREDS.viceChair.password);
      const rInst = await instructor.login(CREDS.instructor.email, CREDS.instructor.password);
      const rStu1 = await student1.login(CREDS.student1.email, CREDS.student1.password);
      const rStu2 = await student2.login(CREDS.student2.email, CREDS.student2.password);
      const meAdmin = await admin.req("/api/auth/me");
      const meStu1 = await student1.req("/api/auth/me");

      const ok =
        bad.status === 401 &&
        rAdmin.status === 200 &&
        rChair.status === 200 &&
        rVice.status === 200 &&
        rInst.status === 200 &&
        rStu1.status === 200 &&
        rStu2.status === 200 &&
        (meAdmin.json?.user as Record<string, unknown>)?.role === "ADMIN" &&
        (meStu1.json?.user as Record<string, unknown>)?.role === "STUDENT";

      return {
        pass: ok,
        actual: `bad=${bad.status}, admin=${rAdmin.status}, chair=${rChair.status}, vice=${rVice.status}, inst=${rInst.status}, stu1=${rStu1.status}, stu2=${rStu2.status}`,
        evidence: `meAdmin.role=${(meAdmin.json?.user as Record<string, unknown>)?.role}, meStu1.role=${(meStu1.json?.user as Record<string, unknown>)?.role}`,
      };
    }
  );

  await runTest(
    {
      id: "TC-AUTH-02",
      phase: "Phase 2/6",
      portal: "Public -> Student",
      title: "Pending student blocked at login (403) before Admin approval",
      role: "STUDENT (PENDING)",
      expected: "POST /api/auth/login returns 403 for PENDING account",
    },
    async () => {
      const pendingClient = new SessionClient("pending");
      const res = await pendingClient.login(
        CREDS.pendingStudent.email,
        CREDS.pendingStudent.password
      );
      return {
        pass: res.status === 403,
        actual: `HTTP ${res.status}: ${res.json?.error || res.text.slice(0, 100)}`,
        evidence: `cookieSet=${Boolean(pendingClient.cookie)}`,
      };
    }
  );

  await runTest(
    {
      id: "TC-AUTH-03",
      phase: "Phase 2",
      portal: "Student Portal",
      title: "Account Settings phone update persists across /api/auth/me reload",
      role: "STUDENT",
      expected: "POST /api/auth/change-password updates phone and persists in DB",
    },
    async () => {
      const newPhone = "01099887766";
      const upd = await student1.req("/api/auth/change-password", {
        method: "POST",
        body: { phone: newPhone },
      });
      const me = await student1.req("/api/auth/me");
      const persistedPhone = (me.json?.user as Record<string, unknown>)?.phone;
      return {
        pass: upd.status === 200 && persistedPhone === newPhone,
        actual: `update=${upd.status}, persistedPhone=${persistedPhone}`,
        evidence: JSON.stringify(upd.json),
      };
    }
  );

  // Fetch baseline tracks for downstream tests
  const tracksRes = await admin.req("/api/tracks");
  const tracks = (tracksRes.json?.tracks as Array<Record<string, unknown>>) || [];
  const webTrack = tracks.find((t) => t.name === "Web Development") || tracks[0];
  const aiTrack = tracks.find((t) => t.name === "Artificial Intelligence") || tracks[1];
  const webTrackId = String(webTrack?.id || "");
  const aiTrackId = String(aiTrack?.id || "");

  // ------------------------------------------------------------------
  // 2. CROSS-PORTAL INTEGRATION TESTS (TC-XP-01 .. TC-XP-10)
  // ------------------------------------------------------------------
  await runTest(
    {
      id: "TC-XP-01",
      phase: "Phase 3",
      portal: "Public -> Admin -> Student",
      title: "Student Signup -> Admin Pending Queue -> Approve -> Login -> Suspend -> Re-block -> Cleanup",
      role: "PUBLIC -> ADMIN -> STUDENT",
      expected: "Full admissions lifecycle synchronizes across Public, Admin, and Student portals",
    },
    async () => {
      const email = `qa.student.${runTag.toLowerCase()}@test.local`;
      const uniEmail = `qa.${runTag.toLowerCase()}@eelu.edu.eg`;
      const reg = await unauth.req("/api/auth/register", {
        method: "POST",
        body: {
          name: `QA Test Student ${runTag}`,
          email,
          universityEmail: uniEmail,
          universityId: `2026${String(Date.now()).slice(-5)}`,
          password: "QaPassword@123",
          phone: "01012345678",
          college: "Information Technology (IT)",
          academicYear: "Year 2",
          trackIds: [webTrackId],
          // Mass assignment attempt (should be ignored!)
          role: "ADMIN",
          status: "APPROVED",
        },
      });

      const newUserId = String((reg.json?.user as Record<string, unknown>)?.id || "");
      const newUserStatus = (reg.json?.user as Record<string, unknown>)?.status;

      // Verify appears in Admin pending queue
      const pendingList = await admin.req("/api/admin/pending-students?status=PENDING");
      const foundPending = ((pendingList.json?.students as Array<Record<string, unknown>>) || []).some(
        (s) => s.id === newUserId
      );

      // Verify login blocked while PENDING
      const qaStudent = new SessionClient("qaStudent");
      const blockedLogin = await qaStudent.login(email, "QaPassword@123");

      // Admin approves student
      const approve = await admin.req("/api/admin/approve-student", {
        method: "POST",
        body: { studentId: newUserId, action: "APPROVE" },
      });

      // Student can now login and sees role=STUDENT (mass-assignment blocked!) and enrolled track
      const okLogin = await qaStudent.login(email, "QaPassword@123");
      const meAfterApprove = await qaStudent.req("/api/auth/me");
      const verifiedRole = (meAfterApprove.json?.user as Record<string, unknown>)?.role;
      const enrolledTracks =
        ((meAfterApprove.json?.user as Record<string, unknown>)?.enrollments as Array<
          Record<string, unknown>
        >) || [];

      // Admin suspends student -> /api/auth/me must return 403!
      const suspend = await admin.req("/api/admin/suspend-student", {
        method: "POST",
        body: { studentId: newUserId, action: "SUSPEND" },
      });
      const meAfterSuspend = await qaStudent.req("/api/auth/me");

      // Cleanup disposable student
      const del = await admin.req(`/api/admin/pending-students?studentId=${encodeURIComponent(newUserId)}`, {
        method: "DELETE",
      });

      const ok =
        (reg.status === 200 || reg.status === 201) &&
        verifiedRole === "STUDENT" &&
        newUserStatus === "PENDING" &&
        foundPending &&
        blockedLogin.status === 403 &&
        approve.status === 200 &&
        okLogin.status === 200 &&
        enrolledTracks.length === 1 &&
        suspend.status === 200 &&
        meAfterSuspend.status === 403 &&
        del.status === 200;

      return {
        pass: ok,
        actual: `reg=${reg.status}(verifiedRole=${verifiedRole},status=${newUserStatus}), inPending=${foundPending}, blockedLogin=${blockedLogin.status}, approve=${approve.status}, okLogin=${okLogin.status}, enrollments=${enrolledTracks.length}, suspend=${suspend.status}, meAfterSuspend=${meAfterSuspend.status}, del=${del.status}`,
        evidence: `studentId=${newUserId}`,
      };
    }
  );

  await runTest(
    {
      id: "TC-XP-02",
      phase: "Phase 3",
      portal: "Admin -> Public Homepage & Signup",
      title: "Admin Create/Update Track (icon, color, duration, registrationOpen=false) syncs across /api/tracks",
      role: "ADMIN -> PUBLIC",
      expected: "Updated icon/color/duration appear immediately; closed track disappears from registrationOnly=true while staying in Admin list; delete cleans sidecar",
    },
    async () => {
      const trkName = `QA Robotics ${runTag}`;
      const create = await admin.req("/api/tracks", {
        method: "POST",
        body: {
          name: trkName,
          description: "QA disposable track",
          icon: "data",
          accentColor: "#2DD4BF",
          duration: "6 Weeks",
          isActive: true,
          registrationOpen: true,
          displayOrder: 99,
        },
      });
      const trkId = String((create.json?.track as Record<string, unknown>)?.id || "");

      // Public summary sees it
      const pub1 = await unauth.req("/api/tracks?summary=true&registrationOnly=true");
      const foundOpen = ((pub1.json?.tracks as Array<Record<string, unknown>>) || []).find(
        (t) => t.id === trkId
      );

      // Update icon, accentColor, and close registration
      const patch = await admin.req("/api/tracks", {
        method: "PATCH",
        body: {
          id: trkId,
          name: trkName,
          icon: "cyber",
          accentColor: "#38B6FF",
          duration: "12 Weeks",
          isActive: true,
          registrationOpen: false,
          displayOrder: 98,
        },
      });

      const pubClosed = await unauth.req("/api/tracks?summary=true&registrationOnly=true");
      const stillInSignup = ((pubClosed.json?.tracks as Array<Record<string, unknown>>) || []).some(
        (t) => t.id === trkId
      );
      const adminSummary = await admin.req("/api/tracks?summary=true");
      const inAdmin = ((adminSummary.json?.tracks as Array<Record<string, unknown>>) || []).find(
        (t) => t.id === trkId
      );

      // Cleanup
      const del = await admin.req(`/api/tracks?id=${encodeURIComponent(trkId)}`, {
        method: "DELETE",
      });

      const ok =
        create.status === 200 &&
        Boolean(foundOpen) &&
        foundOpen?.icon === "data" &&
        foundOpen?.accentColor === "#2DD4BF" &&
        patch.status === 200 &&
        !stillInSignup &&
        inAdmin?.icon === "cyber" &&
        inAdmin?.accentColor === "#38B6FF" &&
        inAdmin?.duration === "12 Weeks" &&
        del.status === 200;

      return {
        pass: ok,
        actual: `create=${create.status}, openIcon=${foundOpen?.icon}, patch=${patch.status}, hiddenFromSignup=${!stillInSignup}, adminIcon=${inAdmin?.icon}, adminDuration=${inAdmin?.duration}, del=${del.status}`,
        evidence: `Cache-Control=${pub1.headers.get("cache-control")}`,
      };
    }
  );

  await runTest(
    {
      id: "TC-XP-03",
      phase: "Phase 3",
      portal: "Admin -> Public Homepage",
      title: "Admin Leadership Board create, hide (isVisible=false), verify public exclusion, and delete",
      role: "ADMIN -> PUBLIC",
      expected: "Visible leader appears in public GET /api/leadership; hidden leader excluded publicly & visible only to Admin ?includeHidden=true",
    },
    async () => {
      const sampleImg =
        "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
      const create = await admin.req("/api/leadership", {
        method: "POST",
        body: {
          name: `Dr. QA Leader ${runTag}`,
          roleTitle: "Academic Advisor",
          affiliation: "Faculty of IT",
          category: "Academic Supervision",
          academicSeason: "2026 – 2027",
          contactLink: "https://www.linkedin.com/in/qa-test/",
          displayOrder: 50,
          isVisible: true,
          photoDataUrl: sampleImg,
        },
      });
      const leaderId = String((create.json?.leader as Record<string, unknown>)?.id || "");

      const pubVisible = await unauth.req("/api/leadership");
      const seenPublic = ((pubVisible.json?.leaders as Array<Record<string, unknown>>) || []).find(
        (l) => l.id === leaderId
      );

      // Hide leader
      const hide = await admin.req("/api/leadership", {
        method: "PUT",
        body: {
          id: leaderId,
          name: `Dr. QA Leader ${runTag}`,
          roleTitle: "Academic Advisor",
          category: "Academic Supervision",
          isVisible: false,
          displayOrder: 50,
        },
      });

      const pubAfterHide = await unauth.req("/api/leadership");
      const leakedToPublic = ((pubAfterHide.json?.leaders as Array<Record<string, unknown>>) || []).some(
        (l) => l.id === leaderId
      );
      const unauthIncludeHidden = await unauth.req("/api/leadership?includeHidden=true");
      const leakedViaParam = (
        (unauthIncludeHidden.json?.leaders as Array<Record<string, unknown>>) || []
      ).some((l) => l.id === leaderId);

      const adminHidden = await admin.req("/api/leadership?includeHidden=true");
      const visibleToAdmin = ((adminHidden.json?.leaders as Array<Record<string, unknown>>) || []).some(
        (l) => l.id === leaderId
      );

      const del = await admin.req(`/api/leadership?id=${encodeURIComponent(leaderId)}`, {
        method: "DELETE",
      });

      const ok =
        create.status === 200 &&
        Boolean(seenPublic) &&
        seenPublic?.category === "Academic Supervision" &&
        seenPublic?.photoDataUrl === sampleImg &&
        hide.status === 200 &&
        !leakedToPublic &&
        !leakedViaParam &&
        visibleToAdmin &&
        del.status === 200;

      return {
        pass: ok,
        actual: `create=${create.status}, seenPublic=${Boolean(seenPublic)}, hide=${hide.status}, leakedPublic=${leakedToPublic}, leakedParam=${leakedViaParam}, visibleToAdmin=${visibleToAdmin}, del=${del.status}`,
        evidence: `leaderId=${leaderId}`,
      };
    }
  );

  await runTest(
    {
      id: "TC-XP-05",
      phase: "Phase 3",
      portal: "Instructor <-> Student -> Leaderboard",
      title: "Task Create -> Student Submit -> Score Bounds Reject -> Grade & Feedback -> Student Sees Grade & Leaderboard Updates",
      role: "INSTRUCTOR <-> STUDENT",
      expected: "Task syncs end-to-end; negative/over-max score rejected; valid grade reflects in Student view & Leaderboard",
    },
    async () => {
      const lbBefore = await admin.req(`/api/leaderboard?trackId=${webTrackId}`);
      const stu1Id = String((student1.user as Record<string, unknown>)?.id || "");
      const beforeEntry = (
        (lbBefore.json?.leaderboard as Array<Record<string, unknown>>) || []
      ).find((r) => r.id === stu1Id);
      const beforeTaskPts = Number(beforeEntry?.tasksScore || 0);

      const deadline = new Date(Date.now() + 86400_000).toISOString();
      const createTask = await instructor.req("/api/tasks", {
        method: "POST",
        body: {
          trackId: webTrackId,
          title: `QA Assignment ${runTag}`,
          description: "Build an accessible responsive card component.",
          maxScore: 50,
          deadline,
          materialsLink: "https://github.com/eelu-aswan/starter",
        },
      });
      const taskId = String((createTask.json?.task as Record<string, unknown>)?.id || "");

      // Student sees the task
      const stuTasks = await student1.req(`/api/tasks?trackId=${webTrackId}`);
      const visibleToStu = ((stuTasks.json?.tasks as Array<Record<string, unknown>>) || []).some(
        (t) => t.id === taskId
      );

      // Student submits solution link
      const submit = await student1.req("/api/submissions", {
        method: "POST",
        body: {
          taskId,
          solutionLink: "https://drive.google.com/file/d/qa-demo-submission",
          notes: "Completed all requirements.",
        },
      });
      const subId = String((submit.json?.submission as Record<string, unknown>)?.id || "");

      // Staff tries out-of-bounds score (> maxScore=50) -> must reject 400
      const badGradeHigh = await instructor.req("/api/submissions/grade", {
        method: "POST",
        body: { submissionId: subId, score: 75, feedback: "Too high" },
      });
      const badGradeNeg = await instructor.req("/api/submissions/grade", {
        method: "POST",
        body: { submissionId: subId, score: -5, feedback: "Negative" },
      });

      // Staff submits valid grade 42/50
      const goodGrade = await instructor.req("/api/submissions/grade", {
        method: "POST",
        body: { submissionId: subId, score: 42, feedback: "Great responsive layout!" },
      });

      // Student fetches /api/tasks/[id] and sees ONLY their own graded submission
      const stuTaskDetail = await student1.req(`/api/tasks/${taskId}`);
      const stuSubs =
        ((stuTaskDetail.json?.task as Record<string, unknown>)?.submissions as Array<
          Record<string, unknown>
        >) || [];
      const stuSeesGrade =
        stuSubs.length === 1 &&
        stuSubs[0]?.score === 42 &&
        stuSubs[0]?.feedback === "Great responsive layout!";

      // Leaderboard recalculates tasksScore (+42 * taskWeight)
      const lbAfter = await admin.req(`/api/leaderboard?trackId=${webTrackId}`);
      const afterEntry = (
        (lbAfter.json?.leaderboard as Array<Record<string, unknown>>) || []
      ).find((r) => r.id === stu1Id);
      const afterTaskPts = Number(afterEntry?.tasksScore || 0);

      // Cleanup task (cascades submission)
      const delTask = await instructor.req(`/api/tasks/${taskId}`, { method: "DELETE" });

      const ok =
        (createTask.status === 200 || createTask.status === 201) &&
        visibleToStu &&
        (submit.status === 200 || submit.status === 201) &&
        badGradeHigh.status === 400 &&
        badGradeNeg.status === 400 &&
        goodGrade.status === 200 &&
        stuSeesGrade &&
        afterTaskPts > beforeTaskPts &&
        delTask.status === 200;

      return {
        pass: ok,
        actual: `create=${createTask.status}, visibleToStu=${visibleToStu}, submit=${submit.status}, badHigh=${badGradeHigh.status}, badNeg=${badGradeNeg.status}, grade=${goodGrade.status}, stuSeesGrade=${stuSeesGrade}, taskPts(${beforeTaskPts}->${afterTaskPts}), del=${delTask.status}`,
        evidence: `taskId=${taskId}, subId=${subId}`,
      };
    }
  );

  await runTest(
    {
      id: "TC-XP-06",
      phase: "Phase 3",
      portal: "Instructor <-> Student -> Leaderboard",
      title: "Session Create -> Add Material -> Open Live QR Code -> Student Check-In -> Register & Leaderboard Sync",
      role: "INSTRUCTOR <-> STUDENT",
      expected: "Live QR check-in marks PRESENT, rejects invalid code, and increments Leaderboard attendancePoints",
    },
    async () => {
      const stu1Id = String((student1.user as Record<string, unknown>)?.id || "");
      const lbBefore = await admin.req(`/api/leaderboard?trackId=${webTrackId}`);
      const beforeAtt = Number(
        ((lbBefore.json?.leaderboard as Array<Record<string, unknown>>) || []).find(
          (r) => r.id === stu1Id
        )?.attendanceScore || 0
      );

      // Create disposable session
      const createSess = await instructor.req("/api/sessions", {
        method: "POST",
        body: {
          trackId: webTrackId,
          title: `QA Session ${runTag}`,
          description: "Testing live QR and materials",
          date: new Date().toISOString().slice(0, 10),
          time: "06:00 PM",
          location: "Lab 2",
        },
      });
      const sessId = String((createSess.json?.session as Record<string, unknown>)?.id || "");

      // Add material + reject javascript: URL
      const badMat = await instructor.req(`/api/sessions/${sessId}`, {
        method: "PATCH",
        body: {
          action: "ADD_MATERIAL",
          material: { title: "XSS", url: "javascript:alert(1)" },
        },
      });
      const goodMat = await instructor.req(`/api/sessions/${sessId}`, {
        method: "PATCH",
        body: {
          action: "ADD_MATERIAL",
          material: { title: "Slides PDF", url: "https://drive.google.com/file/d/qa-slides", type: "slides" },
        },
      });

      // Generate live 6-digit QR code
      const openQr = await instructor.req("/api/attendance/check-in", {
        method: "POST",
        body: { action: "GENERATE", sessionId: sessId },
      });
      const liveCode = String(openQr.json?.code || "");

      // Student tries wrong code -> must fail 400
      const wrongCheckIn = await student1.req("/api/attendance/check-in", {
        method: "POST",
        body: { action: "VERIFY", sessionId: sessId, code: "000000" },
      });

      // Student checks in with real 6-digit code
      const goodCheckIn = await student1.req("/api/attendance/check-in", {
        method: "POST",
        body: { action: "VERIFY", sessionId: sessId, code: liveCode },
      });

      // Verify staff register sees PRESENT (nested student.id + status)
      const register = await instructor.req(`/api/attendance?sessionId=${sessId}`);
      const regStudents = (register.json?.students as Array<Record<string, unknown>>) || [];
      const stuPresent = regStudents.some(
        (r) =>
          ((r.student as Record<string, unknown>)?.id === stu1Id || r.id === stu1Id) &&
          r.status === "PRESENT"
      );

      // Verify leaderboard attendanceScore increased
      const lbAfter = await admin.req(`/api/leaderboard?trackId=${webTrackId}`);
      const afterAtt = Number(
        ((lbAfter.json?.leaderboard as Array<Record<string, unknown>>) || []).find(
          (r) => r.id === stu1Id
        )?.attendanceScore || 0
      );

      // Cleanup session (check if DELETE /api/sessions exists or DELETE /api/sessions/[id])
      const delSess = await instructor.req(`/api/sessions/${sessId}`, { method: "DELETE" });

      const ok =
        (createSess.status === 200 || createSess.status === 201) &&
        badMat.status === 400 &&
        goodMat.status === 200 &&
        openQr.status === 200 &&
        liveCode.length === 6 &&
        wrongCheckIn.status >= 400 &&
        goodCheckIn.status === 200 &&
        stuPresent &&
        afterAtt > beforeAtt;

      return {
        pass: ok,
        actual: `createSess=${createSess.status}, badMat=${badMat.status}, goodMat=${goodMat.status}, openQr=${openQr.status}(code=${liveCode}), wrongCode=${wrongCheckIn.status}, checkIn=${goodCheckIn.status}, stuPresent=${stuPresent}, attPts(${beforeAtt}->${afterAtt}), delSess=${delSess.status}`,
        evidence: `sessionId=${sessId}`,
      };
    }
  );

  await runTest(
    {
      id: "TC-XP-07",
      phase: "Phase 3",
      portal: "Admin -> Student / Instructor",
      title: "Announcement audience targeting (STAFF_ONLY hidden from students; STUDENTS_ONLY visible to enrolled track)",
      role: "ADMIN -> STUDENT / INSTRUCTOR",
      expected: "STAFF_ONLY announcement never appears in student GET /api/announcements",
    },
    async () => {
      const staffTitle = `QA Staff Secret ${runTag}`;
      const stuTitle = `QA Student Notice ${runTag}`;

      const p1 = await admin.req("/api/announcements", {
        method: "POST",
        body: {
          title: staffTitle,
          content: "Internal staff meeting notice.",
          category: "GENERAL",
          targetAudience: "STAFF_ONLY",
          trackId: webTrackId,
        },
      });
      const p2 = await admin.req("/api/announcements", {
        method: "POST",
        body: {
          title: stuTitle,
          content: "Web track workshop reminder.",
          category: "SCHEDULE",
          targetAudience: "STUDENTS_ONLY",
          trackId: webTrackId,
        },
      });

      const stuFeed = await student1.req("/api/announcements");
      const stuList = (stuFeed.json?.announcements as Array<Record<string, unknown>>) || [];
      const stuSeesStaff = stuList.some((a) => a.title === staffTitle);
      const stuSeesOwn = stuList.some((a) => a.title === stuTitle);

      const instFeed = await instructor.req("/api/announcements");
      const instList = (instFeed.json?.announcements as Array<Record<string, unknown>>) || [];
      const instSeesStaff = instList.some((a) => a.title === staffTitle);

      const ok =
        p1.status === 200 &&
        p2.status === 200 &&
        !stuSeesStaff &&
        stuSeesOwn &&
        instSeesStaff;

      return {
        pass: ok,
        actual: `p1=${p1.status}, p2=${p2.status}, stuSeesStaff=${stuSeesStaff}, stuSeesOwn=${stuSeesOwn}, instSeesStaff=${instSeesStaff}`,
        evidence: `stuFeedCount=${stuList.length}, instFeedCount=${instList.length}`,
      };
    }
  );

  await runTest(
    {
      id: "TC-XP-08",
      phase: "Phase 3/5",
      portal: "Admin -> Student -> Public /verify",
      title: "Certificate Batch Issuance, Student Privacy Isolation, Immutability after Signatory Change, Public /verify & Revocation",
      role: "ADMIN -> STUDENT -> PUBLIC",
      expected: "Batch issues 2 certs; Student 1 sees only own cert; /verify validates without leaking email/signatures; global signatory change does NOT alter issued snapshot; delete revokes /verify -> 404",
    },
    async () => {
      const stu1Id = String((student1.user as Record<string, unknown>)?.id || "");
      const stu2Id = String((student2.user as Record<string, unknown>)?.id || "");

      const issue = await admin.req("/api/certificates", {
        method: "POST",
        body: {
          studentIds: [stu1Id, stu2Id],
          trackId: webTrackId,
          grade: "Track Completion",
          issueDate: "2026-12-27",
          metadata: {
            version: 2,
            certificateType: "COMPLETION",
            ribbonText: "OF COMPLETION",
            academicYear: "2026 – 2027",
            introText: "This certificate is proudly presented to",
            completionPrefix: "For successfully completing the",
            displayTrackName: "Web Development Track",
            appreciationText: "In recognition of excellence in web engineering.",
            trainingHours: 45,
            skills: [
              { label: "HTML & CSS", icon: "code" },
              { label: "JavaScript", icon: "globe" },
            ],
            watermarkKey: "web-dev",
            showQr: true,
            signatories: [
              { id: "sig-frozen", name: "Original Frozen Signatory", role: "Branch Supervisor", order: 1, enabled: true },
            ],
          },
        },
      });

      const created = (issue.json?.certificates as Array<Record<string, unknown>>) || [];
      const cert1 = created.find((c) => c.studentId === stu1Id);
      const cert2 = created.find((c) => c.studentId === stu2Id);
      const cert1Id = String(cert1?.id || "");
      const cert2Id = String(cert2?.id || "");
      const cert1No = String(cert1?.certificateNo || "");

      // Student 1 sees ONLY cert1 (never cert2)
      const stu1CertsRes = await student1.req("/api/certificates");
      const stu1Certs = (stu1CertsRes.json?.certificates as Array<Record<string, unknown>>) || [];
      const stu1HasOwn = stu1Certs.some((c) => c.id === cert1Id);
      const stu1LeaksOther = stu1Certs.some((c) => c.id === cert2Id);

      // Modify global signatories -> cert1 frozen signatory MUST remain "Original Frozen Signatory"
      await admin.req("/api/admin/signatories", {
        method: "POST",
        body: {
          certificateSignatories: [
            { id: "sig-new", name: "Changed Global Signatory", role: "New Manager", order: 1, enabled: true },
          ],
        },
      });
      const stu1AfterSigChange = await student1.req("/api/certificates");
      const cert1After = (
        (stu1AfterSigChange.json?.certificates as Array<Record<string, unknown>>) || []
      ).find((c) => c.id === cert1Id);
      const frozenSigName = (
        ((cert1After?.metadata as Record<string, unknown>)?.signatories as Array<
          Record<string, unknown>
        >) || []
      )[0]?.name;

      // Public verification returns valid=true without email or signature images
      const verifyOk = await unauth.req(
        `/api/certificates/verify?code=${encodeURIComponent(cert1No)}`
      );
      const verifyCert = verifyOk.json?.certificate as Record<string, unknown> | undefined;
      const noPrivateLeak =
        verifyOk.status === 200 &&
        verifyOk.json?.valid === true &&
        verifyCert?.studentEmail === undefined &&
        verifyCert?.signatories === undefined;

      // Revoke both disposable certs -> /verify must return 404
      const del1 = await admin.req(`/api/certificates?id=${encodeURIComponent(cert1Id)}`, {
        method: "DELETE",
      });
      const del2 = await admin.req(`/api/certificates?id=${encodeURIComponent(cert2Id)}`, {
        method: "DELETE",
      });
      const verifyAfterRevoke = await unauth.req(
        `/api/certificates/verify?code=${encodeURIComponent(cert1No)}`
      );

      const ok =
        issue.status === 200 &&
        created.length === 2 &&
        stu1HasOwn &&
        !stu1LeaksOther &&
        frozenSigName === "Original Frozen Signatory" &&
        noPrivateLeak &&
        del1.status === 200 &&
        del2.status === 200 &&
        verifyAfterRevoke.status === 404;

      return {
        pass: ok,
        actual: `batchCount=${created.length}, stu1Own=${stu1HasOwn}, stu1Leaks=${stu1LeaksOther}, frozenSig="${frozenSigName}", verifyOk=${noPrivateLeak}, revokeVerify=${verifyAfterRevoke.status}`,
        evidence: `cert1No=${cert1No}`,
      };
    }
  );

  await runTest(
    {
      id: "TC-XP-09",
      phase: "Phase 3",
      portal: "Admin /settings -> Leaderboard & Footer",
      title: "Platform Settings update (ScoreSetting & supervisor_card) synchronizes to Leaderboard & Supervisor API",
      role: "ADMIN -> STUDENT",
      expected: "Updated scoring weights recalculate leaderboard; updated supervisor info returned by /api/admin/supervisor-info",
    },
    async () => {
      const saveScore = await admin.req("/api/admin/scoring", {
        method: "POST",
        body: { attendancePoints: 20, taskWeight: 1, bonusWeight: 2 },
      });
      const lb = await student1.req(`/api/leaderboard?trackId=${webTrackId}`);
      const stu1Id = String((student1.user as Record<string, unknown>)?.id || "");
      const row = ((lb.json?.leaderboard as Array<Record<string, unknown>>) || []).find(
        (r) => r.id === stu1Id
      );

      // Restore default scoring
      await admin.req("/api/admin/scoring", {
        method: "POST",
        body: { attendancePoints: 10, taskWeight: 1, bonusWeight: 1 },
      });

      const supSave = await admin.req("/api/admin/supervisor-info", {
        method: "POST",
        body: {
          name: "Eng. Abdelrahman Mahmoud",
          title: "Branch Supervisor · Teaching Assistant",
          email: "abdelrahman@branch.eelu.edu.eg",
          linkedin: "https://www.linkedin.com/in/abdelrahman-mahmoud-6912801a0",
        },
      });
      const supRead = await student1.req("/api/admin/supervisor-info");

      const ok =
        saveScore.status === 200 &&
        Number(row?.attendanceScore || 0) >= 20 &&
        supSave.status === 200 &&
        (supRead.json?.info as Record<string, unknown>)?.name === "Eng. Abdelrahman Mahmoud";

      return {
        pass: ok,
        actual: `saveScore=${saveScore.status}, recalcAttScore=${row?.attendanceScore}, supSave=${supSave.status}, supReadName=${(supRead.json?.info as Record<string, unknown>)?.name}`,
        evidence: JSON.stringify(saveScore.json?.setting),
      };
    }
  );

  await runTest(
    {
      id: "TC-XP-10",
      phase: "Phase 3/5",
      portal: "Staff Halls & Timetables",
      title: "Hall Slot Create -> Reserve -> Conflict Block -> Release -> Delete",
      role: "ADMIN / INSTRUCTOR",
      expected: "Available slot can be reserved once; second reservation on occupied slot is rejected; release restores AVAILABLE; delete removes slot",
    },
    async () => {
      const create = await admin.req("/api/halls", {
        method: "POST",
        body: {
          hallName: `QA Lab ${runTag}`,
          dayOfWeek: "Wednesday",
          timeSlot: "02:00 PM - 04:00 PM",
          capacity: 40,
        },
      });
      const slotId = String((create.json?.slot as Record<string, unknown>)?.id || "");

      const reserve1 = await instructor.req("/api/halls", {
        method: "PATCH",
        body: { slotId, action: "BOOK", trackId: webTrackId },
      });
      // Attempt double booking on already booked slot
      const reserveConflict = await admin.req("/api/halls", {
        method: "PATCH",
        body: { slotId, action: "BOOK", trackId: aiTrackId },
      });
      const release = await admin.req("/api/halls", {
        method: "PATCH",
        body: { slotId, action: "RELEASE" },
      });
      const del = await admin.req(`/api/halls?id=${encodeURIComponent(slotId)}`, {
        method: "DELETE",
      });

      const ok =
        (create.status === 200 || create.status === 201) &&
        reserve1.status === 200 &&
        reserveConflict.status >= 400 &&
        release.status === 200 &&
        del.status === 200;

      return {
        pass: ok,
        actual: `create=${create.status}, book1=${reserve1.status}, conflict=${reserveConflict.status}, release=${release.status}, del=${del.status}`,
        evidence: `slotId=${slotId}`,
      };
    }
  );

  // ------------------------------------------------------------------
  // 3. RBAC & SECURITY MATRIX TESTS (TC-RBAC-01 .. TC-RBAC-04)
  // ------------------------------------------------------------------
  await runTest(
    {
      id: "TC-RBAC-01",
      phase: "Phase 6",
      portal: "Edge Middleware",
      title: "Unauthenticated access to ALL protected pages (including /settings) redirects 307 to /login",
      role: "UNAUTH",
      expected: "Every protected page including /settings returns 307 -> /login",
    },
    async () => {
      const pages = [
        "/dashboard",
        "/admin/students",
        "/admin/teams",
        "/admin/tracks",
        "/admin/leadership",
        "/attendance",
        "/sessions",
        "/tasks",
        "/halls",
        "/certificates",
        "/leaderboard",
        "/report",
        "/settings",
      ];
      const failures: string[] = [];
      for (const p of pages) {
        const res = await unauth.req(p);
        const loc = res.headers.get("location") || "";
        if (!((res.status === 307 || res.status === 302) && loc.includes("/login"))) {
          failures.push(`${p}=>${res.status}(${loc || "no-redirect"})`);
        }
      }
      return {
        pass: failures.length === 0,
        actual: failures.length === 0 ? `All ${pages.length} protected pages redirected 307 -> /login` : `Failures: ${failures.join(", ")}`,
        evidence: `tested=${pages.length}`,
      };
    }
  );

  await runTest(
    {
      id: "TC-RBAC-02",
      phase: "Phase 6",
      portal: "Backend APIs",
      title: "Vertical Privilege Escalation Matrix (STUDENT, INSTRUCTOR, VICE_CHAIR, CHAIR_PERSON blocked from higher endpoints)",
      role: "MULTI-ROLE",
      expected: "Every unauthorized write/admin endpoint returns 403",
    },
    async () => {
      const checks: Array<{ label: string; status: number; expect: number }> = [];

      const run = async (label: string, client: SessionClient, url: string, method: string, body?: unknown, expect = 403) => {
        const res = await client.req(url, { method, body });
        checks.push({ label, status: res.status, expect });
      };

      await run("STUDENT -> POST /api/tracks", student1, "/api/tracks", "POST", { name: "Hack" });
      await run("STUDENT -> POST /api/leadership", student1, "/api/leadership", "POST", { name: "Hack", roleTitle: "CEO" });
      await run("STUDENT -> POST /api/certificates", student1, "/api/certificates", "POST", { studentId: "x", trackId: webTrackId });
      await run("STUDENT -> POST /api/announcements", student1, "/api/announcements", "POST", { title: "x", content: "y" });
      await run("STUDENT -> POST /api/admin/scoring", student1, "/api/admin/scoring", "POST", { attendancePoints: 999 });
      await run("INSTRUCTOR -> POST /api/tracks", instructor, "/api/tracks", "POST", { name: "Hack" });
      await run("INSTRUCTOR -> POST /api/certificates", instructor, "/api/certificates", "POST", { studentId: "x", trackId: webTrackId });
      await run("INSTRUCTOR -> POST /api/admin/scoring", instructor, "/api/admin/scoring", "POST", { attendancePoints: 999 });
      await run("VICE_CHAIR -> POST /api/certificates", viceChair, "/api/certificates", "POST", { studentId: "x", trackId: webTrackId });
      await run("CHAIR -> POST /api/tracks", chair, "/api/tracks", "POST", { name: "Hack" });
      await run("CHAIR -> POST /api/leadership", chair, "/api/leadership", "POST", { name: "Hack", roleTitle: "CEO" });
      await run("CHAIR -> POST /api/admin/supervisor-info", chair, "/api/admin/supervisor-info", "POST", { name: "Hack" });
      await run("UNAUTH -> GET /api/admin/scoring", unauth, "/api/admin/scoring", "GET", undefined, 401);
      await run("UNAUTH -> GET /api/halls", unauth, "/api/halls", "GET", undefined, 401);

      const failed = checks.filter((c) => c.status !== c.expect);
      return {
        pass: failed.length === 0,
        actual:
          failed.length === 0
            ? `All ${checks.length} RBAC denials enforced`
            : `Failed: ${failed.map((f) => `${f.label} got ${f.status} expected ${f.expect}`).join("; ")}`,
        evidence: `totalChecks=${checks.length}`,
      };
    }
  );

  await runTest(
    {
      id: "TC-RBAC-03",
      phase: "Phase 6",
      portal: "Horizontal Isolation",
      title: "IDOR & Track Scope Isolation (Student 1 cannot read Student 2 report; Web Instructor cannot modify AI track)",
      role: "STUDENT / INSTRUCTOR",
      expected: "Cross-student report & cross-track task creation return 403",
    },
    async () => {
      const stu2Id = String((student2.user as Record<string, unknown>)?.id || "");
      const stuIdor = await student1.req(`/api/reports/student/${stu2Id}`);
      const instCrossTrack = await instructor.req("/api/tasks", {
        method: "POST",
        body: {
          trackId: aiTrackId,
          title: "Unauthorized AI Task",
          description: "Should be blocked",
          maxScore: 100,
          deadline: new Date(Date.now() + 86400_000).toISOString(),
        },
      });
      return {
        pass: stuIdor.status === 403 && instCrossTrack.status === 403,
        actual: `studentIDOR=${stuIdor.status}, instructorCrossTrack=${instCrossTrack.status}`,
        evidence: `targetStudent=${stu2Id}, targetTrack=${aiTrackId}`,
      };
    }
  );

  await runTest(
    {
      id: "TC-RBAC-04",
      phase: "Phase 6",
      portal: "Edge CSRF Protection",
      title: "Cross-Origin state-changing API request blocked with 403",
      role: "ADMIN (Forged Origin)",
      expected: "POST with foreign Origin header returns 403 Forbidden",
    },
    async () => {
      const csrf = await admin.req("/api/announcements", {
        method: "POST",
        headers: { Origin: "https://evil-attacker.example" },
        body: { title: "CSRF", content: "Blocked" },
      });
      return {
        pass: csrf.status === 403,
        actual: `HTTP ${csrf.status}: ${csrf.json?.error || ""}`,
        evidence: "Origin: https://evil-attacker.example",
      };
    }
  );

  // ------------------------------------------------------------------
  // 4. EDGE CASES & VALIDATION (TC-EDGE-01)
  // ------------------------------------------------------------------
  await runTest(
    {
      id: "TC-EDGE-01",
      phase: "Phase 7",
      portal: "Forms & APIs",
      title: "XSS/javascript: URL rejection on Leadership, Supervisor, and empty required field validation",
      role: "ADMIN",
      expected: "javascript: URLs and empty payloads return 400 Bad Request",
    },
    async () => {
      const badLeader = await admin.req("/api/leadership", {
        method: "POST",
        body: { name: "XSS", roleTitle: "Test", contactLink: "javascript:alert(1)" },
      });
      const badSup = await admin.req("/api/admin/supervisor-info", {
        method: "POST",
        body: { name: "XSS", linkedin: "javascript:alert(1)" },
      });
      const emptyTrack = await admin.req("/api/tracks", {
        method: "POST",
        body: { name: "   " },
      });
      const emptyTask = await admin.req("/api/tasks", {
        method: "POST",
        body: { trackId: webTrackId, title: "" },
      });
      return {
        pass:
          badLeader.status === 400 &&
          badSup.status === 400 &&
          emptyTrack.status === 400 &&
          emptyTask.status === 400,
        actual: `badLeader=${badLeader.status}, badSup=${badSup.status}, emptyTrack=${emptyTrack.status}, emptyTask=${emptyTask.status}`,
        evidence: "All malicious/empty inputs tested",
      };
    }
  );

  // Save JSON & HTML reports
  const passed = results.filter((r) => r.status === "PASS").length;
  const failed = results.filter((r) => r.status === "FAIL").length;
  const qaDir = path.join(process.cwd(), "QA");
  fs.mkdirSync(qaDir, { recursive: true });
  fs.writeFileSync(
    path.join(qaDir, "qa-api-results.json"),
    JSON.stringify({ timestamp: new Date().toISOString(), baseUrl: BASE_URL, passed, failed, total: results.length, results }, null, 2)
  );

  const htmlRows = results
    .map(
      (r) => `<tr>
      <td><code>${r.id}</code></td>
      <td>${r.phase}</td>
      <td>${r.portal}</td>
      <td>${r.title}</td>
      <td><span class="badge ${r.status.toLowerCase()}">${r.status}</span></td>
      <td>${r.actual}</td>
      <td>${r.durationMs}ms</td>
    </tr>`
    )
    .join("\n");

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>EELU Aswan QA Automation Report</title>
<style>
body{font-family:system-ui,sans-serif;background:#061321;color:#f3f6fa;margin:0;padding:32px}
h1{margin:0 0 8px;color:#ffbe38}
.meta{color:#94a3b8;margin-bottom:24px}
table{width:100%;border-collapse:collapse;background:#0b1e34;border-radius:12px;overflow:hidden}
th,td{padding:12px 14px;border-bottom:1px solid #1e3a5f;text-align:left;font-size:13px}
th{background:#091829;color:#ffbe38;text-transform:uppercase;font-size:11px;letter-spacing:1px}
.badge{padding:3px 8px;border-radius:999px;font-weight:700;font-size:11px}
.pass{background:#065f46;color:#a7f3d0}.fail{background:#7f1d1d;color:#fecaca}
</style></head><body>
<h1>EELU Aswan — Automated QA Execution Report</h1>
<p class="meta">Target: ${BASE_URL} · Executed: ${new Date().toISOString()} · Passed: ${passed}/${results.length} · Failed: ${failed}</p>
<table><thead><tr><th>Test ID</th><th>Phase</th><th>Portal</th><th>Scenario</th><th>Status</th><th>Actual Result</th><th>Time</th></tr></thead>
<tbody>${htmlRows}</tbody></table></body></html>`;

  fs.writeFileSync(path.join(qaDir, "qa-report.html"), html);

  console.log(`\n=============================================================`);
  console.log(`  SUITE COMPLETE: ${passed}/${results.length} PASSED, ${failed} FAILED`);
  console.log(`  HTML Report: QA/qa-report.html`);
  console.log(`=============================================================\n`);

  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error("Fatal suite error:", err);
  process.exit(1);
});
