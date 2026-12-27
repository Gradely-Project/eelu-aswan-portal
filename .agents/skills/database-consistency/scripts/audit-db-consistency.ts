/**
 * Read-Only Database Consistency Auditor for EELU Aswan Portal.
 * Inspects relational invariants, enum validity, score bounds, and SystemSetting sidecar keys.
 * NEVER modifies any database record.
 *
 * Usage:
 *   npx tsx .agents/skills/database-consistency/scripts/audit-db-consistency.ts
 */

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const VALID_ROLES = new Set(["ADMIN", "CHAIR_PERSON", "VICE_CHAIR", "INSTRUCTOR", "STUDENT"]);
const VALID_STATUSES = new Set(["PENDING", "APPROVED", "SUSPENDED", "REJECTED"]);
const VALID_ATT_STATUSES = new Set(["PRESENT", "LATE", "EXCUSED", "ABSENT"]);

async function main() {
  console.log("\n[database-consistency] Starting read-only Prisma integrity audit...\n");
  let issues = 0;

  const users = await prisma.user.findMany({ select: { id: true, role: true, status: true, assignedTrackId: true } });
  const tracks = await prisma.track.findMany({ select: { id: true, name: true } });
  const certs = await prisma.certificate.findMany({ select: { id: true, studentId: true, trackId: true } });
  const leaders = await prisma.branchLeader.findMany({ select: { id: true } });
  const submissions = await prisma.taskSubmission.findMany({
    select: { id: true, score: true, task: { select: { maxScore: true } } },
  });
  const attendance = await prisma.attendanceRecord.findMany({ select: { id: true, status: true } });
  const settings = await prisma.systemSetting.findMany();

  const userIds = new Set(users.map((u) => u.id));
  const trackIds = new Set(tracks.map((t) => t.id));
  const certIds = new Set(certs.map((c) => c.id));
  const leaderIds = new Set(leaders.map((l) => l.id));

  // 1. User enum & track reference checks
  const badRoles = users.filter((u) => !VALID_ROLES.has(u.role));
  const badStatuses = users.filter((u) => !VALID_STATUSES.has(u.status));
  const danglingInstructorTrack = users.filter(
    (u) => u.assignedTrackId && !trackIds.has(u.assignedTrackId)
  );
  console.log(`  Users (${users.length}): badRoles=${badRoles.length}, badStatuses=${badStatuses.length}, danglingTracks=${danglingInstructorTrack.length}`);
  issues += badRoles.length + badStatuses.length + danglingInstructorTrack.length;

  // 2. Attendance status validity
  const badAtt = attendance.filter((a) => !VALID_ATT_STATUSES.has(a.status));
  console.log(`  AttendanceRecords (${attendance.length}): invalidStatuses=${badAtt.length}`);
  issues += badAtt.length;

  // 3. TaskSubmission score bounds
  const outOfBoundsScores = submissions.filter(
    (s) => s.score !== null && (s.score < 0 || s.score > s.task.maxScore)
  );
  console.log(`  TaskSubmissions (${submissions.length}): outOfBoundsScores=${outOfBoundsScores.length}`);
  issues += outOfBoundsScores.length;

  // 4. Certificate soft references
  const orphanCertUsers = certs.filter((c) => !userIds.has(c.studentId));
  const orphanCertTracks = certs.filter((c) => !trackIds.has(c.trackId));
  console.log(`  Certificates (${certs.length}): missingStudent=${orphanCertUsers.length}, missingTrack=${orphanCertTracks.length}`);
  issues += orphanCertUsers.length + orphanCertTracks.length;

  // 5. SystemSetting JSON validity & orphan sidecars
  let malformedJson = 0;
  let orphanSidecars = 0;
  for (const row of settings) {
    if (row.key.startsWith("cert_sig_asset:") || row.key === "leadership_seeded") {
      continue;
    }
    try {
      JSON.parse(row.value);
    } catch {
      malformedJson++;
      console.log(`    [WARN] Malformed JSON in SystemSetting key="${row.key}"`);
    }
    if (row.key.startsWith("cert_meta:") && !certIds.has(row.key.slice("cert_meta:".length))) {
      orphanSidecars++;
    }
    if (row.key.startsWith("leader_meta:") && !leaderIds.has(row.key.slice("leader_meta:".length))) {
      orphanSidecars++;
    }
    if (row.key.startsWith("track_meta:") && !trackIds.has(row.key.slice("track_meta:".length))) {
      orphanSidecars++;
    }
  }
  console.log(`  SystemSettings (${settings.length}): malformedJson=${malformedJson}, orphanSidecars=${orphanSidecars}`);
  issues += malformedJson + orphanSidecars;

  console.log(`\nAudit complete. Total integrity issues found: ${issues}\n`);
  await prisma.$disconnect();
  process.exit(issues > 0 ? 1 : 0);
}

main().catch(async (err) => {
  console.error("Audit failed:", err);
  await prisma.$disconnect();
  process.exit(1);
});
