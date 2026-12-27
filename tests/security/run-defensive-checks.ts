/**
 * Defensive Security Regression Checks
 * Strictly defensive verification against isolated local SQLite QA server.
 * Usage:
 *   $env:QA_BASE_URL="http://localhost:3099"
 *   npx tsx tests/security/run-defensive-checks.ts
 */

import { exportToCSV } from "../../src/lib/exportCsv";

const BASE = process.env.QA_BASE_URL || "http://localhost:3099";

type CheckResult = { name: string; pass: boolean; detail: string };
const results: CheckResult[] = [];

function record(name: string, pass: boolean, detail: string) {
  results.push({ name, pass, detail });
  console.log(`${pass ? "PASS" : "FAIL"} | ${name} | ${detail}`);
}

async function login(email: string, password: string) {
  const res = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: BASE },
    body: JSON.stringify({ email, password }),
  });
  const setCookie = res.headers.get("set-cookie") || "";
  const cookiePair = setCookie.split(";")[0] || "";
  return { res, setCookie, cookie: cookiePair };
}

async function testCsvFormulaNeutralization() {
  let capturedCsv = "";
  const origBlob = globalThis.Blob;
  const origCreateObj = URL.createObjectURL;
  const origRevokeObj = URL.revokeObjectURL;
  const origDoc = (globalThis as any).document;

  (globalThis as any).Blob = class FakeBlob {
    constructor(parts: any[]) {
      capturedCsv = parts.join("");
    }
  };
  URL.createObjectURL = () => "blob:test";
  URL.revokeObjectURL = () => {};
  (globalThis as any).document = {
    createElement: () => ({ setAttribute() {}, click() {} }),
    body: { appendChild() {}, removeChild() {} },
  };

  try {
    exportToCSV("sec_test", ["Name", "Formula", "NegNum"], [["=SUM(A1:A2)", "@cmd", -10]]);
    const hasSafeFormula = capturedCsv.includes('"\'=SUM(A1:A2)"') && capturedCsv.includes('"\'@cmd"');
    const keepsNumeric = capturedCsv.includes('"-10"');
    record(
      "SEC-01 CSV Formula Injection Neutralization",
      hasSafeFormula && keepsNumeric,
      `safeFormula=${hasSafeFormula} keepsNumeric=${keepsNumeric}`
    );
  } finally {
    globalThis.Blob = origBlob;
    URL.createObjectURL = origCreateObj;
    URL.revokeObjectURL = origRevokeObj;
    (globalThis as any).document = origDoc;
  }
}

async function main() {
  console.log(`=== Defensive Security Checks against ${BASE} ===`);

  await testCsvFormulaNeutralization();

  // SEC-02: Security headers on homepage
  const homeRes = await fetch(`${BASE}/`);
  const requiredHeaders = [
    "content-security-policy",
    "x-frame-options",
    "strict-transport-security",
    "x-content-type-options",
    "referrer-policy",
    "permissions-policy",
    "cross-origin-opener-policy",
    "cross-origin-resource-policy",
  ];
  const missingHeaders = requiredHeaders.filter((h) => !homeRes.headers.get(h));
  const xPoweredBy = homeRes.headers.get("x-powered-by");
  record(
    "SEC-02 Security Headers & No X-Powered-By",
    homeRes.status === 200 && missingHeaders.length === 0 && !xPoweredBy,
    `status=${homeRes.status} missing=[${missingHeaders.join(",")}] x-powered-by=${xPoweredBy || "none"}`
  );

  // SEC-03: CSRF cross-origin protection
  const csrfRes = await fetch(`${BASE}/api/auth/logout`, {
    method: "POST",
    headers: { Origin: "https://untrusted-origin.example" },
  });
  record("SEC-03 CSRF Origin Mismatch Blocked", csrfRes.status === 403, `status=${csrfRes.status}`);

  // SEC-04: Login cookie flags
  const adminLogin = await login("admin@branch.org", "admin123");
  const lowerCookie = adminLogin.setCookie.toLowerCase();
  const cookieOk =
    adminLogin.res.status === 200 &&
    lowerCookie.includes("branch_session=") &&
    lowerCookie.includes("httponly") &&
    lowerCookie.includes("samesite=lax") &&
    lowerCookie.includes("path=/");
  record(
    "SEC-04 Login Cookie Flags (HttpOnly, SameSite=Lax, Path=/)",
    cookieOk,
    `status=${adminLogin.res.status} flagsOk=${cookieOk}`
  );

  // SEC-05: /api/auth/me omits password & sets private no-store header
  const meRes = await fetch(`${BASE}/api/auth/me`, {
    headers: { Cookie: adminLogin.cookie },
  });
  const meJson = await meRes.json();
  const meCache = meRes.headers.get("cache-control") || "";
  record(
    "SEC-05 Auth Me Omits Password & Private No-Store",
    meRes.status === 200 && !("password" in (meJson.user || {})) && meCache.includes("no-store"),
    `status=${meRes.status} hasPwd=${"password" in (meJson.user || {})} cache=${meCache}`
  );

  // SEC-06: Login Student & Instructor for RBAC/Privacy checks
  const studentLogin = await login("ahmed@student.com", "student123");
  const instructorLogin = await login("web.head@branch.org", "head123");
  record(
    "SEC-06 Seeded Student & Instructor Sessions",
    studentLogin.res.status === 200 && instructorLogin.res.status === 200,
    `student=${studentLogin.res.status} instructor=${instructorLogin.res.status}`
  );

  // SEC-07: Private cache-control & redaction on /api/admin/pending-students
  const psAdminRes = await fetch(`${BASE}/api/admin/pending-students?page=1&limit=5`, {
    headers: { Cookie: adminLogin.cookie },
  });
  const psCache = psAdminRes.headers.get("cache-control") || "";
  const psInstRes = await fetch(`${BASE}/api/admin/pending-students?page=1&limit=5`, {
    headers: { Cookie: instructorLogin.cookie },
  });
  const psInstJson = await psInstRes.json();
  const instPhonesAllNull = (psInstJson.students || []).every((s: any) => s.phone === null);
  const psStuRes = await fetch(`${BASE}/api/admin/pending-students`, {
    headers: { Cookie: studentLogin.cookie },
  });
  record(
    "SEC-07 Pending Students Privacy & Cache Header",
    psAdminRes.status === 200 && psCache.includes("no-store") && instPhonesAllNull && psStuRes.status === 403,
    `admin=${psAdminRes.status} cache=${psCache} instMasked=${instPhonesAllNull} student=${psStuRes.status}`
  );

  // SEC-08: /api/admin/instructor-evaluations cache & student block
  const evAdminRes = await fetch(`${BASE}/api/admin/instructor-evaluations`, {
    headers: { Cookie: adminLogin.cookie },
  });
  const evCache = evAdminRes.headers.get("cache-control") || "";
  const evStuRes = await fetch(`${BASE}/api/admin/instructor-evaluations`, {
    headers: { Cookie: studentLogin.cookie },
  });
  record(
    "SEC-08 Instructor Evaluations RBAC & Cache Header",
    evAdminRes.status === 200 && evCache.includes("no-store") && evStuRes.status === 403,
    `admin=${evAdminRes.status} cache=${evCache} student=${evStuRes.status}`
  );

  // SEC-09: /api/reports/track cache & student block
  const repAdminRes = await fetch(`${BASE}/api/reports/track?trackId=ALL`, {
    headers: { Cookie: adminLogin.cookie },
  });
  const repCache = repAdminRes.headers.get("cache-control") || "";
  const repStuRes = await fetch(`${BASE}/api/reports/track?trackId=ALL`, {
    headers: { Cookie: studentLogin.cookie },
  });
  record(
    "SEC-09 Track Report RBAC & Cache Header",
    repAdminRes.status === 200 && repCache.includes("no-store") && repStuRes.status === 403,
    `admin=${repAdminRes.status} cache=${repCache} student=${repStuRes.status}`
  );

  // SEC-10: Edge Middleware protects /settings and /admin
  const unauthSettings = await fetch(`${BASE}/settings`, { redirect: "manual" });
  const studentSettings = await fetch(`${BASE}/settings`, {
    headers: { Cookie: studentLogin.cookie },
    redirect: "manual",
  });
  const adminSettings = await fetch(`${BASE}/settings`, {
    headers: { Cookie: adminLogin.cookie },
    redirect: "manual",
  });
  record(
    "SEC-10 Edge Middleware /settings Protection",
    [302, 307].includes(unauthSettings.status) &&
      (unauthSettings.headers.get("location") || "").includes("/login") &&
      [302, 307].includes(studentSettings.status) &&
      (studentSettings.headers.get("location") || "").includes("/dashboard") &&
      adminSettings.status === 200,
    `unauth=${unauthSettings.status} student=${studentSettings.status} admin=${adminSettings.status}`
  );

  // SEC-11: Submissions rejects non-HTTP protocols
  const badSubRes = await fetch(`${BASE}/api/submissions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: studentLogin.cookie, Origin: BASE },
    body: JSON.stringify({ taskId: "nonexistent", solutionLink: "ftp://example.com/file.pdf" }),
  });
  const jsSubRes = await fetch(`${BASE}/api/submissions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: studentLogin.cookie, Origin: BASE },
    body: JSON.stringify({ taskId: "nonexistent", solutionLink: "javascript:void(0)" }),
  });
  record(
    "SEC-11 Submissions Rejects Non-HTTP Protocols",
    badSubRes.status === 400 && jsSubRes.status === 400,
    `ftp=${badSubRes.status} javascript=${jsSubRes.status}`
  );

  // SEC-12: Upload rejects unauth, student, disallowed ext, and PE signature
  const upUnauth = await fetch(`${BASE}/api/upload`, { method: "POST", headers: { Origin: BASE } });
  const upStu = await fetch(`${BASE}/api/upload`, {
    method: "POST",
    headers: { Cookie: studentLogin.cookie, Origin: BASE },
  });
  const fdExe = new FormData();
  fdExe.append("file", new Blob(["hello"], { type: "application/octet-stream" }), "test.exe");
  const upExe = await fetch(`${BASE}/api/upload`, {
    method: "POST",
    headers: { Cookie: adminLogin.cookie, Origin: BASE },
    body: fdExe,
  });
  const fdMz = new FormData();
  fdMz.append("file", new Blob([new Uint8Array([0x4d, 0x5a, 0x90, 0x00])], { type: "application/pdf" }), "fake.pdf");
  const upMz = await fetch(`${BASE}/api/upload`, {
    method: "POST",
    headers: { Cookie: adminLogin.cookie, Origin: BASE },
    body: fdMz,
  });
  record(
    "SEC-12 Upload Auth, Ext Allowlist & PE Signature Block",
    upUnauth.status === 401 && upStu.status === 403 && upExe.status === 400 && upMz.status === 400,
    `unauth=${upUnauth.status} student=${upStu.status} exe=${upExe.status} mzSig=${upMz.status}`
  );

  // SEC-13: Registration rejects invalid trackIds and non-university email
  const regBadUni = await fetch(`${BASE}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: BASE },
    body: JSON.stringify({
      name: "Test User",
      email: "bad.uni@gmail.com",
      password: "Password@123",
      phone: "01000000000",
      college: "IT",
      academicYear: "Year 1",
      universityEmail: "test@gmail.com",
      universityId: "999999",
      trackIds: ["fake-track"],
    }),
  });
  const regBadTrack = await fetch(`${BASE}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: BASE },
    body: JSON.stringify({
      name: "Test User",
      email: "bad.track@gmail.com",
      password: "Password@123",
      phone: "01000000000",
      college: "IT",
      academicYear: "Year 1",
      universityEmail: "999999@eelu.edu.eg",
      universityId: "999999",
      trackIds: ["nonexistent-track-id"],
    }),
  });
  record(
    "SEC-13 Registration Domain & Track Validation",
    regBadUni.status === 400 && regBadTrack.status === 400,
    `badUni=${regBadUni.status} badTrack=${regBadTrack.status}`
  );

  // SEC-14: Certificate verify rejects invalid/short code
  const verifyShort = await fetch(`${BASE}/api/certificates/verify?code=abc`);
  const verifyMissing = await fetch(`${BASE}/api/certificates/verify?code=EELU-ASW-NONEXISTENT-9999`);
  record(
    "SEC-14 Certificate Verify Validation",
    verifyShort.status === 400 && verifyMissing.status === 404,
    `short=${verifyShort.status} missing=${verifyMissing.status}`
  );

  // SEC-15: Logout clears cookie with HttpOnly + SameSite=Lax
  const logoutRes = await fetch(`${BASE}/api/auth/logout`, {
    method: "POST",
    headers: { Origin: BASE, Cookie: adminLogin.cookie },
  });
  const logoutCookie = (logoutRes.headers.get("set-cookie") || "").toLowerCase();
  record(
    "SEC-15 Logout Clears Session Cookie Properly",
    logoutRes.status === 200 &&
      logoutCookie.includes("httponly") &&
      logoutCookie.includes("samesite=lax") &&
      (logoutCookie.includes("max-age=0") || logoutCookie.includes("expires=thu, 01 jan 1970")),
    `status=${logoutRes.status} cookieOk=${logoutCookie.includes("max-age=0")}`
  );

  // Re-login admin after logout for L-03..L-09 verification
  const admin2 = await login("admin@branch.org", "admin123");
  const meStuJson = await (await fetch(`${BASE}/api/auth/me`, { headers: { Cookie: studentLogin.cookie } })).json();
  const meInstJson = await (await fetch(`${BASE}/api/auth/me`, { headers: { Cookie: instructorLogin.cookie } })).json();
  const tracksJson = await (await fetch(`${BASE}/api/tracks`)).json();
  const allTracks: any[] = tracksJson.tracks || [];
  const stuTrackIds: string[] = (meStuJson.user?.enrollments || []).map((e: any) => e.trackId);
  const instTrackId: string = meInstJson.user?.assignedTrackId || "";
  const foreignStuTrack = allTracks.find((t) => !stuTrackIds.includes(t.id));
  const foreignInstTrack = allTracks.find((t) => t.id !== instTrackId);

  // SEC-16 (L-03): Student schedule scoping & foreign track rejection
  const schedAllStuRes = await fetch(`${BASE}/api/admin/schedule`, { headers: { Cookie: studentLogin.cookie } });
  const schedAllStuJson = await schedAllStuRes.json();
  const onlyEnrolledScheds = (schedAllStuJson.schedules || []).every((s: any) => stuTrackIds.includes(s.trackId));
  const schedForeignStuRes = foreignStuTrack
    ? await fetch(`${BASE}/api/admin/schedule?trackId=${foreignStuTrack.id}`, { headers: { Cookie: studentLogin.cookie } })
    : { status: 403 };
  record(
    "SEC-16 (L-03) Student Schedule Scoped to Enrolled Tracks",
    schedAllStuRes.status === 200 && onlyEnrolledScheds && schedForeignStuRes.status === 403,
    `list=${schedAllStuRes.status} onlyEnrolled=${onlyEnrolledScheds} foreign=${schedForeignStuRes.status}`
  );

  // SEC-17 (L-04): Instructor student report forced to assigned track + cache header
  const stuId = meStuJson.user?.id;
  const repInstForeignRes = foreignInstTrack
    ? await fetch(`${BASE}/api/reports/student/${stuId}?trackId=${foreignInstTrack.id}`, {
        headers: { Cookie: instructorLogin.cookie },
      })
    : { status: 403 };
  const repInstRes = await fetch(`${BASE}/api/reports/student/${stuId}`, {
    headers: { Cookie: instructorLogin.cookie },
  });
  const repInstCache = repInstRes.headers.get("cache-control") || "";
  const repInstJson = repInstRes.status === 200 ? await repInstRes.json() : null;
  const instTrackName = meInstJson.user?.assignedTrack?.name || "";
  const instOnlyOwnTracks =
    repInstRes.status === 200 &&
    (repInstJson?.student?.tracks || []).every((n: string) => n === instTrackName) &&
    (repInstJson?.attendanceHistory || []).every((a: any) => a.trackName === instTrackName);
  record(
    "SEC-17 (L-04) Instructor Student Report Scoped & No-Store",
    repInstForeignRes.status === 403 && instOnlyOwnTracks && repInstCache.includes("no-store"),
    `foreign=${repInstForeignRes.status} ownTracksOnly=${instOnlyOwnTracks} cacheOk=${repInstCache.includes("no-store")}`
  );

  // SEC-18 (L-05): Student GET /api/sessions/evaluate on a REAL foreign session returns 403
  let foreignSessionId = "";
  let createdTempSession = false;
  if (foreignStuTrack) {
    const fSessRes = await fetch(`${BASE}/api/sessions?trackId=${foreignStuTrack.id}`, {
      headers: { Cookie: admin2.cookie },
    });
    const fSessJson = await fSessRes.json();
    foreignSessionId = fSessJson.sessions?.[0]?.id || "";
    if (!foreignSessionId) {
      const createRes = await fetch(`${BASE}/api/sessions`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: admin2.cookie, Origin: BASE },
        body: JSON.stringify({
          trackId: foreignStuTrack.id,
          title: "SEC-18 Temp Session",
          date: "2026-12-30",
          time: "18:00",
          location: "Room 1",
        }),
      });
      if (createRes.status === 200 || createRes.status === 201) {
        const createdJson = await createRes.json();
        foreignSessionId = createdJson.session?.id || "";
        createdTempSession = Boolean(foreignSessionId);
      }
    }
  }
  const evalForeignRes = foreignSessionId
    ? await fetch(`${BASE}/api/sessions/evaluate?sessionId=${foreignSessionId}`, {
        headers: { Cookie: studentLogin.cookie },
      })
    : { status: 0 };
  if (createdTempSession && foreignSessionId) {
    await fetch(`${BASE}/api/sessions/${foreignSessionId}`, {
      method: "DELETE",
      headers: { Cookie: admin2.cookie, Origin: BASE },
    });
  }
  record(
    "SEC-18 (L-05) Student Evaluate GET Foreign Session Blocked",
    Boolean(foreignSessionId) && evalForeignRes.status === 403,
    `status=${evalForeignRes.status} realForeignSession=${Boolean(foreignSessionId)}`
  );

  // SEC-19 (L-06): Leaderboard peer masking for student & instructor contact masking
  const lbTrackId = stuTrackIds[0] || instTrackId;
  const lbStuRes = await fetch(`${BASE}/api/leaderboard?trackId=${lbTrackId}`, {
    headers: { Cookie: studentLogin.cookie },
  });
  const lbStuJson = await lbStuRes.json();
  const peers = (lbStuJson.leaderboard || []).filter((r: any) => r.id !== stuId);
  const peersMaskedOk = peers.every(
    (p: any) => p.phone === null && p.attendanceRate === 0 && Array.isArray(p.bonusList) && p.bonusList.length === 0
  );
  const lbInstRes = await fetch(`${BASE}/api/leaderboard?trackId=${instTrackId}`, {
    headers: { Cookie: instructorLogin.cookie },
  });
  const lbInstJson = await lbInstRes.json();
  const instPhonesMasked = (lbInstJson.leaderboard || []).every((r: any) => r.phone === null);
  record(
    "SEC-19 (L-06) Leaderboard Peer & Instructor Contact Masking",
    lbStuRes.status === 200 && peersMaskedOk && lbInstRes.status === 200 && instPhonesMasked,
    `peers=${peers.length} peersMaskedOk=${peersMaskedOk} instPhonesMasked=${instPhonesMasked}`
  );

  // SEC-20 (L-07): Registration hides explicit account existence oracle
  const regDupRes = await fetch(`${BASE}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: BASE },
    body: JSON.stringify({
      name: "Duplicate Check",
      email: "ahmed@student.com",
      password: "Password@123",
      phone: "01000000000",
      college: "IT",
      academicYear: "Year 1",
      universityEmail: "123456@eelu.edu.eg",
      universityId: "123456",
      trackIds: [lbTrackId],
    }),
  });
  const regDupJson = await regDupRes.json();
  const noOracle =
    regDupRes.status === 400 && !String(regDupJson.error || "").toLowerCase().includes("already registered");
  record(
    "SEC-20 (L-07) Registration Neutral Duplicate Email Message",
    noOracle,
    `status=${regDupRes.status} noOracle=${noOracle}`
  );

  // SEC-21 (AC-30): Attendance POST rejects non-enrolled/fake studentId
  const ownSessRes = await fetch(`${BASE}/api/sessions?trackId=${instTrackId}`, {
    headers: { Cookie: instructorLogin.cookie },
  });
  const ownSessJson = await ownSessRes.json();
  const ownSessId = ownSessJson.sessions?.[0]?.id || "";
  const badAttRes = ownSessId
    ? await fetch(`${BASE}/api/attendance`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: instructorLogin.cookie, Origin: BASE },
        body: JSON.stringify({
          sessionId: ownSessId,
          records: [{ studentId: "nonexistent-student-id", status: "PRESENT" }],
        }),
      })
    : { status: 400 };
  record(
    "SEC-21 (AC-30) Attendance POST Rejects Non-Enrolled Student",
    badAttRes.status === 400,
    `status=${badAttRes.status} sessionFound=${Boolean(ownSessId)}`
  );

  // SEC-22 (L-09): Student DELETE /api/sessions/<id> returns 403 (never 500) & invalid status returns 400
  const delSessStuRes = await fetch(`${BASE}/api/sessions/${ownSessId || "any-id"}`, {
    method: "DELETE",
    headers: { Cookie: studentLogin.cookie, Origin: BASE },
  });
  const badStatusRes = await fetch(`${BASE}/api/admin/pending-students?status=INVALID_STATUS`, {
    headers: { Cookie: admin2.cookie },
  });
  record(
    "SEC-22 (L-09) Session DELETE 403 & Pending Status Allowlist",
    delSessStuRes.status === 403 && badStatusRes.status === 400,
    `delSessStu=${delSessStuRes.status} badStatus=${badStatusRes.status}`
  );

  const passed = results.filter((r) => r.pass).length;
  const failed = results.length - passed;
  console.log(`\nSUMMARY: ${passed}/${results.length} PASS, ${failed} FAIL`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error("Defensive test runner error:", err);
  process.exit(1);
});
