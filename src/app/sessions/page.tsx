"use client";

import { useEffect, useState } from "react";
import TopNav from "@/components/TopNav";
import {
  fetchMeCached,
  fetchTracksSummaryCached,
  fetchWithRetry,
  getCachedUserSync,
} from "@/lib/clientCache";
import PortalBanner from "@/components/PortalBanner";
import Link from "next/link";
import {
  Calendar,
  Clock,
  MapPin,
  ExternalLink,
  Plus,
  Users,
  Trash2,
  AlertCircle,
  FolderOpen,
  CheckCircle2,
  Star,
  FileText,
  Video,
  Code,
  Database,
  Layers,
  Download,
  X,
  UploadCloud,
  Search,
  BookOpen,
} from "lucide-react";

interface MaterialItem {
  title: string;
  url: string;
  type?: "slides" | "video" | "code" | "dataset" | "folder" | "exercises" | "other";
  size?: string;
}

interface InstructorMember {
  id: string;
  name: string;
  trackTeamRole: string | null;
  image?: string | null;
}

const getInitials = (name: string) => {
  const parts = (name || "IN").trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  return (name || "IN").slice(0, 2).toUpperCase();
};

const parseCriteriaFromFeedback = (raw?: string | null) => {
  if (!raw) {
    return { interaction: null as number | null, examples: null as number | null, questions: null as number | null, comment: "" };
  }
  const match = raw.match(/^\[Clarity:\s*(\d)\/5\s*\|\s*Interaction:\s*(\d)\/5\s*\|\s*Examples:\s*(\d)\/5\s*\|\s*Q&A:\s*(\d)\/5\]\s*\n?/i);
  if (!match) {
    return { interaction: null, examples: null, questions: null, comment: raw };
  }
  return {
    interaction: Number(match[2]),
    examples: Number(match[3]),
    questions: Number(match[4]),
    comment: raw.slice(match[0].length).trim(),
  };
};

const encodeCriteriaFeedback = (
  clarity: number,
  interaction: number,
  examples: number,
  questions: number,
  comment: string
) => {
  const header = `[Clarity: ${clarity}/5 | Interaction: ${interaction}/5 | Examples: ${examples}/5 | Q&A: ${questions}/5]`;
  const trimmed = comment.trim().slice(0, 900);
  return trimmed ? `${header}\n${trimmed}` : header;
};

const formatShortDate = (rawDate: string) => {
  const d = new Date(rawDate);
  if (isNaN(d.getTime())) return rawDate;
  return d.toLocaleDateString("en-US", { month: "short", day: "2-digit" });
};

const formatLongDate = (rawDate: string) => {
  const d = new Date(rawDate);
  if (isNaN(d.getTime())) return rawDate;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
};

const getHostOrFormatLabel = (url: string) => {
  try {
    const u = new URL(url);
    if (u.hostname.includes("drive.google.com")) return "Google Drive";
    if (u.hostname.includes("github.com")) return "GitHub";
    if (u.hostname.includes("youtu")) return "YouTube";
    const extMatch = u.pathname.match(/\.([a-zA-Z0-9]{2,5})$/);
    if (extMatch) return extMatch[1].toUpperCase();
    return u.hostname.replace(/^www\./, "");
  } catch {
    return "Resource";
  }
};

function MaterialVisualPreview({ type, title }: { type: string; title: string }) {
  const t = type.toLowerCase();
  const low = title.toLowerCase();

  if (t === "video" || low.includes("recording") || low.includes("video")) {
    return (
      <div className="w-full h-full relative flex items-center justify-center bg-gradient-to-br from-[#0e2a4a] via-[#091c34] to-[#061321] overflow-hidden select-none">
        <div className="absolute inset-0 opacity-25" style={{ backgroundImage: "radial-gradient(circle at 75% 25%, #38bdf8, transparent 55%)" }} />
        <svg viewBox="0 0 280 150" className="w-full h-full opacity-90" aria-hidden="true">
          <rect x="18" y="18" width="244" height="114" rx="8" fill="#0d2440" stroke="#284b73" strokeWidth="1.5" />
          <rect x="34" y="34" width="96" height="8" rx="4" fill="#38bdf8" fillOpacity="0.45" />
          <rect x="34" y="50" width="64" height="6" rx="3" fill="#94a3b8" fillOpacity="0.3" />
          <rect x="164" y="34" width="82" height="52" rx="6" fill="#133357" stroke="#38bdf8" strokeOpacity="0.35" />
          <rect x="174" y="52" width="38" height="20" rx="3" fill="#ffbe38" fillOpacity="0.8" />
          <rect x="34" y="106" width="212" height="4" rx="2" fill="#1e3a5f" />
          <rect x="34" y="106" width="84" height="4" rx="2" fill="#ffbe38" />
        </svg>
        <div className="absolute w-12 h-12 rounded-full bg-black/55 border-2 border-white/85 flex items-center justify-center text-white shadow-lg">
          <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current ml-0.5"><polygon points="6,4 20,12 6,20" /></svg>
        </div>
      </div>
    );
  }

  if (t === "code" || low.includes("code") || low.includes("starter") || low.includes("github")) {
    return (
      <div className="w-full h-full bg-[#09182b] p-3.5 flex flex-col justify-between font-mono text-[10.5px] leading-relaxed select-none overflow-hidden">
        <div className="flex items-center gap-2 pb-2 border-b border-[#1c3554]">
          <span className="w-2.5 h-2.5 rounded-full bg-[#ef4444]" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#ffbe38]" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#22c55e]" />
          <span className="ml-2 px-2 py-0.5 rounded bg-[#132944] text-[9.5px] text-[#9ec5eb] truncate">
            starter-code
          </span>
        </div>
        <div className="space-y-1 pt-1 text-left">
          <p className="text-[#ffbe38]"><span className="text-[#4a6a8c] mr-2">1</span>.container <span className="text-slate-300">{"{"}</span></p>
          <p className="text-[#7dd3fc] pl-4"><span className="text-[#4a6a8c] mr-2">2</span>display: <span className="text-emerald-300">flex</span>;</p>
          <p className="text-[#7dd3fc] pl-4"><span className="text-[#4a6a8c] mr-2">3</span>gap: <span className="text-amber-200">1.5rem</span>;</p>
          <p className="text-slate-300"><span className="text-[#4a6a8c] mr-2">4</span>{"}"}</p>
          <p className="text-[#ffbe38]"><span className="text-[#4a6a8c] mr-2">5</span>.grid <span className="text-slate-300">{"{ display: grid; }"}</span></p>
        </div>
      </div>
    );
  }

  if (t === "exercises" || low.includes("exercise") || low.includes("practice") || low.includes("sheet")) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-[#1d2e44] to-[#0f1f33] p-3.5 flex items-center justify-center select-none overflow-hidden">
        <div className="w-full h-full rounded-lg bg-[#f3ead8] text-[#1e293b] p-3 shadow-inner flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-[#d6c9ae] pb-1.5">
            <span className="text-[11px] font-bold tracking-tight text-[#0f172a] truncate">Practice Sheet</span>
            <span className="w-2 h-2 rounded-full bg-[#d99b1e]" />
          </div>
          <div className="grid grid-cols-2 gap-2 flex-1 pt-2">
            <div className="border border-[#1e293b]/55 rounded-sm p-1.5 flex items-center justify-center">
              <div className="w-full h-full border border-dashed border-[#1e293b]/35" />
            </div>
            <div className="grid grid-rows-2 gap-1.5">
              <div className="border border-[#1e293b]/55 rounded-sm bg-[#e5d8bc]/60" />
              <div className="border border-[#1e293b]/55 rounded-sm" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (t === "dataset" || low.includes("data")) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-[#0b2738] to-[#061321] p-4 flex flex-col justify-center gap-2 select-none">
        <div className="grid grid-cols-4 gap-1.5">
          {[1, 2, 3, 4].map((c) => (
            <div key={c} className="h-3 rounded bg-[#2dd4bf]/30 border border-[#2dd4bf]/40" />
          ))}
        </div>
        {[0, 1, 2].map((r) => (
          <div key={r} className="grid grid-cols-4 gap-1.5">
            {[0, 1, 2, 3].map((c) => (
              <div key={c} className="h-4 rounded bg-[#132e47] border border-[#203c58]" />
            ))}
          </div>
        ))}
      </div>
    );
  }

  if (t === "folder" || low.includes("folder") || low.includes("drive")) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-[#0d2744] to-[#061321] flex items-center justify-center select-none">
        <svg viewBox="0 0 120 90" className="w-24 h-20" aria-hidden="true">
          <path d="M12 24C12 19.6 15.6 16 20 16H44L52 24H100C104.4 24 108 27.6 108 32V68C108 72.4 104.4 76 100 76H20C15.6 76 12 72.4 12 68V24Z" fill="#133357" stroke="#38bdf8" strokeWidth="2.5" />
          <path d="M24 44H96M24 56H74" stroke="#ffbe38" strokeWidth="3" strokeLinecap="round" />
        </svg>
      </div>
    );
  }

  // Default Slides / PDF Blueprint Wireframe (Matches Card 1 in Reference)
  return (
    <div className="w-full h-full bg-[#081a30] p-3.5 flex items-center justify-center relative overflow-hidden select-none">
      <div
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "linear-gradient(#5694d6 1px, transparent 1px), linear-gradient(90deg, #5694d6 1px, transparent 1px)",
          backgroundSize: "18px 18px",
        }}
      />
      <svg viewBox="0 0 240 130" className="relative z-10 w-full h-full" aria-hidden="true">
        <rect x="16" y="14" width="150" height="22" rx="4" fill="#102a49" stroke="#9ec5eb" strokeWidth="1.5" />
        <rect x="16" y="44" width="46" height="44" rx="4" fill="#102a49" stroke="#9ec5eb" strokeWidth="1.5" />
        <rect x="68" y="44" width="46" height="44" rx="4" fill="#ffbe38" />
        <rect x="120" y="44" width="46" height="44" rx="4" fill="#102a49" stroke="#9ec5eb" strokeWidth="1.5" />
        <rect x="16" y="96" width="150" height="20" rx="4" fill="#102a49" stroke="#9ec5eb" strokeWidth="1.5" />
        <rect x="180" y="34" width="44" height="6" rx="3" fill="#e2e8f0" fillOpacity="0.85" />
        <rect x="180" y="46" width="32" height="6" rx="3" fill="#9ec5eb" fillOpacity="0.6" />
        <rect x="180" y="66" width="24" height="3" rx="1.5" fill="#ffbe38" />
      </svg>
    </div>
  );
}

interface Session {
  id: string;
  trackId: string;
  title: string;
  description: string | null;
  date: string;
  time: string | null;
  location: string | null;
  materials: string | null;
  checkInCode: string | null;
  track?: {
    id: string;
    name: string;
    instructors?: InstructorMember[];
  };
  _count: {
    attendance: number;
  };
}

interface Track {
  id: string;
  name: string;
}

interface UserData {
  id: string;
  name: string;
  role: string;
  trackTeamRole?: string | null;
  assignedTrackId?: string | null;
  assignedTrack?: { id: string; name: string } | null;
  enrollments?: Array<{ track: { id: string; name: string } }>;
}

export default function SessionsPage() {
  const [user, setUser] = useState<UserData | null>(() => getCachedUserSync());
  const [authReady, setAuthReady] = useState(false);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [selectedTrackId, setSelectedTrackId] = useState<string>(() => {
    const cached = getCachedUserSync();
    return cached?.role === "INSTRUCTOR" && cached.assignedTrackId ? cached.assignedTrackId : "ALL";
  });
  const [sessions, setSessions] = useState<Session[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Filter & Search
  const [searchQuery, setSearchQuery] = useState("");
  const [materialSearch, setMaterialSearch] = useState("");
  const [materialFilter, setMaterialFilter] = useState<string>("ALL");
  const [activeTab, setActiveTab] = useState<"materials" | "notes" | "evaluations">("materials");

  // Add Session Modal (Create Session from Scratch)
  const [showAddModal, setShowAddModal] = useState(false);
  const [sessionTitle, setSessionTitle] = useState("");
  const [sessionDesc, setSessionDesc] = useState("");
  const [sessionDate, setSessionDate] = useState("");
  const [sessionTime, setSessionTime] = useState("");
  const [sessionLocation, setSessionLocation] = useState("");
  const [targetTrackId, setTargetTrackId] = useState("");
  const [materialList, setMaterialList] = useState<MaterialItem[]>([
    { title: "Session Slides / Presentation", url: "", type: "slides" },
  ]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Add Single Material Modal (On existing session)
  const [showAddMaterialModal, setShowAddMaterialModal] = useState(false);
  const [materialSourceMode, setMaterialSourceMode] = useState<"FILE" | "LINK">("FILE");
  const [newMaterialTitle, setNewMaterialTitle] = useState("");
  const [newMaterialUrl, setNewMaterialUrl] = useState("");
  const [newMaterialType, setNewMaterialType] = useState<"slides" | "video" | "code" | "dataset" | "folder" | "exercises" | "other">("slides");
  const [uploadingFile, setUploadingFile] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState("");
  const [uploadedFileSize, setUploadedFileSize] = useState<number | null>(null);
  const [addingMaterial, setAddingMaterial] = useState(false);
  const [materialError, setMaterialError] = useState<string | null>(null);

  const MAX_DIRECT_UPLOAD_BYTES = 4 * 1024 * 1024; // 4 MB cap to protect Supabase Storage & Egress

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Instant client-side size check before wasting any upload bandwidth
    if (file.size > MAX_DIRECT_UPLOAD_BYTES) {
      const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
      setMaterialError(
        `File is ${sizeMb} MB — maximum direct upload is 4 MB to protect platform storage & bandwidth. Please upload it to Google Drive and paste the link in "Web URL / Drive Link".`
      );
      e.target.value = "";
      return;
    }

    setUploadingFile(true);
    setMaterialError(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        setMaterialError(data.error || "Failed to upload file.");
        setUploadingFile(false);
        return;
      }

      setNewMaterialUrl(data.url);
      setUploadedFileName(data.fileName);
      setUploadedFileSize(data.fileSize);
      if (!newMaterialTitle.trim()) {
        const nameWithoutExt = data.fileName.replace(/\.[^/.]+$/, "");
        setNewMaterialTitle(nameWithoutExt);
      }
      if (data.detectedType) {
        setNewMaterialType(data.detectedType);
      }
    } catch {
      setMaterialError("Network error while uploading file.");
    } finally {
      setUploadingFile(false);
    }
  };

  // Student Evaluation Modal (4 criteria mapped cleanly onto existing SessionEvaluation schema)
  const [evalSession, setEvalSession] = useState<Session | null>(null);
  const [selectedInstructor, setSelectedInstructor] = useState<{ name: string; role: string; image?: string | null } | null>(null);
  const [clarityRating, setClarityRating] = useState(5);
  const [interactionRating, setInteractionRating] = useState(5);
  const [examplesRating, setExamplesRating] = useState(5);
  const [questionsRating, setQuestionsRating] = useState(5);
  const [feedbackText, setFeedbackText] = useState("");
  const [savingEval, setSavingEval] = useState(false);
  const [evalSuccess, setEvalSuccess] = useState<string | null>(null);
  const [evalError, setEvalError] = useState<string | null>(null);
  const [existingEvaluations, setExistingEvaluations] = useState<Record<string, any>>({});
  const [evalDrafts, setEvalDrafts] = useState<
    Record<
      string,
      {
        role: string;
        clarity: number;
        interaction: number;
        examples: number;
        questions: number;
        feedback: string;
        dirty: boolean;
      }
    >
  >({});

  // Admin Instructor Evaluations Audit Report
  const [instructorReports, setInstructorReports] = useState<any[]>([]);
  const [sessionsReports, setSessionsReports] = useState<any[]>([]);
  const [overallAverage, setOverallAverage] = useState<number>(0);
  const [showAuditModal, setShowAuditModal] = useState(false);
  const [auditSubTab, setAuditSubTab] = useState<"instructors" | "sessions">("instructors");
  const [auditTrackFilter, setAuditTrackFilter] = useState<string>("ALL");
  const [loadingReports, setLoadingReports] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([fetchMeCached(), fetchTracksSummaryCached()])
      .then(([meRes, list]) => {
        if (!active) return;
        const u = meRes.user;
        if (u) setUser(u);
        setTracks(list);
        if (u?.role === "INSTRUCTOR" && u.assignedTrackId) {
          setSelectedTrackId(u.assignedTrackId);
          setTargetTrackId(u.assignedTrackId);
        } else if (list.length > 0) {
          setTargetTrackId((prev) => prev || list[0].id);
        }
        setAuthReady(true);
      })
      .catch((e) => {
        console.error(e);
        if (active) setAuthReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const fetchSessions = async (trkId: string) => {
    setLoading(true);
    try {
      const res = await fetchWithRetry(`/api/sessions?trackId=${encodeURIComponent(trkId)}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = await res.json();
      const loadedSessions: Session[] = data.sessions || [];
      setSessions(loadedSessions);
      if (loadedSessions.length > 0) {
        setSelectedSessionId((prev) => {
          if (prev && loadedSessions.some((s) => s.id === prev)) return prev;
          return loadedSessions[0].id;
        });
      } else {
        setSelectedSessionId(null);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchInstructorReports = async () => {
    setLoadingReports(true);
    try {
      const res = await fetch("/api/admin/instructor-evaluations");
      const data = await res.json();
      if (res.ok) {
        setInstructorReports(data.instructorsReport || []);
        setSessionsReports(data.sessionsReport || []);
        setOverallAverage(data.overallAverage || 0);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingReports(false);
    }
  };

  useEffect(() => {
    if (!authReady) return;
    fetchSessions(selectedTrackId);
  }, [authReady, selectedTrackId]);

  useEffect(() => {
    if (activeTab === "evaluations" && user?.role === "ADMIN") {
      fetchInstructorReports();
    }
  }, [activeTab, user]);

  const canEdit =
    user?.role === "ADMIN" ||
    user?.role === "CHAIR_PERSON" ||
    user?.role === "VICE_CHAIR" ||
    (user?.role === "INSTRUCTOR" && (selectedTrackId === "ALL" || user?.assignedTrackId === selectedTrackId));

  const isStudent = user?.role === "STUDENT";
  const isAdmin = user?.role === "ADMIN";

  const handleAddMaterialRow = () => {
    setMaterialList([...materialList, { title: "", url: "", type: "slides" }]);
  };

  const handleRemoveMaterialRow = (idx: number) => {
    setMaterialList(materialList.filter((_, i) => i !== idx));
  };

  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalTrackId = user?.assignedTrackId || targetTrackId;
    if (!finalTrackId) return;

    setError(null);
    setSubmitting(true);

    try {
      const filteredMaterials = materialList.filter((m) => m.url.trim() !== "");

      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trackId: finalTrackId,
          title: sessionTitle,
          description: sessionDesc,
          date: sessionDate,
          time: sessionTime,
          location: sessionLocation,
          materials: filteredMaterials,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to create session.");
        setSubmitting(false);
        return;
      }

      setShowAddModal(false);
      setSessionTitle("");
      setSessionDesc("");
      setSessionDate("");
      setSessionTime("");
      setSessionLocation("");
      setMaterialList([{ title: "Session Slides / Presentation", url: "", type: "slides" }]);

      await fetchSessions(selectedTrackId);
    } catch {
      setError("Network error.");
    } finally {
      setSubmitting(false);
    }
  };

  // Add Material to Existing Selected Session
  const handleAddSingleMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSession) return;
    if (!newMaterialTitle.trim() || !newMaterialUrl.trim()) return;

    setAddingMaterial(true);
    setMaterialError(null);

    try {
      const res = await fetch(`/api/sessions/${selectedSession.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "ADD_MATERIAL",
          material: {
            title: newMaterialTitle.trim(),
            url: newMaterialUrl.trim(),
            type: newMaterialType,
          },
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setMaterialError(data.error || "Failed to add material.");
        setAddingMaterial(false);
        return;
      }

      // Update session in state
      setSessions((prev) =>
        prev.map((s) =>
          s.id === selectedSession.id
            ? { ...s, materials: JSON.stringify(data.materials) }
            : s
        )
      );

      setShowAddMaterialModal(false);
      setNewMaterialTitle("");
      setNewMaterialUrl("");
      setNewMaterialType("slides");
    } catch {
      setMaterialError("Network error.");
    } finally {
      setAddingMaterial(false);
    }
  };

  // Delete Material from Existing Selected Session
  const handleDeleteMaterial = async (index: number, title: string) => {
    if (!selectedSession) return;
    if (!confirm(`Are you sure you want to remove "${title}" from this session?`)) return;

    try {
      const res = await fetch(`/api/sessions/${selectedSession.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "DELETE_MATERIAL",
          materialIndex: index,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        setSessions((prev) =>
          prev.map((s) =>
            s.id === selectedSession.id
              ? { ...s, materials: JSON.stringify(data.materials) }
              : s
          )
        );
      } else {
        alert(data.error || "Failed to remove material.");
      }
    } catch {
      alert("Network error.");
    }
  };

  const handleDeleteSession = async (sessionId: string) => {
    if (!confirm("Are you sure you want to delete this session and its attendance logs?")) return;

    try {
      const res = await fetch(`/api/sessions/${sessionId}`, { method: "DELETE" });
      if (res.ok) {
        const remaining = sessions.filter((s) => s.id !== sessionId);
        setSessions(remaining);
        if (selectedSessionId === sessionId) {
          setSelectedSessionId(remaining.length > 0 ? remaining[0].id : null);
        }
      } else {
        alert("Failed to delete session.");
      }
    } catch {
      alert("Network error.");
    }
  };

  const applyExistingEvalToForm = (existing?: any) => {
    if (existing) {
      const parsed = parseCriteriaFromFeedback(existing.feedbackText);
      setClarityRating(existing.clarityRating || 5);
      setInteractionRating(parsed.interaction ?? existing.overallRating ?? 5);
      setExamplesRating(parsed.examples ?? existing.materialRating ?? 5);
      setQuestionsRating(parsed.questions ?? existing.overallRating ?? 5);
      setFeedbackText(parsed.comment);
    } else {
      setClarityRating(5);
      setInteractionRating(5);
      setExamplesRating(5);
      setQuestionsRating(5);
      setFeedbackText("");
    }
  };

  const updateCurrentDraft = (
    patch: Partial<{
      clarity: number;
      interaction: number;
      examples: number;
      questions: number;
      feedback: string;
    }>
  ) => {
    if (patch.clarity !== undefined) setClarityRating(patch.clarity);
    if (patch.interaction !== undefined) setInteractionRating(patch.interaction);
    if (patch.examples !== undefined) setExamplesRating(patch.examples);
    if (patch.questions !== undefined) setQuestionsRating(patch.questions);
    if (patch.feedback !== undefined) setFeedbackText(patch.feedback);

    if (!selectedInstructor?.name) return;
    const key = selectedInstructor.name;
    setEvalDrafts((prev) => ({
      ...prev,
      [key]: {
        role: selectedInstructor.role,
        clarity: patch.clarity ?? clarityRating,
        interaction: patch.interaction ?? interactionRating,
        examples: patch.examples ?? examplesRating,
        questions: patch.questions ?? questionsRating,
        feedback: patch.feedback ?? feedbackText,
        dirty: true,
      },
    }));
  };

  const openEvaluationModal = (sess: Session, preselectInstructor?: InstructorMember) => {
    setEvalSession(sess);
    setEvalSuccess(null);
    setEvalError(null);
    setEvalDrafts({});
    const instructors = sess.track?.instructors || [];
    const chosenInst = preselectInstructor || instructors[0];
    const firstInst = chosenInst
      ? {
          name: chosenInst.name,
          role: getRoleTitle(chosenInst.trackTeamRole),
          image: chosenInst.image || null,
        }
      : { name: "Assigned Track Instructor", role: "Instructor", image: null };
    setSelectedInstructor(firstInst);

    fetch(`/api/sessions/evaluate?sessionId=${sess.id}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.evaluations && Array.isArray(d.evaluations)) {
          const map: Record<string, any> = {};
          d.evaluations.forEach((ev: any) => {
            if (ev.instructorName) map[ev.instructorName] = ev;
          });
          setExistingEvaluations(map);
          applyExistingEvalToForm(map[firstInst.name]);
        }
      })
      .catch(() => {});
  };

  const selectInstructorToRate = (instName: string, roleTitle: string, image?: string | null) => {
    setSelectedInstructor({ name: instName, role: roleTitle, image: image || null });
    setEvalSuccess(null);
    setEvalError(null);
    const savedDraft = evalDrafts[instName];
    if (savedDraft) {
      setClarityRating(savedDraft.clarity);
      setInteractionRating(savedDraft.interaction);
      setExamplesRating(savedDraft.examples);
      setQuestionsRating(savedDraft.questions);
      setFeedbackText(savedDraft.feedback);
    } else {
      applyExistingEvalToForm(existingEvaluations[instName]);
    }
  };

  const handleSaveEvaluation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!evalSession || !selectedInstructor?.name) return;

    const toSaveMap: Record<
      string,
      {
        role: string;
        clarity: number;
        interaction: number;
        examples: number;
        questions: number;
        feedback: string;
      }
    > = {};

    Object.entries(evalDrafts).forEach(([instName, draft]) => {
      if (draft.dirty) {
        toSaveMap[instName] = draft;
      }
    });

    toSaveMap[selectedInstructor.name] = {
      role: selectedInstructor.role,
      clarity: clarityRating,
      interaction: interactionRating,
      examples: examplesRating,
      questions: questionsRating,
      feedback: feedbackText,
    };

    const entries = Object.entries(toSaveMap);
    setSavingEval(true);
    setEvalError(null);
    try {
      const results = await Promise.all(
        entries.map(async ([instName, d]) => {
          const computedOverall = Math.round(
            (d.clarity + d.interaction + d.examples + d.questions) / 4
          );
          const encodedFeedback = encodeCriteriaFeedback(
            d.clarity,
            d.interaction,
            d.examples,
            d.questions,
            d.feedback
          );
          const res = await fetch("/api/sessions/evaluate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              sessionId: evalSession.id,
              instructorName: instName,
              instructorRole: d.role,
              clarityRating: d.clarity,
              materialRating: d.examples,
              overallRating: computedOverall,
              feedbackText: encodedFeedback,
            }),
          });
          const data = await res.json();
          return { instName, ok: res.ok, data };
        })
      );

      const failed = results.find((r) => !r.ok);
      if (failed) {
        setEvalError(failed.data?.error || `Failed to save rating for ${failed.instName}.`);
      }

      const savedMap: Record<string, any> = {};
      const clearedDrafts = { ...evalDrafts };
      let savedCount = 0;
      results.forEach((r) => {
        if (r.ok) {
          savedCount += 1;
          if (r.data?.evaluation) savedMap[r.instName] = r.data.evaluation;
          if (clearedDrafts[r.instName]) {
            clearedDrafts[r.instName] = { ...clearedDrafts[r.instName], dirty: false };
          }
        }
      });

      if (savedCount > 0) {
        setExistingEvaluations((prev) => ({ ...prev, ...savedMap }));
        setEvalDrafts(clearedDrafts);
        setEvalSuccess(
          savedCount > 1
            ? `Saved ratings for all ${savedCount} instructors!`
            : `Saved rating for ${selectedInstructor.name}.`
        );
        setTimeout(() => setEvalSuccess(null), 2500);
      }
    } catch {
      setEvalError("Network error. Please try again.");
    } finally {
      setSavingEval(false);
    }
  };

  const getRoleTitle = (teamRole?: string | null) => {
    if (teamRole === "HEAD") return "Lead Instructor (Head)";
    if (teamRole === "VICE_HEAD") return "Vice Lead";
    return "Core Instructor";
  };

  const selectedSession = sessions.find((s) => s.id === selectedSessionId) || sessions[0];

  let currentMaterials: MaterialItem[] = [];
  try {
    if (selectedSession?.materials) {
      currentMaterials = JSON.parse(selectedSession.materials);
    }
  } catch {}

  const filteredMaterials = currentMaterials.filter((m) => {
    const q = materialSearch.trim().toLowerCase();
    if (q && !m.title.toLowerCase().includes(q) && !(m.url || "").toLowerCase().includes(q)) {
      return false;
    }
    const t = (m.type || "").toLowerCase();
    const title = m.title.toLowerCase();
    if (materialFilter === "ALL") return true;
    if (materialFilter === "SLIDES") return t === "slides" || title.includes("slide") || title.includes("pdf") || title.includes("ppt");
    if (materialFilter === "VIDEO") return t === "video" || title.includes("video") || title.includes("recording");
    if (materialFilter === "CODE") return t === "code" || title.includes("code") || title.includes("github") || title.includes("starter");
    if (materialFilter === "DATASET") return t === "dataset" || title.includes("data");
    if (materialFilter === "EXERCISES") return t === "exercises" || t === "other" || title.includes("exercise") || title.includes("practice") || title.includes("sheet") || title.includes("task");
    if (materialFilter === "FOLDER") return t === "folder" || title.includes("folder") || title.includes("drive");
    return true;
  });

  const getMaterialPreviewMeta = (item: MaterialItem) => {
    const t = (item.type || "").toLowerCase();
    const title = item.title.toLowerCase();
    if (t === "video" || title.includes("recording") || title.includes("video")) {
      return {
        icon: Video,
        label: "Recording",
        bg: "linear-gradient(135deg, rgba(14,165,233,0.22), rgba(13,32,53,0.92))",
        accent: "#38bdf8",
      };
    }
    if (t === "code" || title.includes("github") || title.includes("code") || title.includes("starter")) {
      return {
        icon: Code,
        label: "Code",
        bg: "linear-gradient(135deg, rgba(255,190,59,0.22), rgba(13,32,53,0.92))",
        accent: "#ffbe3b",
      };
    }
    if (t === "dataset" || title.includes("data")) {
      return {
        icon: Database,
        label: "Dataset",
        bg: "linear-gradient(135deg, rgba(20,184,166,0.22), rgba(13,32,53,0.92))",
        accent: "#2dd4bf",
      };
    }
    if (t === "exercises" || title.includes("exercise") || title.includes("practice") || title.includes("sheet")) {
      return {
        icon: BookOpen,
        label: "Exercises",
        bg: "linear-gradient(135deg, rgba(168,85,247,0.22), rgba(13,32,53,0.92))",
        accent: "#c084fc",
      };
    }
    if (t === "folder" || title.includes("folder") || title.includes("drive")) {
      return {
        icon: FolderOpen,
        label: "Folder",
        bg: "linear-gradient(135deg, rgba(6,182,212,0.22), rgba(13,32,53,0.92))",
        accent: "#22d3ee",
      };
    }
    return {
      icon: FileText,
      label: "Slides",
      bg: "linear-gradient(135deg, rgba(239,68,68,0.2), rgba(13,32,53,0.92))",
      accent: "#f87171",
    };
  };

  const filteredSessions = sessions.filter(
    (s) =>
      s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (s.description || "").toLowerCase().includes(searchQuery.toLowerCase())
  );

  const selectedIndex = selectedSession
    ? sessions.findIndex((s) => s.id === selectedSession.id)
    : -1;
  const selectedLectureNumber = selectedIndex >= 0 ? sessions.length - selectedIndex : 0;

  return (
    <div
      className="min-h-screen flex flex-col transition-colors duration-200"
      style={{
        backgroundColor: "var(--sp-bg)",
        color: "var(--sp-ink)",
        fontFamily: "'Outfit', system-ui, sans-serif",
      }}
    >
      <TopNav selectedTrackId={selectedTrackId} onTrackChange={(id) => setSelectedTrackId(id)} />

      <main className="flex-1 w-full min-w-0">
        {/* Compact Bright Panoramic Aswan Banner (Clean — no button over the bright Nile art) */}
        <PortalBanner
          eyebrow={selectedSession?.track?.name || "EELU ASWAN"}
          title={
            <>
              Sessions &amp;{" "}
              <span className="sp-banner-gold text-[#ffbe38]">Materials</span>
            </>
          }
        />

        <div className="max-w-[1360px] w-[89%] mx-auto pt-3 pb-12 space-y-5">
          {/* Authorized Staff Action Bar (Clean high-contrast placement on dark navy / light surface) */}
          {(canEdit || isAdmin) && (
            <div className="flex items-center justify-end gap-2.5 flex-wrap pt-1">
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setShowAuditModal(true);
                    fetchInstructorReports();
                  }}
                  className="sp-outline text-xs sm:text-[13.5px] py-2 px-4 cursor-pointer"
                  title="View evaluations breakdown for instructors and lectures"
                >
                  <Star className="w-4 h-4 text-[var(--sp-gold)]" />
                  <span>Instructor Ratings</span>
                </button>
              )}
              {canEdit && (
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setShowAddModal(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#0ea5e9] hover:bg-[#0284c7] text-xs sm:text-[13.5px] font-bold transition-colors cursor-pointer shadow-sm"
                  style={{ color: "#FFFFFF" }}
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Session</span>
                </button>
              )}
            </div>
          )}
          {/* Student Multi-Track Filter Chips (Only rendered when enrolled in >1 track) */}
          {isStudent && user?.enrollments && user.enrollments.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto pt-1">
              <span className="text-xs font-semibold text-[var(--sp-muted)] flex items-center gap-1.5 whitespace-nowrap">
                <Layers className="w-3.5 h-3.5 text-[var(--sp-gold)]" /> Track:
              </span>
              <button
                type="button"
                onClick={() => setSelectedTrackId("ALL")}
                className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-colors border cursor-pointer ${
                  selectedTrackId === "ALL"
                    ? "bg-[#ffbe38] text-[#07162a] border-[#ffbe38]"
                    : "text-[var(--sp-muted)] hover:text-[var(--sp-ink)] border-[var(--sp-line)]"
                }`}
              >
                All Tracks ({user.enrollments.length})
              </button>
              {user.enrollments.map((en) => (
                <button
                  key={en.track.id}
                  type="button"
                  onClick={() => setSelectedTrackId(en.track.id)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-colors border cursor-pointer ${
                    selectedTrackId === en.track.id
                      ? "bg-[#ffbe38] text-[#07162a] border-[#ffbe38]"
                      : "text-[var(--sp-muted)] hover:text-[var(--sp-ink)] border-[var(--sp-line)]"
                  }`}
                >
                  {en.track.name}
                </button>
              ))}
            </div>
          )}

          {loading ? (
            <div className="space-y-4 pt-2">
              <div className="h-14 rounded-[12px] animate-pulse" style={{ backgroundColor: "var(--sp-panel)" }} />
              <div className="h-32 rounded-[14px] animate-pulse" style={{ backgroundColor: "var(--sp-panel)" }} />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-56 rounded-[14px] animate-pulse" style={{ backgroundColor: "var(--sp-panel)" }} />
                ))}
              </div>
            </div>
          ) : sessions.length === 0 ? (
            <div className="sp-box p-10 text-center mt-4">
              <Calendar className="w-11 h-11 text-[var(--sp-muted)] mx-auto mb-3 opacity-60" />
              <h3 className="font-bold text-base text-[var(--sp-ink)]">No sessions scheduled for this track yet</h3>
              <p className="text-sm text-[var(--sp-muted)] mt-1 mb-5">
                {canEdit ? "Create the first lecture and attach learning materials." : "Check back soon for upcoming lectures."}
              </p>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => setShowAddModal(true)}
                  className="sp-btn cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Create Session Now
                </button>
              )}
            </div>
          ) : (
            <>
              {/* EVENLY DISTRIBUTED HORIZONTAL LECTURE NAVIGATION STRIP (Matches Reference Image 2) */}
              <div
                className="overflow-x-auto border-b"
                style={{ borderColor: "var(--sp-line)" }}
              >
                <div
                  className={`flex items-stretch ${
                    filteredSessions.length <= 6
                      ? "w-full justify-between gap-2"
                      : "min-w-max gap-6"
                  }`}
                >
                  {filteredSessions.map((session) => {
                    const isSelected = session.id === selectedSession?.id;
                    return (
                      <button
                        key={session.id}
                        type="button"
                        onClick={() => setSelectedSessionId(session.id)}
                        className={`relative py-3.5 px-2 text-left transition-colors cursor-pointer shrink-0 ${
                          filteredSessions.length <= 6 ? "min-w-[120px] flex-1 max-w-[260px]" : "min-w-[155px]"
                        } ${
                          isSelected
                            ? "text-[var(--sp-gold)]"
                            : "text-[var(--sp-ink)] hover:text-[var(--sp-gold)]"
                        }`}
                      >
                        <span
                          className={`block text-[13px] font-medium leading-tight ${
                            isSelected ? "text-[var(--sp-gold)]" : "text-[var(--sp-muted)]"
                          }`}
                        >
                          {formatShortDate(session.date)}
                        </span>
                        <span className="block text-[16px] sm:text-[17px] font-bold tracking-[-0.015em] truncate mt-1">
                          {session.title}
                        </span>
                        {isSelected && (
                          <span
                            className="absolute left-0 right-0 bottom-0 h-[3px] rounded-t-full bg-[#ffbe38]"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* COMPACT LECTURE INFO BAR: Details Left + Instructor Portraits & Rate Instructors Right */}
              {selectedSession && (
                <div className="space-y-5">
                  <section className="py-1 flex flex-col md:flex-row md:items-center justify-between gap-5">
                    {/* Left: Lecture Number, Title, Date | Duration/Location */}
                    <div className="min-w-0 flex-1">
                      <span className="block text-[12.5px] font-bold uppercase tracking-[1.6px] text-[var(--sp-gold)]">
                        LECTURE {String(selectedLectureNumber).padStart(2, "0")}
                      </span>
                      <h2 className="mt-1 text-[clamp(1.65rem,2.7vw,2.25rem)] font-extrabold tracking-[-0.025em] leading-[1.12] text-[var(--sp-ink)]">
                        {selectedSession.title}
                      </h2>
                      <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[14px] text-[var(--sp-muted)]">
                        <span className="inline-flex items-center gap-2">
                          <Calendar className="w-[17px] h-[17px]" strokeWidth={1.75} />
                          <span>{formatLongDate(selectedSession.date)}</span>
                        </span>
                        {(selectedSession.time || selectedSession.location) && (
                          <>
                            <span className="opacity-40" aria-hidden="true">|</span>
                            <span className="inline-flex items-center gap-2">
                              <Clock className="w-[17px] h-[17px]" strokeWidth={1.75} />
                              <span>
                                {[selectedSession.time, selectedSession.location].filter(Boolean).join(" · ")}
                              </span>
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Right: Instructor Portraits (Real Photo or Initials Fallback) + Rate Instructors */}
                    <div className="flex items-center gap-3 sm:gap-4 flex-wrap shrink-0">
                      {selectedSession.track?.instructors && selectedSession.track.instructors.length > 0 && (
                        <div className="flex items-center gap-2.5">
                          {selectedSession.track.instructors.map((inst) => {
                            const roleTitle = getRoleTitle(inst.trackTeamRole);
                            return (
                              <button
                                key={inst.id}
                                type="button"
                                onClick={() => {
                                  if (isStudent) openEvaluationModal(selectedSession, inst);
                                }}
                                title={`${inst.name} — ${roleTitle}${isStudent ? " (Click to rate)" : ""}`}
                                className={`group relative w-12 h-12 sm:w-14 sm:h-14 rounded-full border-2 border-white/25 overflow-hidden flex items-center justify-center shrink-0 transition-transform ${
                                  isStudent ? "cursor-pointer hover:scale-105 hover:border-[#ffbe38]" : "cursor-default"
                                }`}
                                style={{ backgroundColor: "var(--sp-panel)" }}
                              >
                                {inst.image ? (
                                  <img
                                    src={inst.image}
                                    alt={inst.name}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <span
                                    className="w-full h-full flex items-center justify-center text-sm sm:text-base font-bold"
                                    style={{
                                      background: "linear-gradient(135deg, #1b3b63, #0e243e)",
                                      color: "#ffbe38",
                                    }}
                                  >
                                    {getInitials(inst.name)}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {isStudent && (
                        <button
                          type="button"
                          onClick={() => openEvaluationModal(selectedSession)}
                          className="inline-flex items-center gap-2 px-5 py-3 rounded-[11px] bg-[#ffbe38] hover:bg-[#ffd068] text-[#07162a] font-bold text-[14.5px] transition-colors cursor-pointer"
                        >
                          <Star className="w-[17px] h-[17px]" strokeWidth={2} />
                          <span>Rate instructors</span>
                        </button>
                      )}

                      {user?.role === "ADMIN" && (
                        <button
                          type="button"
                          onClick={() => handleDeleteSession(selectedSession.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-[10px] border text-xs font-semibold text-rose-500 dark:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                          style={{ borderColor: "var(--sp-line)" }}
                          title="Delete Session"
                        >
                          <Trash2 className="w-4 h-4" />
                          <span className="hidden sm:inline">Delete</span>
                        </button>
                      )}
                    </div>
                  </section>

                  {/* SINGLE-ROW TABS + SEARCH MATERIALS PILL (Matches Reference Image 2) */}
                  <div
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b"
                    style={{ borderColor: "var(--sp-line)" }}
                  >
                    <div className="flex items-center gap-6 overflow-x-auto">
                      <button
                        type="button"
                        onClick={() => setActiveTab("materials")}
                        className={`relative py-3 text-[15px] font-semibold whitespace-nowrap transition-colors cursor-pointer inline-flex items-center gap-2 ${
                          activeTab === "materials"
                            ? "text-[var(--sp-ink)]"
                            : "text-[var(--sp-muted)] hover:text-[var(--sp-ink)]"
                        }`}
                      >
                        <FolderOpen className="w-[18px] h-[18px] text-[var(--sp-gold)]" strokeWidth={1.85} />
                        <span>Materials &amp; recordings</span>
                        {activeTab === "materials" && (
                          <span className="absolute left-0 right-0 bottom-0 h-[3px] rounded-t-full bg-[#ffbe38]" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab("notes")}
                        className={`relative py-3 text-[15px] font-semibold whitespace-nowrap transition-colors cursor-pointer inline-flex items-center gap-2 ${
                          activeTab === "notes"
                            ? "text-[var(--sp-ink)]"
                            : "text-[var(--sp-muted)] hover:text-[var(--sp-ink)]"
                        }`}
                      >
                        <span>Session agenda</span>
                        {activeTab === "notes" && (
                          <span className="absolute left-0 right-0 bottom-0 h-[3px] rounded-t-full bg-[#ffbe38]" />
                        )}
                      </button>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => setActiveTab("evaluations")}
                          className={`relative py-3 text-[15px] font-semibold whitespace-nowrap transition-colors cursor-pointer inline-flex items-center gap-2 ${
                            activeTab === "evaluations"
                              ? "text-[var(--sp-gold)]"
                              : "text-[var(--sp-muted)] hover:text-[var(--sp-ink)]"
                          }`}
                        >
                          <Star className="w-4 h-4" />
                          <span>Evaluations audit</span>
                          {activeTab === "evaluations" && (
                            <span className="absolute left-0 right-0 bottom-0 h-[3px] rounded-t-full bg-[#ffbe38]" />
                          )}
                        </button>
                      )}
                    </div>

                    {/* Right: Search Materials Pill + Authorized Staff Actions */}
                    <div className="flex items-center gap-2.5 pb-2.5 sm:pb-2">
                      <div className="relative flex-1 sm:flex-none sm:w-64">
                        <Search className="w-4 h-4 text-[var(--sp-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="search"
                          value={materialSearch}
                          onChange={(e) => setMaterialSearch(e.target.value)}
                          placeholder="Search materials"
                          aria-label="Search materials"
                          className="w-full h-10 rounded-full border pl-10 pr-4 text-sm focus:outline-none focus:border-[#ffbe38]"
                          style={{
                            backgroundColor: "var(--sp-panel)",
                            borderColor: "var(--sp-line)",
                            color: "var(--sp-ink)",
                          }}
                        />
                      </div>

                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => {
                            setMaterialError(null);
                            setShowAddMaterialModal(true);
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 h-10 rounded-full bg-[#ffbe38] hover:bg-[#ffd271] text-[#07162a] text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Material</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* TAB 1: 4-Column Visual Preview Materials Grid (Matches Reference Image 2) */}
                  {activeTab === "materials" && (
                    <div className="space-y-4">
                      {/* Compact Category Filters (Only shown when session has materials) */}
                      {currentMaterials.length > 0 && (
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {[
                              { id: "ALL", label: "All" },
                              { id: "SLIDES", label: "Slides" },
                              { id: "VIDEO", label: "Recordings" },
                              { id: "CODE", label: "Code" },
                              { id: "DATASET", label: "Datasets" },
                              { id: "EXERCISES", label: "Exercises" },
                            ].map((cat) => (
                              <button
                                key={cat.id}
                                type="button"
                                onClick={() => setMaterialFilter(cat.id)}
                                className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer border ${
                                  materialFilter === cat.id
                                    ? "bg-[#ffbe38] text-[#07162a] border-[#ffbe38]"
                                    : "text-[var(--sp-muted)] hover:text-[var(--sp-ink)] border-[var(--sp-line)]"
                                }`}
                              >
                                {cat.label}
                              </button>
                            ))}
                          </div>

                          {(() => {
                            const driveFolderMat = currentMaterials.find(
                              (m) =>
                                m.type?.toLowerCase() === "folder" ||
                                m.url?.includes("/folders/") ||
                                m.url?.includes("drive.google.com/drive/u/") ||
                                (m.url?.includes("drive.google.com") && !m.url?.includes("/file/d/") && !m.url?.includes("/view"))
                            );
                            if (driveFolderMat?.url) {
                              return (
                                <a
                                  href={driveFolderMat.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--sp-gold)] hover:underline whitespace-nowrap"
                                >
                                  <FolderOpen className="w-3.5 h-3.5" />
                                  <span>Open Drive Folder</span>
                                </a>
                              );
                            }
                            return null;
                          })()}
                        </div>
                      )}

                      {filteredMaterials.length === 0 ? (
                        <div className="sp-box p-10 text-center">
                          <FolderOpen className="w-10 h-10 text-[var(--sp-muted)] mx-auto mb-2 opacity-60" />
                          <p className="text-sm font-semibold text-[var(--sp-ink)]">
                            No materials attached under this filter
                          </p>
                          <p className="text-xs text-[var(--sp-muted)] mt-1">
                            {canEdit ? "Upload slides, recordings, starter files, or exercises for this session." : "Materials uploaded by your instructors will appear here."}
                          </p>
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => setShowAddMaterialModal(true)}
                              className="mt-4 sp-btn cursor-pointer"
                            >
                              <Plus className="w-4 h-4" />
                              Add First Material
                            </button>
                          )}
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                          {filteredMaterials.map((mat, mIdx) => {
                            const realIdx = currentMaterials.findIndex((cm) => cm === mat);
                            const preview = getMaterialPreviewMeta(mat);
                            const sourceLabel = getHostOrFormatLabel(mat.url);
                            return (
                              <article
                                key={`${mat.url}-${mIdx}`}
                                className="rounded-[14px] border overflow-hidden flex flex-col group transition-colors hover:border-[#ffbe38]/70"
                                style={{
                                  backgroundColor: "var(--sp-panel)",
                                  borderColor: "var(--sp-line)",
                                }}
                              >
                                {/* Rich Visual Preview Area (Matches Reference Image 2) */}
                                <a
                                  href={mat.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="relative h-[162px] block overflow-hidden border-b"
                                  style={{ borderColor: "var(--sp-line)" }}
                                >
                                  <MaterialVisualPreview type={mat.type || "slides"} title={mat.title} />
                                  {canEdit && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        handleDeleteMaterial(realIdx >= 0 ? realIdx : mIdx, mat.title);
                                      }}
                                      className="absolute top-2.5 right-2.5 p-1.5 rounded-lg bg-black/55 text-white/85 hover:text-rose-400 hover:bg-black/80 transition-colors cursor-pointer"
                                      title="Delete Material"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </a>

                                {/* Compact Card Footer: Title + Type/Size + Download Icon */}
                                <div className="px-4 py-3.5 flex items-center justify-between gap-2.5">
                                  <div className="min-w-0">
                                    <a
                                      href={mat.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="block font-bold text-[15px] text-[var(--sp-ink)] truncate group-hover:text-[var(--sp-gold)] transition-colors"
                                    >
                                      {mat.title}
                                    </a>
                                    <span className="block text-[12.5px] text-[var(--sp-muted)] mt-0.5 truncate">
                                      {preview.label.toUpperCase()} · {mat.size || sourceLabel}
                                    </span>
                                  </div>

                                  <a
                                    href={mat.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    aria-label={`Download ${mat.title}`}
                                    title="Open / Download"
                                    className="w-9 h-9 rounded-lg flex items-center justify-center text-[var(--sp-ink)] hover:text-[var(--sp-gold)] hover:bg-[var(--sp-chip)] transition-colors shrink-0"
                                  >
                                    <Download className="w-[18px] h-[18px]" strokeWidth={1.85} />
                                  </a>
                                </div>
                              </article>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 2: Instructor Team & Notes */}
                  {activeTab === "notes" && (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                      <div className="lg:col-span-7 sp-box p-6">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--sp-gold)] mb-3 flex items-center gap-2">
                          <FileText className="w-4 h-4" />
                          Lecture Outline &amp; Agenda
                        </h4>
                        <p className="text-sm text-[var(--sp-muted)] leading-relaxed whitespace-pre-line">
                          {selectedSession.description || "No specific written agenda provided for this session."}
                        </p>
                      </div>

                      <div className="lg:col-span-5 sp-box p-6">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--sp-gold)] mb-3 flex items-center gap-2">
                          <Users className="w-4 h-4" />
                          Track Instructor Team
                        </h4>
                        {selectedSession.track?.instructors && selectedSession.track.instructors.length > 0 ? (
                          <div className="space-y-2.5">
                            {selectedSession.track.instructors.map((inst) => (
                              <div
                                key={inst.id}
                                className="p-3 rounded-xl border flex items-center justify-between gap-3"
                                style={{
                                  backgroundColor: "var(--sp-bg)",
                                  borderColor: "var(--sp-line)",
                                }}
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  {inst.image ? (
                                    <img
                                      src={inst.image}
                                      alt={inst.name}
                                      className="w-9 h-9 rounded-full object-cover shrink-0"
                                    />
                                  ) : (
                                    <span
                                      className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
                                      style={{ backgroundColor: "var(--sp-chip)", color: "var(--sp-gold)" }}
                                    >
                                      {getInitials(inst.name)}
                                    </span>
                                  )}
                                  <div className="min-w-0">
                                    <h6 className="font-semibold text-sm text-[var(--sp-ink)] truncate">
                                      {inst.name}
                                    </h6>
                                    <span className="text-xs text-[var(--sp-muted)] block">
                                      {getRoleTitle(inst.trackTeamRole)}
                                    </span>
                                  </div>
                                </div>
                                {isStudent && (
                                  <button
                                    type="button"
                                    onClick={() => openEvaluationModal(selectedSession, inst)}
                                    className="text-xs font-semibold text-[var(--sp-gold)] hover:underline shrink-0 cursor-pointer"
                                  >
                                    Rate
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-[var(--sp-muted)]">
                            Track instructors assigned via Admin Team Management.
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* TAB 3: Admin Instructor Evaluations Audit */}
                  {activeTab === "evaluations" && isAdmin && (
                    <div className="sp-box p-6 space-y-4">
                      <div className="flex items-center justify-between pb-3 border-b" style={{ borderColor: "var(--sp-line)" }}>
                        <div>
                          <h4 className="text-base font-bold text-[var(--sp-ink)] flex items-center gap-2">
                            <Star className="w-4 h-4 text-[var(--sp-gold)] fill-current" />
                            Instructor Academic Performance &amp; Evaluations Audit
                          </h4>
                          <span className="text-xs text-[var(--sp-muted)]">
                            Student feedback scores aggregated by instructor across all sessions.
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={fetchInstructorReports}
                          className="sp-outline text-xs py-1.5 px-3 cursor-pointer"
                        >
                          Refresh Scores
                        </button>
                      </div>

                      {loadingReports ? (
                        <div className="p-8 text-center text-xs text-[var(--sp-muted)]">Loading audit reports...</div>
                      ) : (() => {
                        const relevantReports = instructorReports.filter(
                          (inst) =>
                            !selectedSession ||
                            inst.trackName.toLowerCase().trim() === (selectedSession.track?.name || "").toLowerCase().trim()
                        );
                        if (relevantReports.length === 0) {
                          return (
                            <div className="p-8 text-center text-xs text-[var(--sp-muted)] rounded-xl border" style={{ backgroundColor: "var(--sp-bg)", borderColor: "var(--sp-line)" }}>
                              No student evaluations submitted yet for {selectedSession?.track?.name || "this track"}.
                            </div>
                          );
                        }
                        return (
                          <div className="space-y-3">
                            {relevantReports.map((inst, idx) => (
                              <div
                                key={idx}
                                className="rounded-xl border p-4 space-y-3"
                                style={{ backgroundColor: "var(--sp-bg)", borderColor: "var(--sp-line)" }}
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div>
                                    <h5 className="font-bold text-sm text-[var(--sp-ink)] flex items-center gap-2">
                                      <span>{inst.instructorName}</span>
                                      <span className="text-[10px] font-bold uppercase text-[var(--sp-gold)] px-2 py-0.5 rounded border border-[#ffbe3b]/30 bg-[#ffbe3b]/10">
                                        {inst.instructorRole}
                                      </span>
                                    </h5>
                                    <span className="text-xs text-[var(--sp-muted)]">{inst.trackName}</span>
                                  </div>

                                  <div className="flex items-center gap-2.5 flex-wrap font-mono text-xs text-[var(--sp-ink)]">
                                    <span className="px-2.5 py-1 rounded-lg border" style={{ backgroundColor: "var(--sp-panel)", borderColor: "var(--sp-line)" }}>
                                      Clarity: <strong className="text-[var(--sp-gold)]">★ {inst.avgClarity}</strong>
                                    </span>
                                    <span className="px-2.5 py-1 rounded-lg border" style={{ backgroundColor: "var(--sp-panel)", borderColor: "var(--sp-line)" }}>
                                      Examples: <strong className="text-[#38bdf8]">★ {inst.avgMaterial}</strong>
                                    </span>
                                    <span className="bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 font-bold">
                                      Overall: ★ {inst.avgOverall} ({inst.totalReviews} reviews)
                                    </span>
                                  </div>
                                </div>

                                {inst.feedbacks && inst.feedbacks.length > 0 && (
                                  <div className="space-y-1.5 pt-2 border-t" style={{ borderColor: "var(--sp-line)" }}>
                                    <span className="text-[10px] font-bold text-[var(--sp-muted)] uppercase block">
                                      Student Comments ({inst.feedbacks.length})
                                    </span>
                                    <div className="space-y-1.5 max-h-36 overflow-y-auto">
                                      {inst.feedbacks.map((fb: any, fIdx: number) => (
                                        <div
                                          key={fIdx}
                                          className="p-2.5 rounded-lg border text-xs text-[var(--sp-ink)]"
                                          style={{ backgroundColor: "var(--sp-panel)", borderColor: "var(--sp-line)" }}
                                        >
                                          <p className="whitespace-pre-line">{fb.comment}</p>
                                          <span className="text-[10px] text-[var(--sp-muted)] mt-1 block">
                                            {fb.studentName || "Student"} · {fb.sessionTitle} · {fb.date}
                                          </span>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        );
                      })()}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </main>

      {/* Add Single Material Modal (On Existing Session) */}
      {showAddMaterialModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0D1D32] border border-[#1E3A5F] rounded-3xl p-6 max-w-md w-full shadow-2xl relative">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#1E3A5F]">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-[#269CF0]/20 border border-[#269CF0]/30 flex items-center justify-center text-[#269CF0]">
                  <FolderOpen className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-white">Add Session Material</h3>
                  <span className="text-[10px] text-[#8FA4BD]">{selectedSession?.title}</span>
                </div>
              </div>
              <button
                onClick={() => setShowAddMaterialModal(false)}
                className="p-1 rounded-lg text-[#8FA4BD] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {materialError && (
              <div className="mb-3 p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-bold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{materialError}</span>
              </div>
            )}

            {/* Choose Source Mode */}
            <div className="grid grid-cols-2 gap-2 p-1 bg-[#07172A] rounded-2xl border border-[#1E3A5F] mb-4">
              <button
                type="button"
                onClick={() => setMaterialSourceMode("FILE")}
                className={`py-2 px-2.5 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  materialSourceMode === "FILE"
                    ? "bg-[#269CF0] text-white shadow-sm"
                    : "text-[#8FA4BD] hover:text-white"
                }`}
              >
                <UploadCloud className="w-3.5 h-3.5" />
                Upload File (PDF/Doc/Img)
              </button>
              <button
                type="button"
                onClick={() => setMaterialSourceMode("LINK")}
                className={`py-2 px-2.5 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  materialSourceMode === "LINK"
                    ? "bg-[#269CF0] text-white shadow-sm"
                    : "text-[#8FA4BD] hover:text-white"
                }`}
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Web URL / Drive Link
              </button>
            </div>

            <form onSubmit={handleAddSingleMaterial} className="space-y-3.5 text-xs">
              {materialSourceMode === "FILE" ? (
                <div>
                  <label className="block text-[#8FA4BD] font-bold mb-1">
                    Select File (PDF, Word, PowerPoint, Image, etc.) *
                  </label>
                  <label className="border-2 border-dashed border-[#1E3A5F] hover:border-[#269CF0] rounded-2xl p-4 flex flex-col items-center justify-center text-center cursor-pointer bg-[#07172A]/60 transition-colors">
                    <input
                      type="file"
                      className="hidden"
                      accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.png,.jpg,.jpeg,.webp,.svg,.zip,.rar,.txt"
                      onChange={handleFileUpload}
                    />
                    {uploadingFile ? (
                      <div className="flex items-center gap-2 text-xs text-[#269CF0] font-bold py-2">
                        <div className="w-4 h-4 border-2 border-[#269CF0] border-t-transparent rounded-full animate-spin" />
                        Uploading file to server...
                      </div>
                    ) : uploadedFileName ? (
                      <div className="flex flex-col items-center gap-1 text-emerald-400 text-xs font-bold py-1">
                        <div className="flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                          <span className="truncate max-w-[260px]">{uploadedFileName}</span>
                        </div>
                        {uploadedFileSize && (
                          <span className="text-[10px] text-[#8FA4BD]">
                            {(uploadedFileSize / (1024 * 1024)).toFixed(2)} MB • Ready to add
                          </span>
                        )}
                        <span className="text-[10px] text-[#48D5F5] underline mt-1">Click to change file</span>
                      </div>
                    ) : (
                      <>
                        <UploadCloud className="w-7 h-7 text-[#48D5F5] mb-1.5" />
                        <span className="text-xs font-bold text-[#F5F7FB]">Choose document, presentation or image</span>
                        <span className="text-[10px] text-[#8FA4BD] mt-0.5">Supports PDF, Word (.docx), PowerPoint, PNG/JPG, ZIP</span>
                        <span className="mt-1.5 inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#FFBE38]/15 border border-[#FFBE38]/35 text-[10px] font-bold text-[#FFBE38]">
                          Max 4 MB · Use Google Drive link for larger files
                        </span>
                      </>
                    )}
                  </label>
                </div>
              ) : (
                <div>
                  <label className="block text-[#8FA4BD] font-bold mb-1">Resource URL (Drive, GitHub, Video) *</label>
                  <input
                    type="url"
                    required={materialSourceMode === "LINK"}
                    placeholder="https://drive.google.com/... or https://youtu.be/..."
                    value={newMaterialUrl}
                    onChange={(e) => setNewMaterialUrl(e.target.value)}
                    className="w-full bg-[#07172A] border border-[#1E3A5F] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#269CF0]"
                  />
                </div>
              )}

              <div>
                <label className="block text-[#8FA4BD] font-bold mb-1">Resource Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Session Presentation Slides / Recording Link"
                  value={newMaterialTitle}
                  onChange={(e) => setNewMaterialTitle(e.target.value)}
                  className="w-full bg-[#07172A] border border-[#1E3A5F] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#269CF0]"
                />
              </div>

              <div>
                <label className="block text-[#8FA4BD] font-bold mb-1">Category / Resource Type *</label>
                <select
                  value={newMaterialType}
                  onChange={(e) => setNewMaterialType(e.target.value as any)}
                  className="w-full bg-[#07172A] border border-[#1E3A5F] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#269CF0]"
                >
                  <option value="folder">Google Drive Folder (مجلد درايف كامل للمحاضرة)</option>
                  <option value="slides">Slides / Presentation (PDF/PPT)</option>
                  <option value="video">Video Recording / Tutorial</option>
                  <option value="code">Code Repository / GitHub / ZIP</option>
                  <option value="dataset">Dataset / Data File</option>
                  <option value="exercises">Exercises / Practice Sheet</option>
                  <option value="other">Other Academic Material</option>
                </select>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-[#1E3A5F]">
                <button
                  type="button"
                  onClick={() => setShowAddMaterialModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-[#8FA4BD] hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addingMaterial || (materialSourceMode === "FILE" && !newMaterialUrl)}
                  className="px-5 py-2 rounded-xl bg-[#269CF0] hover:bg-[#1E82CB] text-white text-xs font-black shadow-md cursor-pointer disabled:opacity-50"
                >
                  {addingMaterial ? "Saving..." : "Add to Session"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add New Session Modal (Full) */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0D1D32] border border-[#1E3A5F] rounded-3xl p-6 sm:p-7 max-w-lg w-full shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-black text-[#F5F7FB] mb-1 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-[#269CF0]" />
              Schedule New Lecture Session
            </h3>
            <p className="text-xs text-[#8FA4BD] mb-4">
              Create an academic session and link Google Drive materials for students.
            </p>

            {error && (
              <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-bold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleCreateSession} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-[#8FA4BD] mb-1">Target Track *</label>
                <select
                  disabled={user?.role === "INSTRUCTOR"}
                  value={user?.assignedTrackId || targetTrackId}
                  onChange={(e) => setTargetTrackId(e.target.value)}
                  className="w-full bg-[#07172A] border border-[#1E3A5F] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#269CF0]"
                >
                  {tracks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-[#8FA4BD] mb-1">Session Title / Topic *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Session 3: React State Management & Hooks"
                  value={sessionTitle}
                  onChange={(e) => setSessionTitle(e.target.value)}
                  className="w-full bg-[#07172A] border border-[#1E3A5F] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#269CF0]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#8FA4BD] mb-1">Date *</label>
                  <input
                    type="date"
                    required
                    value={sessionDate}
                    onChange={(e) => setSessionDate(e.target.value)}
                    className="w-full bg-[#07172A] border border-[#1E3A5F] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#269CF0]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#8FA4BD] mb-1">Time</label>
                  <input
                    type="text"
                    placeholder="e.g. 06:00 PM - 08:30 PM"
                    value={sessionTime}
                    onChange={(e) => setSessionTime(e.target.value)}
                    className="w-full bg-[#07172A] border border-[#1E3A5F] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#269CF0]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#8FA4BD] mb-1">Location / Classroom</label>
                <input
                  type="text"
                  placeholder="e.g. Lab 4 (Aswan Campus) or Google Meet"
                  value={sessionLocation}
                  onChange={(e) => setSessionLocation(e.target.value)}
                  className="w-full bg-[#07172A] border border-[#1E3A5F] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#269CF0]"
                />
              </div>

              <div>
                <label className="block font-bold text-[#8FA4BD] mb-1">Session Description & Agenda</label>
                <textarea
                  rows={3}
                  placeholder="Summary of concepts covered and required preparation..."
                  value={sessionDesc}
                  onChange={(e) => setSessionDesc(e.target.value)}
                  className="w-full bg-[#07172A] border border-[#1E3A5F] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#269CF0] resize-none"
                />
              </div>

              {/* Materials List Inputs */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="font-bold text-[#8FA4BD]">Drive Materials & Resources</label>
                  <button
                    type="button"
                    onClick={handleAddMaterialRow}
                    className="text-[10px] font-bold text-[#269CF0] hover:underline"
                  >
                    + Add Link
                  </button>
                </div>

                <div className="space-y-2">
                  {materialList.map((m, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <select
                        value={m.type || "slides"}
                        onChange={(e) => {
                          const copy = [...materialList];
                          copy[idx].type = e.target.value as any;
                          setMaterialList(copy);
                        }}
                        className="w-24 bg-[#07172A] border border-[#1E3A5F] rounded-xl px-2 py-1.5 text-[11px] text-[#48D5F5] focus:outline-none"
                      >
                        <option value="slides">Slides</option>
                        <option value="video">Video</option>
                        <option value="code">Code</option>
                        <option value="dataset">Dataset</option>
                        <option value="folder">Drive Folder</option>
                      </select>

                      <input
                        type="text"
                        placeholder="Title (e.g. Slide Deck)"
                        value={m.title}
                        onChange={(e) => {
                          const copy = [...materialList];
                          copy[idx].title = e.target.value;
                          setMaterialList(copy);
                        }}
                        className="w-1/3 bg-[#07172A] border border-[#1E3A5F] rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none"
                      />

                      <input
                        type="url"
                        placeholder="https://drive.google.com/..."
                        value={m.url}
                        onChange={(e) => {
                          const copy = [...materialList];
                          copy[idx].url = e.target.value;
                          setMaterialList(copy);
                        }}
                        className="flex-1 bg-[#07172A] border border-[#1E3A5F] rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none"
                      />

                      {materialList.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveMaterialRow(idx)}
                          className="p-1.5 text-rose-400 hover:bg-rose-500/10 rounded-lg"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-[#1E3A5F] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl text-xs text-[#8FA4BD] hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl bg-[#269CF0] hover:bg-[#1E82CB] text-white text-xs font-black shadow-md cursor-pointer disabled:opacity-50"
                >
                  {submitting ? "Publishing..." : "Publish Session"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Student Rate Instructors Modal (Independent 4-Criteria Evaluation) */}
      {evalSession && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEvalSession(null);
          }}
        >
          <div
            className="w-full max-w-lg rounded-[18px] border p-6 sm:p-7 shadow-2xl max-h-[90vh] overflow-y-auto"
            style={{
              backgroundColor: "var(--sp-panel)",
              borderColor: "var(--sp-line)",
              color: "var(--sp-ink)",
            }}
          >
            <div className="flex items-start justify-between gap-3 pb-3 mb-4 border-b" style={{ borderColor: "var(--sp-line)" }}>
              <div>
                <h3 className="text-lg font-bold text-[var(--sp-ink)] flex items-center gap-2">
                  <Star className="w-5 h-5 text-[var(--sp-gold)] fill-current" />
                  Rate Instructors
                </h3>
                <p className="text-xs text-[var(--sp-muted)] mt-0.5">
                  {evalSession.title} · {evalSession.track?.name || "Track"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEvalSession(null)}
                aria-label="Close"
                className="p-1.5 rounded-lg text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {evalSuccess && (
              <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{evalSuccess}</span>
              </div>
            )}

            {evalError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 dark:text-rose-400 text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{evalError}</span>
              </div>
            )}

            <form onSubmit={handleSaveEvaluation} className="space-y-4 text-xs">
              {/* Compact 2-Column Instructor Tabs — Preserves Unsaved Drafts Across Switches */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <label className="font-semibold text-[var(--sp-muted)]">
                    Instructors ({evalSession.track?.instructors?.length || 1})
                  </label>
                  <span className="text-[11px] text-[var(--sp-muted)]">
                    Switch freely — drafts are kept until saved
                  </span>
                </div>
                {evalSession.track?.instructors && evalSession.track.instructors.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {evalSession.track.instructors.map((inst) => {
                      const roleTitle = getRoleTitle(inst.trackTeamRole);
                      const isChosen = selectedInstructor?.name === inst.name;
                      const isDirty = Boolean(evalDrafts[inst.name]?.dirty);
                      const hasEvaluated = !!existingEvaluations[inst.name];
                      return (
                        <button
                          type="button"
                          key={inst.id}
                          onClick={() => selectInstructorToRate(inst.name, roleTitle, inst.image)}
                          className="p-2.5 rounded-xl border flex items-center justify-between gap-2 cursor-pointer transition-all text-left"
                          style={{
                            backgroundColor: isChosen ? "var(--sp-chip)" : "var(--sp-bg)",
                            borderColor: isChosen ? "#ffbe3b" : "var(--sp-line)",
                          }}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {inst.image ? (
                              <img src={inst.image} alt={inst.name} className="w-8 h-8 rounded-full object-cover shrink-0" />
                            ) : (
                              <span
                                className="w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0"
                                style={{
                                  backgroundColor: isChosen ? "#ffbd38" : "var(--sp-panel)",
                                  color: isChosen ? "#07162a" : "var(--sp-gold)",
                                }}
                              >
                                {getInitials(inst.name)}
                              </span>
                            )}
                            <div className="min-w-0">
                              <span className="font-semibold text-[13px] text-[var(--sp-ink)] block truncate">
                                {inst.name}
                              </span>
                              <span className="text-[10.5px] text-[var(--sp-muted)] block truncate">
                                {roleTitle}
                              </span>
                            </div>
                          </div>
                          {isDirty ? (
                            <span className="text-[10px] font-bold text-[#946000] dark:text-[#FFBE38] bg-[#FFBE38]/15 px-2 py-0.5 rounded-full border border-[#FFBE38]/35 shrink-0">
                              Draft
                            </span>
                          ) : hasEvaluated ? (
                            <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/25 shrink-0">
                              Saved ✓
                            </span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="p-3 rounded-xl border text-[var(--sp-muted)]" style={{ backgroundColor: "var(--sp-bg)", borderColor: "var(--sp-line)" }}>
                    {selectedInstructor?.name || "Assigned Track Instructor"}
                  </p>
                )}
              </div>

              {/* Four 5-Star Rating Criteria */}
              {[
                { label: "Explanation clarity", value: clarityRating, field: "clarity" as const },
                { label: "Student interaction", value: interactionRating, field: "interaction" as const },
                { label: "Practical examples", value: examplesRating, field: "examples" as const },
                { label: "Answering questions", value: questionsRating, field: "questions" as const },
              ].map((criterion) => (
                <div key={criterion.label} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <label className="font-semibold text-[13px] text-[var(--sp-ink)]">
                    {criterion.label}
                  </label>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        type="button"
                        key={star}
                        onClick={() => updateCurrentDraft({ [criterion.field]: star })}
                        aria-label={`${criterion.label}: ${star} of 5 stars`}
                        className="w-9 h-9 rounded-lg border flex items-center justify-center transition-colors cursor-pointer"
                        style={
                          criterion.value >= star
                            ? { backgroundColor: "#ffbd38", color: "#07162a", borderColor: "#ffbd38" }
                            : { backgroundColor: "var(--sp-bg)", color: "var(--sp-muted)", borderColor: "var(--sp-line)" }
                        }
                      >
                        <Star className={`w-4 h-4 ${criterion.value >= star ? "fill-current" : ""}`} />
                      </button>
                    ))}
                  </div>
                </div>
              ))}

              {/* Optional Comment */}
              <div>
                <label className="block font-semibold text-[var(--sp-muted)] mb-1.5">
                  Comment for {selectedInstructor?.name || "Instructor"} (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Share constructive feedback for this instructor..."
                  value={feedbackText}
                  onChange={(e) => updateCurrentDraft({ feedback: e.target.value })}
                  className="w-full rounded-xl border px-3.5 py-2.5 text-xs focus:outline-none focus:border-[#ffbe3b] resize-none"
                  style={{
                    backgroundColor: "var(--sp-bg)",
                    borderColor: "var(--sp-line)",
                    color: "var(--sp-ink)",
                  }}
                />
              </div>

              <div className="pt-3 flex items-center justify-between gap-2.5 border-t" style={{ borderColor: "var(--sp-line)" }}>
                <span className="text-[11px] text-[var(--sp-muted)]">
                  {Object.values(evalDrafts).filter((d) => d.dirty).length > 1
                    ? `${Object.values(evalDrafts).filter((d) => d.dirty).length} instructors ready to save`
                    : ""}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEvalSession(null)}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={savingEval}
                    className="sp-btn text-xs py-2.5 px-5 cursor-pointer disabled:opacity-50"
                  >
                    {savingEval
                      ? "Saving..."
                      : Object.values(evalDrafts).filter((d) => d.dirty).length > 1
                      ? `Save All Ratings (${Object.values(evalDrafts).filter((d) => d.dirty).length})`
                      : existingEvaluations[selectedInstructor?.name || ""]
                      ? "Update Rating"
                      : "Save Rating"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Overall Evaluations Audit Modal */}
      {showAuditModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0D1D32] border border-[#E5A93C]/40 rounded-3xl p-6 sm:p-8 max-w-4xl w-full shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#1E3A5F]">
              <div className="flex items-center gap-2.5">
                <span className="p-2.5 rounded-xl bg-[#E5A93C]/20 text-[#E5A93C] border border-[#E5A93C]/30">
                  <Star className="w-5 h-5 fill-current" />
                </span>
                <div>
                  <h3 className="text-xl font-black text-white">Student Evaluations & Teaching Quality Audit</h3>
                  <p className="text-xs text-[#E5A93C] font-semibold">
                    لوحة حصرية للإدارة لمتابعة تقييمات الطلاب لكل محاضرة ومدرب
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowAuditModal(false)}
                className="p-1 rounded-lg text-[#8FA4BD] hover:text-white text-lg font-bold"
              >
                ✕
              </button>
            </div>

            {/* Quick Metrics (Dynamically filtered by selected Track) */}
            {(() => {
              const activeInstructors = instructorReports.filter((inst) => {
                if (auditTrackFilter === "ALL") return true;
                const targetTrack = tracks.find((t) => t.id === auditTrackFilter);
                return (
                  targetTrack &&
                  inst.trackName.toLowerCase().trim() === targetTrack.name.toLowerCase().trim()
                );
              });

              const totalEvals = activeInstructors.reduce((s, i) => s + i.totalReviews, 0);
              const computedAvg =
                activeInstructors.length > 0
                  ? (activeInstructors.reduce((s, i) => s + i.avgOverall, 0) / activeInstructors.length).toFixed(1)
                  : "0.0";
              const staffCount = activeInstructors.length;

              return (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
                  <div className="p-4 bg-[#07172A] border border-[#1E3A5F] rounded-2xl text-center">
                    <span className="text-[10px] uppercase font-bold text-[#8FA4BD] block">
                      {auditTrackFilter === "ALL" ? "Overall Academy Average" : "Track Average Rating"}
                    </span>
                    <span className="text-2xl font-black text-[#E5A93C] mt-1 block">★ {computedAvg} / 5.0</span>
                  </div>
                  <div className="p-4 bg-[#07172A] border border-[#1E3A5F] rounded-2xl text-center">
                    <span className="text-[10px] uppercase font-bold text-[#8FA4BD] block">Total Evaluations Submitted</span>
                    <span className="text-2xl font-black text-[#48D5F5] mt-1 block">
                      {totalEvals} Feedback Records
                    </span>
                  </div>
                  <div className="p-4 bg-[#07172A] border border-[#1E3A5F] rounded-2xl text-center">
                    <span className="text-[10px] uppercase font-bold text-[#8FA4BD] block">Evaluated Staff Members</span>
                    <span className="text-2xl font-black text-emerald-400 mt-1 block">
                      {staffCount} Instructors
                    </span>
                  </div>
                </div>
              );
            })()}

            {/* Track Selector inside Audit Modal */}
            <div className="flex items-center gap-1.5 mb-4 bg-[#07172A] p-2 rounded-2xl border border-[#1E3A5F] overflow-x-auto">
              <span className="text-[10px] font-black text-[#8FA4BD] px-2 uppercase flex-shrink-0">
                Filter Track:
              </span>
              <button
                onClick={() => setAuditTrackFilter("ALL")}
                className={`px-3 py-1 rounded-xl text-xs font-bold transition-all flex-shrink-0 cursor-pointer ${
                  auditTrackFilter === "ALL"
                    ? "bg-[#269CF0] text-white shadow-sm"
                    : "text-[#8FA4BD] hover:text-white"
                }`}
              >
                All Tracks
              </button>
              {tracks.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setAuditTrackFilter(t.id)}
                  className={`px-3 py-1 rounded-xl text-xs font-bold transition-all flex-shrink-0 cursor-pointer ${
                    auditTrackFilter === t.id
                      ? "bg-[#269CF0] text-white shadow-sm"
                      : "text-[#8FA4BD] hover:text-white"
                  }`}
                >
                  {t.name}
                </button>
              ))}
            </div>

            {/* Sub-tab selection */}
            <div className="flex items-center gap-2 mb-4 border-b border-[#1E3A5F] pb-3">
              <button
                onClick={() => setAuditSubTab("instructors")}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  auditSubTab === "instructors"
                    ? "bg-[#269CF0] text-white shadow-md"
                    : "bg-[#07172A] text-[#8FA4BD] hover:text-white border border-[#1E3A5F]"
                }`}
              >
                👤 Instructor Performance (تقييم الهيد والفايس والكور)
              </button>
              <button
                onClick={() => setAuditSubTab("sessions")}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  auditSubTab === "sessions"
                    ? "bg-[#269CF0] text-white shadow-md"
                    : "bg-[#07172A] text-[#8FA4BD] hover:text-white border border-[#1E3A5F]"
                }`}
              >
                📚 Per-Lecture Breakdown (تقييم كل محاضرة)
              </button>
            </div>

            {loadingReports ? (
              <div className="p-12 text-center text-xs text-[#8FA4BD]">Loading evaluation statistics...</div>
            ) : auditSubTab === "instructors" ? (
              <div className="space-y-4">
                {(() => {
                  const filtered = instructorReports.filter((inst) => {
                    if (auditTrackFilter === "ALL") return true;
                    const targetTrack = tracks.find((t) => t.id === auditTrackFilter);
                    return (
                      targetTrack &&
                      inst.trackName.toLowerCase().trim() === targetTrack.name.toLowerCase().trim()
                    );
                  });

                  if (filtered.length === 0) {
                    return (
                      <p className="p-8 text-center text-xs text-[#8FA4BD] bg-[#07172A] rounded-2xl border border-[#1E3A5F]">
                        No instructor evaluations submitted yet for this track.
                      </p>
                    );
                  }

                  return filtered.map((inst, idx) => (
                    <div key={idx} className="p-4 rounded-2xl bg-[#F8F6F0] dark:bg-[#07172A] border border-[#E2D7C3] dark:border-[#1E3A5F] space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h4 className="font-bold text-sm text-[#0F172A] dark:text-white flex items-center gap-2">
                            <span>{inst.instructorName}</span>
                            <span className="px-2 py-0.5 rounded text-[10px] font-black bg-[#E5A93C]/20 text-[#E5A93C] border border-[#E5A93C]/30 uppercase">
                              {inst.instructorRole}
                            </span>
                          </h4>
                          <span className="text-[11px] text-[#64748B] dark:text-[#8FA4BD]">{inst.trackName}</span>
                        </div>
                        <div className="flex items-center gap-3 font-mono text-xs text-[#0F172A] dark:text-[#F5F7FB]">
                          <span className="bg-white dark:bg-[#10243C] px-3 py-1 rounded-lg border border-[#E2D7C3] dark:border-[#1E3A5F]">
                            Clarity: <strong className="text-[#E5A93C]">★ {inst.avgClarity}</strong>
                          </span>
                          <span className="bg-white dark:bg-[#10243C] px-3 py-1 rounded-lg border border-[#E2D7C3] dark:border-[#1E3A5F]">
                            Materials: <strong className="text-[#269CF0]">★ {inst.avgMaterial}</strong>
                          </span>
                          <span className="bg-emerald-500/15 px-3 py-1 rounded-lg border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 font-black">
                            Overall: ★ {inst.avgOverall} ({inst.totalReviews} reviews)
                          </span>
                        </div>
                      </div>

                      {inst.feedbacks && inst.feedbacks.length > 0 && (
                        <div className="pt-2 border-t border-[#E2D7C3] dark:border-[#1E3A5F]/60 space-y-1.5">
                          <span className="text-[10px] font-bold text-[#64748B] dark:text-[#8FA4BD] uppercase block">
                            Student Written Comments:
                          </span>
                          <div className="space-y-1.5 max-h-36 overflow-y-auto">
                            {inst.feedbacks.map((f: any, fIdx: number) => (
                              <div key={fIdx} className="p-2 rounded-xl bg-white dark:bg-[#0D1D32] border border-[#E2D7C3] dark:border-[#1E3A5F] text-[11px]">
                                <div className="flex justify-between items-center text-[10px] text-[#64748B] dark:text-[#8FA4BD] mb-0.5">
                                  <div className="flex items-center gap-1.5 truncate">
                                    <span>{f.sessionTitle} •</span>
                                    <strong className="text-[#0F172A] dark:text-white font-bold">{f.studentName || "Student"}</strong>
                                    {f.studentEmail && (
                                      <span className="text-[9px] text-[#1D6FB8] dark:text-[#48D5F5] font-mono">({f.studentEmail})</span>
                                    )}
                                  </div>
                                  <span className="text-[#E5A93C] font-black flex-shrink-0">★ {f.overall}</span>
                                </div>
                                <p className="text-slate-700 dark:text-slate-200 italic">&ldquo;{f.comment}&rdquo;</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ));
                })()}
              </div>
            ) : (
              <div className="space-y-3">
                {(() => {
                  const filtered = sessionsReports.filter((sess) => {
                    if (auditTrackFilter === "ALL") return true;
                    const targetTrack = tracks.find((t) => t.id === auditTrackFilter);
                    return (
                      targetTrack &&
                      sess.trackName.toLowerCase().trim() === targetTrack.name.toLowerCase().trim()
                    );
                  });

                  if (filtered.length === 0) {
                    return (
                      <p className="p-8 text-center text-xs text-[#64748B] dark:text-[#8FA4BD] bg-[#F8F6F0] dark:bg-[#07172A] rounded-2xl border border-[#E2D7C3] dark:border-[#1E3A5F]">
                        No per-lecture evaluations submitted yet for this track.
                      </p>
                    );
                  }

                  return filtered.map((sess: any, idx: number) => (
                    <div key={idx} className="p-4 rounded-2xl bg-[#F8F6F0] dark:bg-[#07172A] border border-[#E2D7C3] dark:border-[#1E3A5F] space-y-3 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h4 className="font-bold text-[#0F172A] dark:text-white text-sm">{sess.sessionTitle}</h4>
                          <span className="text-[11px] text-[#64748B] dark:text-[#8FA4BD]">{sess.trackName} • {sess.date}</span>
                        </div>
                        <div className="flex items-center gap-2 font-mono text-[#0F172A] dark:text-[#F5F7FB]">
                          <span className="bg-white dark:bg-[#10243C] px-2.5 py-1 rounded-lg border border-[#E2D7C3] dark:border-[#1E3A5F] text-[11px]">
                            Clarity: <strong className="text-[#E5A93C]">★ {sess.avgClarity}</strong>
                          </span>
                          <span className="bg-white dark:bg-[#10243C] px-2.5 py-1 rounded-lg border border-[#E2D7C3] dark:border-[#1E3A5F] text-[11px]">
                            Material: <strong className="text-[#269CF0]">★ {sess.avgMaterial}</strong>
                          </span>
                          <span className="bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 px-2.5 py-1 rounded-lg font-black text-xs">
                            Overall: ★ {sess.avgOverall} ({sess.totalReviews} reviews)
                          </span>
                        </div>
                      </div>

                      {sess.feedbacks && sess.feedbacks.length > 0 && (
                        <div className="pt-2 border-t border-[#E2D7C3] dark:border-[#1E3A5F]/60 space-y-1.5">
                          <span className="text-[10px] font-bold text-[#64748B] dark:text-[#8FA4BD] uppercase block">
                            Student Reviews for this Lecture ({sess.feedbacks.length}):
                          </span>
                          <div className="space-y-1.5 max-h-40 overflow-y-auto">
                            {sess.feedbacks.map((f: any, fIdx: number) => (
                              <div key={fIdx} className="p-2.5 rounded-xl bg-white dark:bg-[#0D1D32] border border-[#E2D7C3] dark:border-[#1E3A5F] text-[11px]">
                                <div className="flex justify-between items-center text-[10px] text-[#64748B] dark:text-[#8FA4BD] mb-1">
                                  <div className="flex items-center gap-1.5 truncate">
                                    <strong className="text-[#0F172A] dark:text-white font-bold">{f.studentName || "Student"}</strong>
                                    {f.studentEmail && (
                                      <span className="text-[9px] text-[#1D6FB8] dark:text-[#48D5F5] font-mono">({f.studentEmail})</span>
                                    )}
                                    {f.instructorName && (
                                      <span className="text-[9px] text-[#E5A93C] bg-[#E5A93C]/10 px-1.5 py-0.2 rounded border border-[#E5A93C]/20">
                                        Rated: {f.instructorName}
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-1.5 font-mono text-[10px]">
                                    <span>Clarity: <strong className="text-[#E5A93C]">★{f.clarity}</strong></span>
                                    <span>Mat: <strong className="text-[#269CF0]">★{f.material}</strong></span>
                                    <span className="text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-500/10 px-1.5 rounded">★{f.overall}</span>
                                  </div>
                                </div>
                                {f.comment && (
                                  <p className="text-slate-700 dark:text-slate-200 italic mt-0.5">&ldquo;{f.comment}&rdquo;</p>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ));
                })()}
              </div>
            )}

            <div className="pt-4 border-t border-[#1E3A5F] flex justify-end mt-6">
              <button
                onClick={() => setShowAuditModal(false)}
                className="px-5 py-2 rounded-xl bg-[#269CF0] text-white font-bold text-xs"
              >
                Close Audit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
