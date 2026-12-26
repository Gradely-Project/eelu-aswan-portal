"use client";

import { useEffect, useState } from "react";
import TopNav from "@/components/TopNav";
import Sidebar from "@/components/Sidebar";
import Link from "next/link";
import {
  FileCheck2,
  Clock,
  ExternalLink,
  Plus,
  Users,
  CheckCircle,
  AlertCircle,
  Lock,
  Unlock,
  Trash2,
  ArrowRight,
  FolderOpen,
  ShieldCheck,
  Layers,
} from "lucide-react";

interface TaskItem {
  id: string;
  trackId: string;
  title: string;
  description: string;
  maxScore: number;
  deadline: string;
  isClosed: boolean;
  materialsLink: string | null;
  createdById?: string | null;
  createdByName?: string | null;
  createdByRole?: string | null;
  exceptions?: string | null;
  track?: {
    id: string;
    name: string;
  };
  isPastDeadline: boolean;
  isSubmissionLocked: boolean;
  hasException?: boolean;
  _count: {
    submissions: number;
  };
  mySubmission?: {
    id: string;
    solutionLink: string;
    score: number | null;
    feedback: string | null;
    submittedAt: string;
  } | null;
}

interface Track {
  id: string;
  name: string;
}

interface UserData {
  id: string;
  name: string;
  role: string;
  assignedTrackId?: string | null;
  enrollments?: Array<{ trackId: string; track: { id: string; name: string } }>;
}

const toLocalInputDateTime = (isoOrDate: string | Date) => {
  if (!isoOrDate) return "";
  const d = new Date(isoOrDate);
  if (isNaN(d.getTime())) return "";
  const pad = (n: number) => n.toString().padStart(2, "0");
  const year = d.getFullYear();
  const month = pad(d.getMonth() + 1);
  const day = pad(d.getDate());
  const hours = pad(d.getHours());
  const minutes = pad(d.getMinutes());
  return `${year}-${month}-${day}T${hours}:${minutes}`;
};

const localInputToISO = (val: string) => {
  if (!val) return "";
  const d = new Date(val);
  return isNaN(d.getTime()) ? val : d.toISOString();
};

export default function TasksPage() {
  const [user, setUser] = useState<UserData | null>(null);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [selectedTrackId, setSelectedTrackId] = useState<string>("ALL");
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Add Task Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [maxScore, setMaxScore] = useState(100);
  const [deadline, setDeadline] = useState("");
  const [materialsLink, setMaterialsLink] = useState("");
  const [targetTrackId, setTargetTrackId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Extend Deadline Modal
  const [extendModalTask, setExtendModalTask] = useState<TaskItem | null>(null);
  const [newDeadline, setNewDeadline] = useState("");

  // Edit Task Modal
  const [editTask, setEditTask] = useState<TaskItem | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editMaxScore, setEditMaxScore] = useState(100);
  const [editDeadline, setEditDeadline] = useState("");
  const [editMaterialsLink, setEditMaterialsLink] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  // Student Exception Modal
  const [exceptionTask, setExceptionTask] = useState<TaskItem | null>(null);
  const [exceptionStudentId, setExceptionStudentId] = useState("");
  const [exceptionUntil, setExceptionUntil] = useState("");
  const [trackStudentsForException, setTrackStudentsForException] = useState<any[]>([]);
  const [loadingTrackStudents, setLoadingTrackStudents] = useState(false);
  const [savingException, setSavingException] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data) => {
        setUser(data.user);
        fetch("/api/tracks")
          .then((tRes) => tRes.json())
          .then((tData) => {
            const list = tData.tracks || [];
            setTracks(list);
            if (data.user?.assignedTrackId) {
              setSelectedTrackId(data.user.assignedTrackId);
              setTargetTrackId(data.user.assignedTrackId);
            } else if (list.length > 0) {
              setTargetTrackId(list[0].id);
            }
          });
      })
      .catch((e) => console.error(e));
  }, []);

  const fetchTasks = async (trkId: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/tasks?trackId=${trkId}`);
      const data = await res.json();
      setTasks(data.tasks || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks(selectedTrackId);
  }, [selectedTrackId]);

  const canEdit =
    user?.role === "ADMIN" ||
    user?.role === "CHAIR_PERSON" ||
    (user?.role === "INSTRUCTOR" && (selectedTrackId === "ALL" || user?.assignedTrackId === selectedTrackId));

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalTrackId = user?.assignedTrackId || targetTrackId;
    if (!finalTrackId) return;

    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trackId: finalTrackId,
          title,
          description,
          maxScore,
          deadline: localInputToISO(deadline),
          materialsLink,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to create task.");
        setSubmitting(false);
        return;
      }

      setShowAddModal(false);
      setTitle("");
      setDescription("");
      setMaxScore(100);
      setDeadline("");
      setMaterialsLink("");
      await fetchTasks(selectedTrackId);
    } catch {
      setError("Network error.");
    } finally {
      setSubmitting(false);
    }
  };

  const toggleTaskClosed = async (task: TaskItem) => {
    try {
      const res = await fetch(`/api/tasks/${task.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isClosed: !task.isClosed }),
      });
      if (res.ok) await fetchTasks(selectedTrackId);
    } catch {
      alert("Network error.");
    }
  };

  const handleExtendDeadline = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!extendModalTask || !newDeadline) return;

    try {
      const res = await fetch(`/api/tasks/${extendModalTask.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          deadline: localInputToISO(newDeadline),
          isClosed: false,
        }),
      });

      if (res.ok) {
        setExtendModalTask(null);
        await fetchTasks(selectedTrackId);
      } else {
        alert("Failed to extend deadline.");
      }
    } catch {
      alert("Network error.");
    }
  };

  const handleDeleteTask = async (taskId: string, taskTitle: string) => {
    if (!confirm(`Are you sure you want to permanently delete task "${taskTitle}"?`)) return;
    try {
      const res = await fetch(`/api/tasks/${taskId}`, { method: "DELETE" });
      if (res.ok) {
        setTasks((prev) => prev.filter((t) => t.id !== taskId));
      } else {
        alert("Failed to delete task.");
      }
    } catch {
      alert("Network error.");
    }
  };

  const handleOpenEdit = (t: TaskItem) => {
    setEditTask(t);
    setEditTitle(t.title);
    setEditDescription(t.description);
    setEditMaxScore(t.maxScore);
    try {
      setEditDeadline(toLocalInputDateTime(t.deadline));
    } catch {
      setEditDeadline("");
    }
    setEditMaterialsLink(t.materialsLink || "");
  };

  const handleSaveEditTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTask) return;
    setSavingEdit(true);
    try {
      const res = await fetch(`/api/tasks/${editTask.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editTitle,
          description: editDescription,
          maxScore: editMaxScore,
          deadline: localInputToISO(editDeadline),
          materialsLink: editMaterialsLink,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setTasks((prev) => prev.map((t) => (t.id === editTask.id ? { ...t, ...data.task } : t)));
        setEditTask(null);
      } else {
        alert(data.error || "Failed to update task.");
      }
    } catch {
      alert("Network error.");
    } finally {
      setSavingEdit(false);
    }
  };

  const openExceptionModal = async (task: TaskItem) => {
    setExceptionTask(task);
    setExceptionStudentId("");
    // Default extension: 3 days after original deadline (or now if past)
    const baseDate = new Date(task.deadline) > new Date() ? new Date(task.deadline) : new Date();
    const extDate = new Date(baseDate.getTime() + 3 * 24 * 60 * 60 * 1000);
    const offset = extDate.getTimezoneOffset() * 60000;
    setExceptionUntil(new Date(extDate.getTime() - offset).toISOString().slice(0, 16));

    setLoadingTrackStudents(true);
    try {
      const res = await fetch(`/api/admin/pending-students?trackId=${task.trackId}&status=APPROVED`);
      const data = await res.json();
      const stds = data.students || [];
      setTrackStudentsForException(stds);
      if (stds.length > 0) {
        setExceptionStudentId(stds[0].id);
      }
    } catch {
      setTrackStudentsForException([]);
    } finally {
      setLoadingTrackStudents(false);
    }
  };

  const handleSaveException = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!exceptionTask || !exceptionStudentId) return;

    const student = trackStudentsForException.find((s) => s.id === exceptionStudentId);
    if (!student) return;

    setSavingException(true);
    try {
      let currentExceptions: any[] = [];
      try {
        currentExceptions = exceptionTask.exceptions ? JSON.parse(exceptionTask.exceptions) : [];
      } catch {}

      const newEx = {
        studentId: student.id,
        studentName: student.name,
        studentEmail: student.email,
        until: new Date(exceptionUntil).toISOString(),
      };

      const updated = currentExceptions
        .filter((ex: any) =>
          typeof ex === "string"
            ? ex.toLowerCase() !== student.email.toLowerCase() && ex !== student.id
            : ex?.studentId !== student.id
        )
        .concat(newEx);

      const res = await fetch(`/api/tasks/${exceptionTask.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          exceptions: JSON.stringify(updated),
        }),
      });

      if (res.ok) {
        setTasks((prev) =>
          prev.map((t) => (t.id === exceptionTask.id ? { ...t, exceptions: JSON.stringify(updated) } : t))
        );
        alert(`تم تمديد موعد التسليم بنجاح للطالب: ${student.name}`);
        setExceptionTask(null);
        setExceptionStudentId("");
      } else {
        alert("Failed to grant exception.");
      }
    } catch {
      alert("Network error.");
    } finally {
      setSavingException(false);
    }
  };

  return (
    <div className="min-h-screen portal-ambient-bg bg-[#F7F6F2] dark:bg-[#071526] text-[#071526] dark:text-[#F5F7FA] flex flex-col font-sans transition-colors duration-200">
      <TopNav selectedTrackId={selectedTrackId} onTrackChange={(id) => setSelectedTrackId(id)} />

      <div className="flex flex-1">
        <Sidebar userRole={user?.role} />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto w-full">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-[10px] font-black text-[#E5A93C] uppercase tracking-wider block mb-1">
                ACADEMIC SUBMISSIONS
              </span>
              <h1 className="text-2xl sm:text-3xl font-black text-[#F5F7FB] flex items-center gap-2">
                <FileCheck2 className="w-7 h-7 text-emerald-400" />
                Tasks & Assignment Hub
              </h1>
              <p className="text-xs text-[#8FA4BD] font-medium mt-0.5">
                Submit assignments via Google Drive links, monitor countdown deadlines, and grade student submissions.
              </p>
            </div>

            {canEdit && (
              <button
                onClick={() => {
                  setError(null);
                  setShowAddModal(true);
                }}
                className="px-5 py-2.5 rounded-xl bg-[#269CF0] hover:bg-[#1E82CB] text-white font-black text-xs shadow-md transition-all flex items-center gap-2 cursor-pointer self-start sm:self-auto"
              >
                <Plus className="w-4 h-4" />
                Create New Task
              </button>
            )}
          </div>

          {/* Student Multi-Track Quick Filter Chips */}
          {user?.role === "STUDENT" && user?.enrollments && user.enrollments.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <span className="text-xs font-bold text-[#8FA4BD] flex items-center gap-1.5 whitespace-nowrap">
                <Layers className="w-3.5 h-3.5 text-emerald-400" /> Filter By Track:
              </span>
              <button
                onClick={() => setSelectedTrackId("ALL")}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  selectedTrackId === "ALL"
                    ? "bg-[#269CF0] text-white shadow-sm"
                    : "bg-[#0D1D32] border border-[#1E3A5F] text-[#8FA4BD] hover:text-white"
                }`}
              >
                All My Tracks ({user.enrollments.length})
              </button>
              {user.enrollments.map((en) => (
                <button
                  key={en.track.id}
                  onClick={() => setSelectedTrackId(en.track.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                    selectedTrackId === en.track.id
                      ? "bg-[#269CF0] text-white shadow-sm"
                      : "bg-[#0D1D32] border border-[#1E3A5F] text-[#8FA4BD] hover:text-white"
                  }`}
                >
                  {en.track.name}
                </button>
              ))}
            </div>
          )}

          {/* Tasks Grid */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-60 bg-[#0D1D32] rounded-3xl animate-pulse" />
              ))}
            </div>
          ) : tasks.length === 0 ? (
            <div className="bg-[#0D1D32] border border-[#1E3A5F] rounded-3xl p-12 text-center">
              <FileCheck2 className="w-12 h-12 text-[#8FA4BD] mx-auto mb-3 opacity-50" />
              <h3 className="font-bold text-base text-[#F5F7FB]">No active tasks found</h3>
              <p className="text-xs text-[#8FA4BD] mt-1 mb-4">
                {canEdit ? "Publish the first assignment for students." : "Assignments will appear once published by instructors."}
              </p>
              {canEdit && (
                <button
                  onClick={() => setShowAddModal(true)}
                  className="px-4 py-2 rounded-xl bg-[#269CF0] text-white font-bold text-xs"
                >
                  Create Task Now
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {tasks.map((task) => {
                const deadlineDate = new Date(task.deadline);

                return (
                  <div
                    key={task.id}
                    className="bg-[#0D1D32] border border-[#1E3A5F] rounded-3xl p-6 sm:p-7 shadow-sm hover:border-[#269CF0] transition-all flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          {task.isSubmissionLocked ? (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center gap-1">
                              <Lock className="w-3 h-3" />
                              LOCKED (DEADLINE CLOSED)
                            </span>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                              <Unlock className="w-3 h-3" />
                              SUBMISSIONS OPEN
                            </span>
                          )}
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-[#269CF0]/20 text-[#48D5F5] border border-[#269CF0]/30">
                            {task.maxScore} PTS
                          </span>
                        </div>
                      </div>

                      <h3 className="text-lg font-black text-[#F5F7FB] mb-2">{task.title}</h3>
                      <p className="text-xs text-[#8FA4BD] mb-4 line-clamp-3 leading-relaxed">
                        {task.description}
                      </p>

                      <div className="bg-[#07172A] p-3 rounded-2xl border border-[#1E3A5F] mb-4 space-y-1.5 text-xs text-[#8FA4BD]">
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-rose-400" />
                          <span className="font-bold text-[#F5F7FB]">Deadline:</span>
                          <span className="font-mono">
                            {deadlineDate.toLocaleString("en-US", {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                              hour12: true,
                            })}
                          </span>
                        </div>
                        {task.materialsLink && (
                          <div className="flex items-center gap-1.5 pt-1">
                            <FolderOpen className="w-3.5 h-3.5 text-[#269CF0]" />
                            <a
                              href={task.materialsLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[#48D5F5] hover:underline font-bold inline-flex items-center gap-1"
                            >
                              Open Task Guide / Starter Kit
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          </div>
                        )}
                      </div>

                      {/* Admin & Chair visibility: Who created this task */}
                      {(user?.role === "ADMIN" || user?.role === "CHAIR_PERSON") && (task.createdByName || task.createdByRole) && (
                        <div className="mb-4 px-3.5 py-2 rounded-2xl bg-[#07172A] border border-[#1E3A5F] flex items-center justify-between text-xs">
                          <span className="text-[#8FA4BD] font-medium">Added By:</span>
                          <div className="flex items-center gap-1.5 font-bold">
                            <span className="text-[#F5F7FB]">👤 {task.createdByName}</span>
                            <span className="px-2 py-0.5 rounded text-[10px] bg-[#E5A93C]/20 text-[#E5A93C] border border-[#E5A93C]/30 uppercase">
                              {task.createdByRole}
                            </span>
                          </div>
                        </div>
                      )}

                      {/* Student view banner */}
                      {user?.role === "STUDENT" && (
                        <div className="mb-4 p-3 rounded-xl border text-xs">
                          {task.mySubmission ? (
                            <div className="flex items-center justify-between text-emerald-400 bg-emerald-500/10 border-emerald-500/30 p-2 rounded-lg">
                              <span className="font-bold flex items-center gap-1.5">
                                <CheckCircle className="w-4 h-4" />
                                Solution Submitted
                              </span>
                              {task.mySubmission.score !== null ? (
                                <span className="font-black bg-emerald-500/20 px-2 py-0.5 rounded text-emerald-300">
                                  Score: {task.mySubmission.score} / {task.maxScore}
                                </span>
                              ) : (
                                <span className="text-[#8FA4BD] text-[10px]">Pending Grading</span>
                              )}
                            </div>
                          ) : (
                            <div className="text-amber-400 bg-[#E5A93C]/10 border-[#E5A93C]/30 p-2 rounded-lg flex items-center justify-between font-bold">
                              <span>Not submitted yet</span>
                              {task.isSubmissionLocked && <span className="text-rose-400">Deadline Missed</span>}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="pt-4 border-t border-[#1E3A5F] flex items-center justify-between">
                      {canEdit ? (
                        <>
                          <span className="text-xs text-[#8FA4BD] font-bold">
                            {task._count.submissions} Submissions
                          </span>
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              onClick={() => {
                                setExtendModalTask(task);
                                setNewDeadline("");
                              }}
                              className="px-2.5 py-1.5 rounded-xl bg-[#07172A] hover:bg-[#10243C] text-[#8FA4BD] hover:text-white font-bold text-xs border border-[#1E3A5F]"
                              title="Extend general deadline"
                            >
                              Extend
                            </button>
                            <button
                              onClick={() => openExceptionModal(task)}
                              className="px-2.5 py-1.5 rounded-xl bg-[#07172A] hover:bg-[#10243C] text-[#E5A93C] font-bold text-xs border border-[#E5A93C]/30 cursor-pointer"
                              title="Grant exception to specific student"
                            >
                              Exception
                            </button>
                            <button
                              onClick={() => handleOpenEdit(task)}
                              className="px-2.5 py-1.5 rounded-xl bg-[#07172A] hover:bg-[#10243C] text-[#48D5F5] font-bold text-xs border border-[#269CF0]/30"
                              title="Edit task title, description & score"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleDeleteTask(task.id, task.title)}
                              className="px-2.5 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 font-bold text-xs border border-rose-500/30"
                              title="Delete task"
                            >
                              Delete
                            </button>
                            <Link
                              href={`/tasks/${task.id}`}
                              className="px-3.5 py-1.5 rounded-xl bg-[#269CF0] hover:bg-[#1E82CB] text-white font-bold text-xs shadow-sm transition-all flex items-center gap-1.5"
                            >
                              Grade ({task._count.submissions})
                              <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                          </div>
                        </>
                      ) : (
                        <Link
                          href={`/tasks/${task.id}`}
                          className={`w-full py-2.5 rounded-xl font-black text-xs text-center transition-all ${
                            task.mySubmission
                              ? "bg-[#07172A] text-[#F5F7FB] border border-[#1E3A5F] hover:bg-[#10243C]"
                              : task.isSubmissionLocked
                              ? "bg-[#07172A] text-[#8FA4BD] border border-[#1E3A5F] cursor-not-allowed"
                              : "bg-[#269CF0] hover:bg-[#1E82CB] text-white"
                          }`}
                        >
                          {task.mySubmission ? "Review My Submission" : "Submit Google Drive Solution →"}
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Add Task Modal */}
          {showAddModal && (
            <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-[#0D1D32] border border-[#1E3A5F] rounded-3xl p-6 sm:p-8 max-w-xl w-full shadow-2xl max-h-[90vh] overflow-y-auto">
                <h3 className="text-xl font-black text-[#F5F7FB] mb-2 flex items-center gap-2">
                  <FileCheck2 className="w-5 h-5 text-[#269CF0]" />
                  Create New Track Assignment
                </h3>

                {error && (
                  <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-bold">
                    {error}
                  </div>
                )}

                <form onSubmit={handleCreateTask} className="space-y-4 text-xs">
                  {!user?.assignedTrackId && (
                    <div>
                      <label className="block font-bold text-[#8FA4BD] mb-1">Target Track *</label>
                      <select
                        value={targetTrackId}
                        onChange={(e) => setTargetTrackId(e.target.value)}
                        required
                        className="w-full bg-[#07172A] border border-[#1E3A5F] rounded-xl px-4 py-2 text-xs text-[#F5F7FB] focus:outline-none focus:border-[#269CF0]"
                      >
                        {tracks.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div>
                    <label className="block font-bold text-[#8FA4BD] mb-1">Task Title *</label>
                    <input
                      type="text"
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Project 1: Responsive E-Commerce Landing Page"
                      className="w-full bg-[#07172A] border border-[#1E3A5F] rounded-xl px-4 py-2.5 text-xs text-[#F5F7FB] focus:outline-none focus:border-[#269CF0]"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-[#8FA4BD] mb-1">Description & Deliverables *</label>
                    <textarea
                      rows={4}
                      required
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Specify requirements, technologies, and what students must include in their Drive upload..."
                      className="w-full bg-[#07172A] border border-[#1E3A5F] rounded-xl px-4 py-2 text-xs text-[#F5F7FB] focus:outline-none focus:border-[#269CF0] resize-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-[#8FA4BD] mb-1">Max Score *</label>
                      <input
                        type="number"
                        min={1}
                        required
                        value={maxScore}
                        onChange={(e) => setMaxScore(Number(e.target.value))}
                        className="w-full bg-[#07172A] border border-[#1E3A5F] rounded-xl px-4 py-2 text-xs text-[#F5F7FB] focus:outline-none focus:border-[#269CF0]"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-[#8FA4BD] mb-1">Deadline Date & Time *</label>
                      <input
                        type="datetime-local"
                        required
                        value={deadline}
                        onChange={(e) => setDeadline(e.target.value)}
                        className="w-full bg-[#07172A] border border-[#1E3A5F] rounded-xl px-4 py-2 text-xs text-[#F5F7FB] focus:outline-none focus:border-[#269CF0]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-[#8FA4BD] mb-1">
                      Starter Kit / Template Link (Google Drive / GitHub)
                    </label>
                    <input
                      type="url"
                      value={materialsLink}
                      onChange={(e) => setMaterialsLink(e.target.value)}
                      placeholder="https://drive.google.com/..."
                      className="w-full bg-[#07172A] border border-[#1E3A5F] rounded-xl px-4 py-2 text-xs text-[#F5F7FB] focus:outline-none focus:border-[#269CF0]"
                    />
                  </div>

                  <div className="pt-4 border-t border-[#1E3A5F] flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => setShowAddModal(false)}
                      className="px-4 py-2 rounded-xl text-[#8FA4BD] hover:text-white font-bold"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-6 py-2 rounded-xl bg-[#269CF0] hover:bg-[#1E82CB] text-white font-bold"
                    >
                      {submitting ? "Publishing..." : "Publish Task"}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Extend Deadline Modal */}
          {extendModalTask && (
            <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-[#0D1D32] border border-[#1E3A5F] rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl">
                <h3 className="text-xl font-black text-[#F5F7FB] mb-2">Reopen / Extend Deadline</h3>
                <p className="text-xs text-[#8FA4BD] mb-4">Task: {extendModalTask.title}</p>
                <form onSubmit={handleExtendDeadline} className="space-y-4 text-xs">
                  <div>
                    <label className="block font-bold text-[#8FA4BD] mb-1">New Deadline *</label>
                    <input
                      type="datetime-local"
                      required
                      value={newDeadline}
                      onChange={(e) => setNewDeadline(e.target.value)}
                      className="w-full bg-[#07172A] border border-[#1E3A5F] rounded-xl px-4 py-2 text-xs text-[#F5F7FB] focus:outline-none focus:border-[#269CF0]"
                    />
                  </div>
                  <div className="pt-4 border-t border-[#1E3A5F] flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => setExtendModalTask(null)}
                      className="px-4 py-2 rounded-xl text-[#8FA4BD] hover:text-white font-bold"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                    >
                      Save & Unlock Submissions
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Edit Task Modal */}
          {editTask && (
            <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-[#0D1D32] border border-[#1E3A5F] rounded-3xl p-6 sm:p-8 max-w-xl w-full shadow-2xl max-h-[90vh] overflow-y-auto">
                <h3 className="text-xl font-black text-[#F5F7FB] mb-2 flex items-center gap-2">
                  <FileCheck2 className="w-5 h-5 text-[#269CF0]" />
                  Edit Task Details
                </h3>
                <p className="text-xs text-[#8FA4BD] mb-4">Update assignment content, score or deadline.</p>

                <form onSubmit={handleSaveEditTask} className="space-y-4 text-xs">
                  <div>
                    <label className="block font-bold text-[#8FA4BD] mb-1">Task Title *</label>
                    <input
                      type="text"
                      required
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="w-full bg-[#07172A] border border-[#1E3A5F] rounded-xl px-4 py-2.5 text-xs text-[#F5F7FB] focus:outline-none focus:border-[#269CF0]"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-[#8FA4BD] mb-1">Description & Deliverables *</label>
                    <textarea
                      rows={4}
                      required
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      className="w-full bg-[#07172A] border border-[#1E3A5F] rounded-xl px-4 py-2 text-xs text-[#F5F7FB] focus:outline-none focus:border-[#269CF0] resize-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-[#8FA4BD] mb-1">Max Score *</label>
                      <input
                        type="number"
                        min={1}
                        required
                        value={editMaxScore}
                        onChange={(e) => setEditMaxScore(Number(e.target.value))}
                        className="w-full bg-[#07172A] border border-[#1E3A5F] rounded-xl px-4 py-2 text-xs text-[#F5F7FB] focus:outline-none focus:border-[#269CF0]"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-[#8FA4BD] mb-1">Deadline Date & Time *</label>
                      <input
                        type="datetime-local"
                        required
                        value={editDeadline}
                        onChange={(e) => setEditDeadline(e.target.value)}
                        className="w-full bg-[#07172A] border border-[#1E3A5F] rounded-xl px-4 py-2 text-xs text-[#F5F7FB] focus:outline-none focus:border-[#269CF0]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-[#8FA4BD] mb-1">
                      Starter Kit / Template Link (Google Drive / GitHub)
                    </label>
                    <input
                      type="url"
                      value={editMaterialsLink}
                      onChange={(e) => setEditMaterialsLink(e.target.value)}
                      placeholder="https://drive.google.com/..."
                      className="w-full bg-[#07172A] border border-[#1E3A5F] rounded-xl px-4 py-2 text-xs text-[#F5F7FB] focus:outline-none focus:border-[#269CF0]"
                    />
                  </div>

                  <div className="pt-4 border-t border-[#1E3A5F] flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => setEditTask(null)}
                      className="px-4 py-2 rounded-xl text-[#8FA4BD] hover:text-white font-bold"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={savingEdit}
                      className="px-6 py-2 rounded-xl bg-[#269CF0] hover:bg-[#1E82CB] text-white font-bold"
                    >
                      {savingEdit ? "Saving..." : "Save Changes"}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Student Exception Modal */}
          {exceptionTask && (
            <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-[#0D1D32] border border-[#1E3A5F] rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-10 h-10 rounded-2xl bg-[#E5A93C]/20 text-[#E5A93C] border border-[#E5A93C]/30 flex items-center justify-center">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-xl font-black text-[#F5F7FB]">Grant Student Extension</h3>
                    <span className="text-xs text-[#8FA4BD]">Individual Deadline Exemption</span>
                  </div>
                </div>

                <p className="text-xs text-[#8FA4BD] mb-4">
                  Allow an enrolled student to submit after the main deadline for:{" "}
                  <strong className="text-white">{exceptionTask.title}</strong>
                </p>

                {exceptionTask.exceptions && (
                  <div className="mb-4 p-3 bg-[#07172A] rounded-xl border border-[#1E3A5F] text-xs">
                    <span className="text-[#8FA4BD] block mb-1 font-bold">Existing Exemptions Granted:</span>
                    <div className="space-y-1 max-h-24 overflow-y-auto">
                      {(() => {
                        try {
                          const parsed = JSON.parse(exceptionTask.exceptions);
                          if (Array.isArray(parsed)) {
                            return parsed.map((ex: any, idx: number) => (
                              <div key={idx} className="flex justify-between items-center text-[11px] text-[#CBD5E1]">
                                <span>{typeof ex === "string" ? ex : ex?.studentName || ex?.studentEmail}</span>
                                {typeof ex === "object" && ex?.until && (
                                  <span className="text-emerald-400 font-mono text-[10px]">
                                    until {new Date(ex.until).toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                                  </span>
                                )}
                              </div>
                            ));
                          }
                        } catch {}
                        return <span className="text-[#8FA4BD]">{exceptionTask.exceptions}</span>;
                      })()}
                    </div>
                  </div>
                )}

                {loadingTrackStudents ? (
                  <div className="p-8 text-center text-xs text-[#8FA4BD]">Loading enrolled students in track...</div>
                ) : trackStudentsForException.length === 0 ? (
                  <div className="p-6 text-center text-xs text-amber-400 bg-amber-500/10 rounded-2xl border border-amber-500/20">
                    No approved students found enrolled in this track yet.
                  </div>
                ) : (
                  <form onSubmit={handleSaveException} className="space-y-4 text-xs">
                    <div>
                      <label className="block font-bold text-[#8FA4BD] mb-1">
                        Select Enrolled Student *
                      </label>
                      <select
                        required
                        value={exceptionStudentId}
                        onChange={(e) => setExceptionStudentId(e.target.value)}
                        className="w-full bg-[#07172A] border border-[#1E3A5F] rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#E5A93C] cursor-pointer"
                      >
                        {trackStudentsForException.map((st) => (
                          <option key={st.id} value={st.id}>
                            {st.name} — ({st.email})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-[#8FA4BD] mb-1">
                        Extended Deadline (Date & Time) *
                      </label>
                      <input
                        type="datetime-local"
                        required
                        value={exceptionUntil}
                        onChange={(e) => setExceptionUntil(e.target.value)}
                        className="w-full bg-[#07172A] border border-[#1E3A5F] rounded-xl px-4 py-2 text-xs text-[#F5F7FB] focus:outline-none focus:border-[#E5A93C]"
                      >
                      </input>
                      <span className="text-[10px] text-[#8FA4BD] mt-1 block">
                        Submissions will remain unlocked for this student until this exact date & time.
                      </span>
                    </div>

                    <div className="pt-3 border-t border-[#1E3A5F] flex justify-end gap-3">
                      <button
                        type="button"
                        onClick={() => setExceptionTask(null)}
                        className="px-4 py-2 rounded-xl text-[#8FA4BD] hover:text-white font-bold cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={savingException}
                        className="px-5 py-2.5 rounded-xl bg-[#E5A93C] hover:bg-[#D4982B] text-[#050D1A] font-black cursor-pointer shadow-md disabled:opacity-50"
                      >
                        {savingException ? "Granting..." : "Grant Extension"}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
