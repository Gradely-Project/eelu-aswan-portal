"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import TopNav from "@/components/TopNav";
import TrackBadgeIcon from "@/components/TrackBadgeIcon";
import {
  GraduationCap,
  Plus,
  Building2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  List,
  LayoutGrid,
  MapPin,
  Clock,
  PlusCircle,
  CheckCircle2,
  AlertCircle,
  X,
  Trash2,
  RotateCcw,
  Copy,
  Info,
} from "lucide-react";

interface HallSlot {
  id: string;
  hallName: string;
  dayOfWeek: string;
  date?: string | null;
  timeSlot: string;
  capacity?: number | null;
  notes?: string | null;
  status: "AVAILABLE" | "BOOKED";
  bookedTrackId?: string | null;
  bookedTrackName?: string | null;
  bookedById?: string | null;
  bookedByName?: string | null;
  bookedAt?: string | null;
}

interface TrackItem {
  id: string;
  name: string;
}

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function toYmd(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

function getCairoTodayYmd(): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Africa/Cairo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  } catch {
    return toYmd(new Date());
  }
}

function parseLocalDate(ymd?: string | null): Date | null {
  if (!ymd) return null;
  const m = ymd.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function parseSlotHours(slotStr: string): number {
  try {
    const parts = slotStr.split(/[-–]/);
    if (parts.length === 2) {
      const parseTime = (tStr: string) => {
        const match = tStr.trim().match(/(\d+):?(\d*)\s*(AM|PM)?/i);
        if (!match) return 0;
        let hour = parseInt(match[1], 10);
        const mins = match[2] ? parseInt(match[2], 10) : 0;
        const ampm = (match[3] || "").toUpperCase();
        if (ampm === "PM" && hour < 12) hour += 12;
        if (ampm === "AM" && hour === 12) hour = 0;
        return hour + mins / 60;
      };
      const diff = parseTime(parts[1]) - parseTime(parts[0]);
      if (diff > 0 && diff <= 12) return Math.round(diff * 10) / 10;
    }
  } catch {}
  return 2;
}

function getTrackAccentColor(trackName?: string | null): { text: string; bg: string; border: string; bar: string } {
  const n = (trackName || "").toLowerCase();
  if (n.includes("web") || n.includes("front")) {
    return { text: "#FFBE38", bg: "rgba(255,190,56,0.12)", border: "rgba(255,190,56,0.38)", bar: "#FFBE38" };
  }
  if (n.includes("ai") || n.includes("artificial")) {
    return { text: "#7ABFFF", bg: "rgba(122,191,255,0.12)", border: "rgba(122,191,255,0.38)", bar: "#7ABFFF" };
  }
  if (n.includes("cyber") || n.includes("sec")) {
    return { text: "#5CDBB5", bg: "rgba(92,219,181,0.12)", border: "rgba(92,219,181,0.38)", bar: "#5CDBB5" };
  }
  if (n.includes("market")) {
    return { text: "#FB7185", bg: "rgba(251,113,133,0.12)", border: "rgba(251,113,133,0.38)", bar: "#FB7185" };
  }
  if (n.includes("program")) {
    return { text: "#A78BFA", bg: "rgba(167,139,250,0.12)", border: "rgba(167,139,250,0.38)", bar: "#A78BFA" };
  }
  return { text: "#FFBE38", bg: "rgba(255,190,56,0.12)", border: "rgba(255,190,56,0.35)", bar: "#FFBE38" };
}

export default function HallsAndTimetablesPage() {
  const [user, setUser] = useState<any>(null);
  const [slots, setSlots] = useState<HallSlot[]>([]);
  const [tracks, setTracks] = useState<TrackItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Main Sub-Tabs (Screens 06, 06c)
  const [activeTab, setActiveTab] = useState<"TIMETABLE" | "HOURS" | "ARCHIVE">("TIMETABLE");
  const [viewMode, setViewMode] = useState<"WEEK" | "LIST">("WEEK");

  // Filters & Period Navigation
  const [selectedHall, setSelectedHall] = useState("ALL");
  const [selectedTrackFilter, setSelectedTrackFilter] = useState("ALL");
  const [horizon, setHorizon] = useState<"ALL" | "THIS_WEEK" | "NEXT_WEEK" | "RANGE">("ALL");
  const [weekOffset, setWeekOffset] = useState(0);
  const [rangeStart, setRangeStart] = useState("");
  const [rangeEnd, setRangeEnd] = useState("");

  // Drawers & Modals
  const [reserveSlot, setReserveSlot] = useState<HallSlot | null>(null);
  const [reserveTrackId, setReserveTrackId] = useState("");
  const [reserveRepeatMode, setReserveRepeatMode] = useState<"ONCE" | "WEEKLY">("ONCE");
  const [reserveLastDate, setReserveLastDate] = useState("");
  const [broadcastAnnouncement, setBroadcastAnnouncement] = useState(true);
  const [bookingBusy, setBookingBusy] = useState(false);

  const [detailSlot, setDetailSlot] = useState<HallSlot | null>(null);

  // Add Hall / Slot Drawer (for ADMIN, CHAIR_PERSON, VICE_CHAIR)
  const [showAddModal, setShowAddModal] = useState(false);
  const [hallName, setHallName] = useState("Lab 1");
  const [dayOfWeek, setDayOfWeek] = useState("Sunday");
  const [slotDate, setSlotDate] = useState(getCairoTodayYmd());
  const [timeSlot, setTimeSlot] = useState("10:00 AM - 12:00 PM");
  const [capacity, setCapacity] = useState("50");
  const [notes, setNotes] = useState("");
  const [repeatWeeks, setRepeatWeeks] = useState(1);
  const [submittingSlot, setSubmittingSlot] = useState(false);

  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const todayYmd = useMemo(() => getCairoTodayYmd(), []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [meRes, slotsRes, tracksRes] = await Promise.all([
        fetch("/api/auth/me", { cache: "no-store" }),
        fetch("/api/halls?day=ALL&status=ALL", { cache: "no-store" }),
        fetch("/api/tracks?summary=true"),
      ]);
      const meData = await meRes.json().catch(() => ({}));
      const slotsData = await slotsRes.json().catch(() => ({}));
      const tracksData = await tracksRes.json().catch(() => ({}));

      if (meData.user) setUser(meData.user);
      setSlots(slotsData.slots || []);
      setTracks(tracksData.tracks || []);
    } catch {
      setError("Failed to load hall schedules.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const canManageSlots = ["ADMIN", "CHAIR_PERSON", "VICE_CHAIR"].includes(user?.role);
  const canBook = ["INSTRUCTOR", "ADMIN", "CHAIR_PERSON"].includes(user?.role);
  const isExec = ["ADMIN", "CHAIR_PERSON", "VICE_CHAIR"].includes(user?.role);

  const uniqueHalls = useMemo(() => {
    const s = new Set<string>();
    slots.forEach((slot) => {
      if (slot.hallName) s.add(slot.hallName);
    });
    return Array.from(s).sort();
  }, [slots]);

  // Compute displayed week Sunday..Saturday based on weekOffset or horizon
  const activeWeekWindow = useMemo(() => {
    const base = parseLocalDate(todayYmd) || new Date();
    const effectiveOffset =
      horizon === "NEXT_WEEK" ? 1 : horizon === "THIS_WEEK" ? 0 : weekOffset;
    const sunday = new Date(base);
    sunday.setDate(base.getDate() - base.getDay() + effectiveOffset * 7);
    const days: Array<{ date: Date; ymd: string; dayName: string; shortLabel: string }> = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(sunday);
      d.setDate(sunday.getDate() + i);
      days.push({
        date: d,
        ymd: toYmd(d),
        dayName: DAY_NAMES[d.getDay()],
        shortLabel: `${d.toLocaleDateString("en-US", { weekday: "short" })} ${d.getDate()}`,
      });
    }
    const label = `${days[0].date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    })} – ${days[6].date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    })}`;
    return {
      startYmd: days[0].ymd,
      endYmd: days[6].ymd,
      days,
      label,
    };
  }, [todayYmd, horizon, weekOffset]);

  // Scoped slots respecting Archive vs Active, Hall filter, Track filter, and Horizon
  const scopedSlots = useMemo(() => {
    return slots.filter((slot) => {
      const sDate = slot.date || "";
      if (activeTab === "ARCHIVE") {
        if (!sDate || sDate >= todayYmd) return false;
      } else {
        if (sDate && sDate < todayYmd) return false;
      }
      if (selectedHall !== "ALL" && slot.hallName !== selectedHall) return false;
      if (selectedTrackFilter !== "ALL") {
        if (slot.status === "BOOKED" && slot.bookedTrackId !== selectedTrackFilter) {
          return false;
        }
      }
      if (horizon === "THIS_WEEK" || horizon === "NEXT_WEEK") {
        if (sDate && (sDate < activeWeekWindow.startYmd || sDate > activeWeekWindow.endYmd)) {
          return false;
        }
      } else if (horizon === "RANGE") {
        if (rangeStart && sDate && sDate < rangeStart) return false;
        if (rangeEnd && sDate && sDate > rangeEnd) return false;
      }
      return true;
    });
  }, [
    slots,
    activeTab,
    todayYmd,
    selectedHall,
    selectedTrackFilter,
    horizon,
    activeWeekWindow,
    rangeStart,
    rangeEnd,
  ]);

  // Dynamic Week Grid rows & columns (Screens 06)
  const weekGrid = useMemo(() => {
    // Choose which days to show: always show days that have slots in active window, or Sun–Thu default
    const inWeekSlots = scopedSlots.filter((s) => {
      if (!s.date) return true;
      return s.date >= activeWeekWindow.startYmd && s.date <= activeWeekWindow.endYmd;
    });

    const sourceSlots =
      inWeekSlots.length > 0 || horizon === "THIS_WEEK" || horizon === "NEXT_WEEK"
        ? inWeekSlots
        : scopedSlots;

    const timeRowsSet = new Set<string>();
    sourceSlots.forEach((s) => timeRowsSet.add(s.timeSlot));
    const timeRows = Array.from(timeRowsSet).sort();

    // Show Sun–Thu by default plus Fri/Sat if any slot falls on them
    const hasFri = sourceSlots.some((s) => s.dayOfWeek === "Friday");
    const hasSat = sourceSlots.some((s) => s.dayOfWeek === "Saturday");
    const visibleDays = activeWeekWindow.days.filter(
      (d) =>
        d.dayName !== "Friday" && d.dayName !== "Saturday"
          ? true
          : d.dayName === "Friday"
          ? hasFri
          : hasSat
    );

    return { sourceSlots, timeRows, visibleDays };
  }, [scopedSlots, activeWeekWindow, horizon]);

  // Sorted list view slots (Screen 06d & 14)
  const sortedListSlots = useMemo(() => {
    return [...scopedSlots].sort((a, b) => {
      const da = a.date || "9999-99-99";
      const db = b.date || "9999-99-99";
      if (da !== db) return da.localeCompare(db);
      return a.timeSlot.localeCompare(b.timeSlot);
    });
  }, [scopedSlots]);

  // Date-grouped agenda for Mobile (Screen 14)
  const groupedMobileAgenda = useMemo(() => {
    const groups = new Map<string, { label: string; slots: HallSlot[] }>();
    for (const s of sortedListSlots) {
      const key = s.date || s.dayOfWeek;
      let label = s.dayOfWeek;
      if (s.date) {
        const d = parseLocalDate(s.date);
        if (d) {
          label = d.toLocaleDateString("en-US", {
            weekday: "long",
            month: "short",
            day: "numeric",
          });
        }
      }
      if (!groups.has(key)) groups.set(key, { label, slots: [] });
      groups.get(key)!.slots.push(s);
    }
    return Array.from(groups.values());
  }, [sortedListSlots]);

  // Hours by Track analytics (Screen 06c)
  const hoursByTrack = useMemo(() => {
    const booked = scopedSlots.filter((s) => s.status === "BOOKED");
    const totalBookings = booked.length;
    const totalHours =
      Math.round(booked.reduce((sum, s) => sum + parseSlotHours(s.timeSlot), 0) * 10) / 10;

    const map = new Map<
      string,
      {
        trackId: string;
        trackName: string;
        bookings: number;
        hours: number;
        lastBookingLabel: string | null;
        lastDate: string;
      }
    >();

    // Seed authorized tracks so 0-hour tracks remain visible for comparison
    const baseTracks =
      user?.role === "INSTRUCTOR" && user?.assignedTrackId
        ? tracks.filter((t) => t.id === user.assignedTrackId)
        : tracks;
    for (const t of baseTracks) {
      map.set(t.id, {
        trackId: t.id,
        trackName: t.name,
        bookings: 0,
        hours: 0,
        lastBookingLabel: null,
        lastDate: "",
      });
    }

    for (const s of booked) {
      const key = s.bookedTrackId || s.bookedTrackName || "general";
      const name = s.bookedTrackName || "General Track";
      if (!map.has(key)) {
        map.set(key, {
          trackId: key,
          trackName: name,
          bookings: 0,
          hours: 0,
          lastBookingLabel: null,
          lastDate: "",
        });
      }
      const entry = map.get(key)!;
      entry.bookings += 1;
      entry.hours = Math.round((entry.hours + parseSlotHours(s.timeSlot)) * 10) / 10;
      const cmpDate = s.date || s.bookedAt || "";
      if (!entry.lastDate || cmpDate >= entry.lastDate) {
        entry.lastDate = cmpDate;
        const d = parseLocalDate(s.date);
        const datePart = d
          ? d.toLocaleDateString("en-US", { month: "short", day: "numeric" })
          : s.dayOfWeek;
        entry.lastBookingLabel = `${datePart} · ${s.hallName}`;
      }
    }

    const rows = Array.from(map.values())
      .map((r) => ({
        ...r,
        sharePct: totalHours > 0 ? Math.round((r.hours / totalHours) * 100) : 0,
      }))
      .sort((a, b) => b.hours - a.hours || a.trackName.localeCompare(b.trackName));

    return { totalBookings, totalHours, rows };
  }, [scopedSlots, tracks, user]);

  // Open Reserve Drawer (Screen 06b)
  const openReserveDrawer = (slot: HallSlot) => {
    if (!canBook || slot.status !== "AVAILABLE") return;
    if (slot.date && slot.date < todayYmd) return; // Never book past slots
    setReserveSlot(slot);
    setReserveRepeatMode("ONCE");
    setReserveLastDate(slot.date || "");
    setBroadcastAnnouncement(true);
    if (user?.role === "INSTRUCTOR" && user?.assignedTrackId) {
      setReserveTrackId(user.assignedTrackId);
    } else if (selectedTrackFilter !== "ALL") {
      setReserveTrackId(selectedTrackFilter);
    } else {
      setReserveTrackId(tracks[0]?.id || "");
    }
  };

  // Compute real matching slots for weekly series check inside Reserve Drawer (Screen 06b)
  const seriesPreview = useMemo(() => {
    if (!reserveSlot) return { matchingAvailable: [] as HallSlot[], conflicts: [] as string[], hours: 0 };
    if (reserveRepeatMode === "ONCE" || !reserveSlot.date) {
      return {
        matchingAvailable: [reserveSlot],
        conflicts: [],
        hours: parseSlotHours(reserveSlot.timeSlot),
      };
    }

    const startD = parseLocalDate(reserveSlot.date);
    const endD = parseLocalDate(reserveLastDate) || startD;
    if (!startD || !endD || endD < startD) {
      return {
        matchingAvailable: [reserveSlot],
        conflicts: [],
        hours: parseSlotHours(reserveSlot.timeSlot),
      };
    }

    const matchingAvailable: HallSlot[] = [];
    const conflicts: string[] = [];
    const cursor = new Date(startD);
    let safety = 0;
    while (cursor <= endD && safety < 12) {
      const ymd = toYmd(cursor);
      const found = slots.find(
        (s) =>
          s.hallName === reserveSlot.hallName &&
          s.timeSlot === reserveSlot.timeSlot &&
          s.date === ymd
      );
      if (found && found.status === "AVAILABLE") {
        matchingAvailable.push(found);
      } else if (found && found.status === "BOOKED") {
        conflicts.push(`${ymd} (already booked by ${found.bookedTrackName || "another track"})`);
      } else {
        conflicts.push(`${ymd} (no offered slot for this room/time)`);
      }
      cursor.setDate(cursor.getDate() + 7);
      safety++;
    }

    const hrs =
      Math.round(
        matchingAvailable.reduce((sum, s) => sum + parseSlotHours(s.timeSlot), 0) * 10
      ) / 10;
    return { matchingAvailable, conflicts, hours: hrs };
  }, [reserveSlot, reserveRepeatMode, reserveLastDate, slots]);

  const handleConfirmReservation = async () => {
    if (!reserveSlot || bookingBusy) return;
    if (seriesPreview.conflicts.length > 0) {
      setError("Resolve series conflicts before booking or switch to single occurrence.");
      return;
    }

    const chosenTrack = tracks.find((t) => t.id === reserveTrackId);
    if (user?.role !== "INSTRUCTOR" && !chosenTrack) {
      setError("Please select a target track.");
      return;
    }

    setBookingBusy(true);
    setError(null);
    setFeedback(null);
    try {
      for (let i = 0; i < seriesPreview.matchingAvailable.length; i++) {
        const target = seriesPreview.matchingAvailable[i];
        const res = await fetch("/api/halls", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            slotId: target.id,
            action: "BOOK",
            trackId: chosenTrack?.id,
            trackName: chosenTrack?.name,
            broadcastAnnouncement: i === 0 ? broadcastAnnouncement : false,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || `Booking failed for ${target.date || target.dayOfWeek}.`);
          setBookingBusy(false);
          await fetchData();
          return;
        }
      }
      setFeedback(
        seriesPreview.matchingAvailable.length > 1
          ? `Reserved ${seriesPreview.matchingAvailable.length} weekly slots in ${reserveSlot.hallName}.`
          : `Reserved ${reserveSlot.hallName} (${reserveSlot.timeSlot}) successfully.`
      );
      setReserveSlot(null);
      await fetchData();
    } catch {
      setError("Network error while confirming reservation.");
    } finally {
      setBookingBusy(false);
    }
  };

  const handleReleaseSlot = async (slot: HallSlot) => {
    if (!window.confirm(`Release reservation for ${slot.hallName} (${slot.timeSlot})?`)) return;
    try {
      const res = await fetch("/api/halls", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slotId: slot.id, action: "RELEASE" }),
      });
      const data = await res.json();
      if (res.ok) {
        setFeedback(data.message || "Reservation released.");
        setDetailSlot(null);
        await fetchData();
      } else {
        setError(data.error || "Failed to release reservation.");
      }
    } catch {
      setError("Network error.");
    }
  };

  const handleDeleteSlot = async (slot: HallSlot) => {
    if (!window.confirm(`Permanently delete offered slot in ${slot.hallName}?`)) return;
    try {
      const res = await fetch(`/api/halls?id=${encodeURIComponent(slot.id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (res.ok) {
        setFeedback("Hall slot deleted.");
        setDetailSlot(null);
        await fetchData();
      } else {
        setError(data.error || "Failed to delete slot.");
      }
    } catch {
      setError("Network error.");
    }
  };

  const handleCreateSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingSlot) return;
    setSubmittingSlot(true);
    setError(null);
    try {
      const res = await fetch("/api/halls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          hallName,
          dayOfWeek,
          date: slotDate,
          timeSlot,
          capacity: parseInt(capacity, 10) || 50,
          notes,
          repeatWeeks: Number(repeatWeeks) || 1,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setFeedback(data.message || "Hall slot added.");
        setShowAddModal(false);
        setRepeatWeeks(1);
        await fetchData();
      } else {
        setError(data.error || "Failed to add hall slot.");
      }
    } catch {
      setError("Network error.");
    } finally {
      setSubmittingSlot(false);
    }
  };

  return (
    <div
      className="w-full min-h-screen flex flex-col transition-colors duration-200"
      style={{
        backgroundColor: "var(--sp-bg)",
        color: "var(--sp-ink)",
        fontFamily: "'Outfit', system-ui, sans-serif",
      }}
    >
      <TopNav
        selectedTrackId={selectedTrackFilter}
        onTrackChange={isExec ? (id) => setSelectedTrackFilter(id) : undefined}
      />

      <main className="flex-1 w-full min-w-0 pb-24 sm:pb-16">
        {/* Compact Aswan Panorama Banner */}
        <section
          className="att-banner w-full border-b no-print"
          style={{ borderColor: "var(--sp-line)" }}
        >
          <div className="att-banner-img" aria-hidden="true" />
          <div className="att-banner-overlay" aria-hidden="true" />

          <div className="relative z-10 portal-shell-container py-6 sm:py-7 min-h-[144px] sm:min-h-[164px] flex flex-col justify-center">
            <div className="att-banner-eyebrow inline-flex items-center gap-2 text-[12px] font-bold uppercase tracking-[2px]">
              <Building2 className="w-[18px] h-[18px] shrink-0" strokeWidth={2} />
              <span>CAMPUS TIMETABLES</span>
            </div>
            <h1 className="att-banner-title mt-1.5 text-[clamp(1.85rem,3.3vw,2.7rem)] font-extrabold leading-[1.08] tracking-[-0.028em]">
              Halls &amp;{" "}
              <span className="att-banner-accent">
                timetables
              </span>
            </h1>
          </div>
        </section>

        <div className="portal-shell-container pt-6 space-y-5">
          {/* Row 1: Section Summary + Add Hall / Slot */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
            <div>
              <h2 className="text-[19px] font-bold tracking-[-0.02em] text-[var(--sp-ink)]">
                Lecture Halls &amp; Lab Reservations
              </h2>
              <p className="text-[13px] text-[var(--sp-muted)]">
                Manage offered campus slots, book venues for tracks, and notify students automatically.
              </p>
            </div>

            {canManageSlots && (
              <button
                type="button"
                onClick={() => setShowAddModal(true)}
                className="hidden sm:inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-[10px] bg-[#FFBE38] hover:bg-[#FFD068] text-[14px] font-bold transition-colors cursor-pointer"
                style={{ color: "#061321" }}
              >
                <Plus className="w-4 h-4" />
                <span>Add hall or slot</span>
              </button>
            )}
          </div>

          {feedback && (
            <div className="rounded-[12px] border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-[13.5px] text-emerald-500 dark:text-[#5CDBB5] flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                {feedback}
              </span>
              <button type="button" onClick={() => setFeedback(null)} className="p-1 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {error && (
            <div className="rounded-[12px] border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-[13.5px] text-rose-400 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {error}
              </span>
              <button type="button" onClick={() => setError(null)} className="p-1 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Row 2: Timetable | Hours by track | Archive + Hall & Horizon Filters */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-3" style={{ borderColor: "var(--sp-line)" }}>
            <div role="tablist" aria-label="Halls views" className="flex items-center gap-6 text-[15px]">
              {(
                [
                  { id: "TIMETABLE", label: "Timetable" },
                  { id: "HOURS", label: "Hours by track" },
                  { id: "ARCHIVE", label: "Archive" },
                ] as const
              ).map((t) => {
                const active = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(t.id)}
                    className={`relative pb-3 -mb-3 whitespace-nowrap cursor-pointer transition-colors ${
                      active
                        ? "font-bold text-[#946000] dark:text-[#FFBE38]"
                        : "font-medium text-[var(--sp-muted)] hover:text-[var(--sp-ink)]"
                    }`}
                  >
                    <span>{t.label}</span>
                    {active && (
                      <span
                        className="absolute left-0 right-0 bottom-0 h-[3px] rounded-full bg-[#FFBE38]"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Building2 className="w-4 h-4 text-[var(--sp-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  aria-label="Filter by hall"
                  value={selectedHall}
                  onChange={(e) => setSelectedHall(e.target.value)}
                  className="appearance-none min-h-[40px] rounded-[10px] border pl-9 pr-8 text-[13.5px] font-medium cursor-pointer"
                  style={{
                    backgroundColor: "var(--sp-panel)",
                    borderColor: "var(--sp-line)",
                    color: "var(--sp-ink)",
                  }}
                >
                  <option value="ALL">All halls</option>
                  {uniqueHalls.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>

              <div className="relative">
                <Calendar className="w-4 h-4 text-[var(--sp-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  aria-label="Filter by time horizon"
                  value={horizon}
                  onChange={(e) => {
                    const val = e.target.value as any;
                    setHorizon(val);
                    if (val === "RANGE") setViewMode("LIST");
                  }}
                  className="appearance-none min-h-[40px] rounded-[10px] border pl-9 pr-8 text-[13.5px] font-medium cursor-pointer"
                  style={{
                    backgroundColor: "var(--sp-panel)",
                    borderColor: "var(--sp-line)",
                    color: "var(--sp-ink)",
                  }}
                >
                  <option value="ALL">All dates</option>
                  <option value="THIS_WEEK">This week</option>
                  <option value="NEXT_WEEK">Next week</option>
                  <option value="RANGE">Date range</option>
                </select>
              </div>
            </div>
          </div>

          {horizon === "RANGE" && (
            <div className="flex flex-wrap items-center gap-3 text-[13.5px]">
              <label className="inline-flex items-center gap-2">
                <span className="text-[var(--sp-muted)]">From</span>
                <input
                  type="date"
                  value={rangeStart}
                  onChange={(e) => setRangeStart(e.target.value)}
                  className="min-h-[38px] rounded-[9px] border px-3"
                  style={{ backgroundColor: "var(--sp-panel)", borderColor: "var(--sp-line)" }}
                />
              </label>
              <label className="inline-flex items-center gap-2">
                <span className="text-[var(--sp-muted)]">To</span>
                <input
                  type="date"
                  value={rangeEnd}
                  onChange={(e) => setRangeEnd(e.target.value)}
                  className="min-h-[38px] rounded-[9px] border px-3"
                  style={{ backgroundColor: "var(--sp-panel)", borderColor: "var(--sp-line)" }}
                />
              </label>
            </div>
          )}

          {/* TAB 1 & 3: TIMETABLE / ARCHIVE */}
          {(activeTab === "TIMETABLE" || activeTab === "ARCHIVE") && (
            <>
              {/* Period Control + Week / List Toggle */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    aria-label="Previous week"
                    onClick={() => {
                      setHorizon("ALL");
                      setWeekOffset((w) => w - 1);
                    }}
                    className="w-9 h-9 rounded-[9px] border flex items-center justify-center hover:border-[#FFBE38] cursor-pointer"
                    style={{ backgroundColor: "var(--sp-panel)", borderColor: "var(--sp-line)" }}
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-[19px] sm:text-[21px] font-bold tracking-[-0.015em]">
                    {activeTab === "ARCHIVE" ? "Past hall archive" : activeWeekWindow.label}
                  </span>
                  <button
                    type="button"
                    aria-label="Next week"
                    onClick={() => {
                      setHorizon("ALL");
                      setWeekOffset((w) => w + 1);
                    }}
                    className="w-9 h-9 rounded-[9px] border flex items-center justify-center hover:border-[#FFBE38] cursor-pointer"
                    style={{ backgroundColor: "var(--sp-panel)", borderColor: "var(--sp-line)" }}
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <div
                  className="hidden md:inline-flex items-center p-1 rounded-[10px] border gap-1"
                  style={{ backgroundColor: "var(--sp-panel)", borderColor: "var(--sp-line)" }}
                >
                  <button
                    type="button"
                    onClick={() => setViewMode("WEEK")}
                    className={`min-h-[34px] px-3.5 rounded-[7px] text-[13.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                      viewMode === "WEEK"
                        ? "text-[var(--sp-ink)]"
                        : "text-[var(--sp-muted)] hover:text-[var(--sp-ink)]"
                    }`}
                    style={viewMode === "WEEK" ? { backgroundColor: "var(--sp-chip)" } : undefined}
                  >
                    <LayoutGrid className="w-4 h-4" />
                    <span>Week</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("LIST")}
                    className={`min-h-[34px] px-3.5 rounded-[7px] text-[13.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                      viewMode === "LIST"
                        ? "text-[var(--sp-ink)]"
                        : "text-[var(--sp-muted)] hover:text-[var(--sp-ink)]"
                    }`}
                    style={viewMode === "LIST" ? { backgroundColor: "var(--sp-chip)" } : undefined}
                  >
                    <List className="w-4 h-4" />
                    <span>List</span>
                  </button>
                </div>
              </div>

              {loading ? (
                <div
                  className="h-72 rounded-[15px] animate-pulse"
                  style={{ backgroundColor: "var(--sp-panel)" }}
                />
              ) : scopedSlots.length === 0 ? (
                <div
                  className="rounded-[15px] border p-12 text-center space-y-2"
                  style={{ backgroundColor: "var(--sp-panel)", borderColor: "var(--sp-line)" }}
                >
                  <Building2 className="w-10 h-10 text-[var(--sp-muted)] mx-auto opacity-60" />
                  <p className="text-[16px] font-bold">
                    {activeTab === "ARCHIVE"
                      ? "No archived past hall slots"
                      : "No offered hall slots match the selected filters"}
                  </p>
                  <p className="text-[13.5px] text-[var(--sp-muted)]">
                    Blank time windows are never treated as available until an offered slot is added.
                  </p>
                </div>
              ) : (
                <>
                  {/* DESKTOP WEEK GRID (Screen 06) */}
                  {viewMode === "WEEK" && activeTab === "TIMETABLE" && (
                    <div className="hidden md:block space-y-3">
                      <div
                        className="rounded-[15px] border overflow-x-auto"
                        style={{
                          backgroundColor: "var(--sp-panel)",
                          borderColor: "var(--sp-line)",
                        }}
                      >
                        <table className="w-full text-left border-collapse min-w-[780px]">
                          <thead className="att-thead">
                            <tr
                              className="border-b text-[13.5px] font-semibold"
                              style={{ borderColor: "var(--sp-line)" }}
                            >
                              <th className="py-3.5 px-5 w-[150px]">Time</th>
                              {weekGrid.visibleDays.map((day) => {
                                const isToday = day.ymd === todayYmd;
                                return (
                                  <th
                                    key={day.ymd}
                                    className={`py-3.5 px-3 text-center ${
                                      isToday ? "text-[#946000] dark:text-[#FFBE38]" : ""
                                    }`}
                                  >
                                    {day.shortLabel}
                                  </th>
                                );
                              })}
                            </tr>
                          </thead>
                          <tbody>
                            {weekGrid.timeRows.map((tRow, rIdx) => {
                              const isLast = rIdx === weekGrid.timeRows.length - 1;
                              return (
                                <tr
                                  key={tRow}
                                  className={!isLast ? "border-b" : ""}
                                  style={{ borderColor: "var(--sp-line)" }}
                                >
                                  <td className="py-4 px-5 align-top text-[13.5px] font-semibold whitespace-nowrap">
                                    {tRow}
                                  </td>
                                  {weekGrid.visibleDays.map((day) => {
                                    const cellSlots = weekGrid.sourceSlots.filter(
                                      (s) =>
                                        s.timeSlot === tRow &&
                                        (s.date ? s.date === day.ymd : s.dayOfWeek === day.dayName)
                                    );
                                    return (
                                      <td
                                        key={day.ymd}
                                        className="p-2.5 align-top border-l"
                                        style={{ borderColor: "var(--sp-line)" }}
                                      >
                                        {cellSlots.length === 0 ? (
                                          <div
                                            className="min-h-[82px] flex items-center justify-center text-[var(--sp-muted)] opacity-50 select-none"
                                            aria-label="No slot offered"
                                          >
                                            —
                                          </div>
                                        ) : (
                                          <div className="space-y-2">
                                            {cellSlots.map((slot) => {
                                              if (slot.status === "BOOKED") {
                                                const accent = getTrackAccentColor(
                                                  slot.bookedTrackName
                                                );
                                                return (
                                                  <button
                                                    key={slot.id}
                                                    type="button"
                                                    onClick={() => setDetailSlot(slot)}
                                                    className="w-full min-h-[82px] p-3 rounded-[11px] border text-left transition-colors hover:brightness-110 cursor-pointer"
                                                    style={{
                                                      backgroundColor: accent.bg,
                                                      borderColor: accent.border,
                                                    }}
                                                  >
                                                    <p
                                                      className="text-[14px] font-bold leading-snug"
                                                      style={{ color: accent.text }}
                                                    >
                                                      {slot.bookedTrackName || "Booked"}
                                                    </p>
                                                    <p className="mt-1.5 text-[12.5px] text-[var(--sp-muted)] inline-flex items-center gap-1">
                                                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                                                      <span>{slot.hallName}</span>
                                                    </p>
                                                  </button>
                                                );
                                              }
                                              return (
                                                <button
                                                  key={slot.id}
                                                  type="button"
                                                  disabled={!canBook}
                                                  onClick={() => openReserveDrawer(slot)}
                                                  className="w-full min-h-[82px] p-3 rounded-[11px] border border-dashed text-left transition-colors hover:border-[#5CDBB5] cursor-pointer disabled:cursor-default"
                                                  style={{
                                                    backgroundColor: "rgba(92, 219, 181, 0.05)",
                                                    borderColor: "rgba(92, 219, 181, 0.35)",
                                                  }}
                                                >
                                                  <p className="text-[13.5px] font-semibold text-emerald-500 dark:text-[#5CDBB5] inline-flex items-center gap-1.5">
                                                    <PlusCircle className="w-4 h-4 shrink-0" />
                                                    <span>{canBook ? "Reserve slot" : "Available"}</span>
                                                  </p>
                                                  <p className="mt-1.5 text-[12.5px] text-[var(--sp-muted)]">
                                                    {slot.hallName}
                                                  </p>
                                                </button>
                                              );
                                            })}
                                          </div>
                                        )}
                                      </td>
                                    );
                                  })}
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      {/* Legend Footer */}
                      <div className="flex flex-wrap items-center justify-between gap-3 text-[13px] text-[var(--sp-muted)] px-1">
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="w-4 h-4" />
                          <span>Cairo time</span>
                        </span>
                        <div className="flex items-center gap-5">
                          <span className="inline-flex items-center gap-1.5 text-[#946000] dark:text-[#FFBE38] font-medium">
                            <Calendar className="w-3.5 h-3.5" /> Booked
                          </span>
                          <span className="inline-flex items-center gap-1.5 text-emerald-500 dark:text-[#5CDBB5] font-medium">
                            <PlusCircle className="w-3.5 h-3.5" /> Available
                          </span>
                          <span>— No slot</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* DESKTOP LIST VIEW (Screen 06d & Archive) */}
                  {(viewMode === "LIST" || activeTab === "ARCHIVE") && (
                    <div
                      className="hidden md:block rounded-[15px] border overflow-hidden"
                      style={{
                        backgroundColor: "var(--sp-panel)",
                        borderColor: "var(--sp-line)",
                      }}
                    >
                      <table className="w-full text-left border-collapse">
                        <thead className="att-thead">
                          <tr
                            className="border-b text-[13px] font-semibold"
                            style={{ borderColor: "var(--sp-line)" }}
                          >
                            <th className="py-3.5 pl-6 pr-4">Date</th>
                            <th className="py-3.5 px-4">Time · Cairo</th>
                            <th className="py-3.5 px-4">Hall</th>
                            <th className="py-3.5 px-4">Track</th>
                            <th className="py-3.5 px-4">Status</th>
                            <th className="py-3.5 pl-4 pr-6 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {sortedListSlots.map((slot, idx) => {
                            const isLast = idx === sortedListSlots.length - 1;
                            const d = parseLocalDate(slot.date);
                            const dateLabel = d
                              ? d.toLocaleDateString("en-US", {
                                  weekday: "short",
                                  day: "numeric",
                                  month: "short",
                                })
                              : slot.dayOfWeek;
                            const isPast = Boolean(slot.date && slot.date < todayYmd);

                            return (
                              <tr
                                key={slot.id}
                                className={!isLast ? "border-b" : ""}
                                style={{ borderColor: "var(--sp-line)" }}
                              >
                                <td className="py-3.5 pl-6 pr-4 font-semibold text-[14.5px]">
                                  {dateLabel}
                                </td>
                                <td className="py-3.5 px-4 text-[14px] text-[var(--sp-muted)]">
                                  {slot.timeSlot}
                                </td>
                                <td className="py-3.5 px-4 text-[14.5px] font-medium">
                                  {slot.hallName}
                                </td>
                                <td className="py-3.5 px-4">
                                  {slot.bookedTrackName ? (
                                    <span className="inline-flex items-center gap-2 text-[14.5px] font-medium">
                                      <TrackBadgeIcon name={slot.bookedTrackName} size="sm" />
                                      <span>{slot.bookedTrackName}</span>
                                    </span>
                                  ) : (
                                    <span className="text-[var(--sp-muted)]">—</span>
                                  )}
                                </td>
                                <td className="py-3.5 px-4">
                                  {slot.status === "BOOKED" ? (
                                    <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#946000] dark:text-[#FFBE38]">
                                      <Calendar className="w-4 h-4" />
                                      <span>Booked</span>
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-emerald-500 dark:text-[#5CDBB5]">
                                      <PlusCircle className="w-4 h-4" />
                                      <span>Available</span>
                                    </span>
                                  )}
                                </td>
                                <td className="py-3.5 pl-4 pr-6 text-right">
                                  {slot.status === "AVAILABLE" && canBook && !isPast ? (
                                    <button
                                      type="button"
                                      onClick={() => openReserveDrawer(slot)}
                                      className="min-h-[38px] px-4 rounded-[9px] border text-[13.5px] font-medium hover:border-[#FFBE38] cursor-pointer"
                                      style={{ borderColor: "var(--sp-line)" }}
                                    >
                                      Reserve slot
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setDetailSlot(slot)}
                                      className="min-h-[38px] px-3 text-[13.5px] font-medium text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer"
                                    >
                                      Details
                                    </button>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* MOBILE DATE-GROUPED AGENDA (Screen 14) */}
                  <div className="md:hidden space-y-5">
                    {groupedMobileAgenda.map((group) => (
                      <div key={group.label} className="space-y-2.5">
                        <h3 className="text-[16px] font-bold">{group.label}</h3>
                        <div
                          className="rounded-[14px] border divide-y overflow-hidden"
                          style={{
                            backgroundColor: "var(--sp-panel)",
                            borderColor: "var(--sp-line)",
                          }}
                        >
                          {group.slots.map((slot) => {
                            const isPast = Boolean(slot.date && slot.date < todayYmd);
                            return (
                              <div
                                key={slot.id}
                                className="p-4 flex items-center justify-between gap-3"
                                style={{ borderColor: "var(--sp-line)" }}
                              >
                                <div className="min-w-0">
                                  <p className="text-[15px] font-bold">{slot.timeSlot}</p>
                                  <p className="text-[13px] text-[var(--sp-muted)] mt-0.5">
                                    {slot.hallName}
                                  </p>
                                </div>

                                {slot.status === "BOOKED" ? (
                                  <button
                                    type="button"
                                    onClick={() => setDetailSlot(slot)}
                                    className="inline-flex items-center gap-1.5 text-[14px] font-semibold cursor-pointer shrink-0"
                                  >
                                    <TrackBadgeIcon name={slot.bookedTrackName} size="sm" />
                                    <span>{slot.bookedTrackName}</span>
                                  </button>
                                ) : canBook && !isPast ? (
                                  <button
                                    type="button"
                                    onClick={() => openReserveDrawer(slot)}
                                    className="min-h-[40px] px-3.5 rounded-[9px] border text-[13.5px] font-semibold inline-flex items-center gap-1.5 hover:border-[#FFBE38] cursor-pointer shrink-0"
                                    style={{ borderColor: "var(--sp-line)" }}
                                  >
                                    <Plus className="w-3.5 h-3.5" />
                                    <span>Reserve slot</span>
                                  </button>
                                ) : (
                                  <span className="text-[13px] text-emerald-400 font-medium">
                                    Available
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </>
          )}

          {/* TAB 2: HOURS BY TRACK (Screen 06c) */}
          {activeTab === "HOURS" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-[20px] font-bold">{activeWeekWindow.label}</h2>
                <div className="flex items-center gap-2.5 text-[13px] font-semibold">
                  <span
                    className="px-3 py-1 rounded-[9px] border"
                    style={{ backgroundColor: "var(--sp-panel)", borderColor: "var(--sp-line)" }}
                  >
                    {hoursByTrack.totalBookings} bookings
                  </span>
                  <span
                    className="px-3 py-1 rounded-[9px] border border-[#FFBE38]/40 bg-[#FFBE38]/10 text-[#946000] dark:text-[#FFBE38]"
                  >
                    {hoursByTrack.totalHours} booked hours
                  </span>
                </div>
              </div>

              {hoursByTrack.totalBookings === 0 ? (
                <div
                  className="rounded-[15px] border p-12 text-center space-y-2"
                  style={{ backgroundColor: "var(--sp-panel)", borderColor: "var(--sp-line)" }}
                >
                  <p className="text-[16px] font-bold">No booked hours in this period</p>
                  <p className="text-[13.5px] text-[var(--sp-muted)]">
                    Reserve an offered hall slot in the Timetable tab to track booked hours by track.
                  </p>
                </div>
              ) : (
                <>
                  <div
                    className="rounded-[15px] border overflow-x-auto"
                    style={{ backgroundColor: "var(--sp-panel)", borderColor: "var(--sp-line)" }}
                  >
                    <table className="w-full text-left border-collapse min-w-[640px]">
                      <thead className="att-thead">
                        <tr
                          className="border-b text-[13px] font-semibold"
                          style={{ borderColor: "var(--sp-line)" }}
                        >
                          <th className="py-3.5 pl-6 pr-4">Track</th>
                          <th className="py-3.5 px-4">Bookings</th>
                          <th className="py-3.5 px-4">Booked time</th>
                          <th className="py-3.5 px-4 w-[280px]">Share of booked hours</th>
                          <th className="py-3.5 pl-4 pr-6 text-right">Last booking</th>
                        </tr>
                      </thead>
                      <tbody>
                        {hoursByTrack.rows.map((row, idx) => {
                          const isLast = idx === hoursByTrack.rows.length - 1;
                          const accent = getTrackAccentColor(row.trackName);
                          return (
                            <tr
                              key={row.trackId}
                              className={!isLast ? "border-b" : ""}
                              style={{ borderColor: "var(--sp-line)" }}
                            >
                              <td className="py-4 pl-6 pr-4">
                                <span className="inline-flex items-center gap-2.5 text-[15px] font-semibold">
                                  <TrackBadgeIcon name={row.trackName} size="sm" />
                                  <span>{row.trackName}</span>
                                </span>
                              </td>
                              <td className="py-4 px-4 text-[15px] font-medium">
                                {row.bookings}
                              </td>
                              <td className="py-4 px-4 text-[15px] font-medium">
                                {row.hours} h
                              </td>
                              <td className="py-4 px-4">
                                <div className="flex items-center gap-3">
                                  <div
                                    className="flex-1 h-[6px] rounded-full overflow-hidden"
                                    style={{ backgroundColor: "var(--sp-line)" }}
                                  >
                                    <div
                                      className="h-full rounded-full"
                                      style={{
                                        width: `${row.sharePct}%`,
                                        backgroundColor: accent.bar,
                                      }}
                                    />
                                  </div>
                                  <span className="w-10 text-right text-[14px] font-semibold">
                                    {row.sharePct}%
                                  </span>
                                </div>
                              </td>
                              <td className="py-4 pl-4 pr-6 text-right text-[14px] text-[var(--sp-muted)]">
                                {row.lastBookingLabel || "—"}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  <p className="text-[13px] text-[var(--sp-muted)] flex items-center gap-2 px-1">
                    <Info className="w-4 h-4 shrink-0" />
                    <span>
                      Each percentage shows the track&apos;s share of booked hours across the selected halls and dates.
                    </span>
                  </p>
                </>
              )}
            </div>
          )}
        </div>

        {/* Mobile Sticky Add Hall or Slot Button (Screen 14) */}
        {canManageSlots && (
          <div
            className="sm:hidden fixed bottom-[64px] left-0 right-0 z-40 border-t px-4 py-3"
            style={{ backgroundColor: "var(--sp-panel)", borderColor: "var(--sp-line)" }}
          >
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="w-full min-h-[46px] rounded-[11px] bg-[#FFBE38] text-[14.5px] font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
              style={{ color: "#061321" }}
            >
              <Plus className="w-4 h-4" />
              <span>Add hall or slot</span>
            </button>
          </div>
        )}
      </main>

      {/* Reserve a Slot Slide-Over Drawer (Screen 06b) */}
      {reserveSlot && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Reserve a slot"
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex justify-end"
          onClick={() => !bookingBusy && setReserveSlot(null)}
        >
          <div
            className="w-full max-w-md h-full overflow-y-auto border-l p-6 flex flex-col justify-between shadow-2xl"
            style={{
              backgroundColor: "var(--sp-panel)",
              borderColor: "var(--sp-line)",
              color: "var(--sp-ink)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-[1.6px] text-[#946000] dark:text-[#FFBE38] block">
                    Halls &amp; timetables
                  </span>
                  <h3 className="text-[22px] font-bold mt-1">Reserve a slot</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setReserveSlot(null)}
                  className="p-1.5 rounded-lg text-[var(--sp-muted)] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Room Summary Tile */}
              <div
                className="rounded-[12px] border p-4 flex items-center gap-3.5"
                style={{ backgroundColor: "var(--sp-bg)", borderColor: "var(--sp-line)" }}
              >
                <div
                  className="w-10 h-10 rounded-[10px] border flex items-center justify-center shrink-0"
                  style={{ backgroundColor: "var(--sp-panel)", borderColor: "var(--sp-line)" }}
                >
                  <Building2 className="w-5 h-5 text-[#FFBE38]" />
                </div>
                <div>
                  <p className="text-[15.5px] font-bold">{reserveSlot.hallName}</p>
                  <p className="text-[13px] text-[var(--sp-muted)]">
                    {reserveSlot.dayOfWeek}
                    {reserveSlot.date ? `, ${reserveSlot.date}` : ""} · {reserveSlot.timeSlot}
                  </p>
                </div>
              </div>

              {/* Track Selection */}
              <div>
                <label className="block text-[13.5px] font-semibold mb-2">Track</label>
                {user?.role === "INSTRUCTOR" ? (
                  <div
                    className="min-h-[44px] rounded-[10px] border px-3.5 flex items-center gap-2 text-[14px] font-medium"
                    style={{ backgroundColor: "var(--sp-bg)", borderColor: "var(--sp-line)" }}
                  >
                    <TrackBadgeIcon
                      name={tracks.find((t) => t.id === reserveTrackId)?.name}
                      size="sm"
                    />
                    <span>
                      {tracks.find((t) => t.id === reserveTrackId)?.name || "Assigned track"}
                    </span>
                  </div>
                ) : (
                  <select
                    value={reserveTrackId}
                    onChange={(e) => setReserveTrackId(e.target.value)}
                    className="w-full min-h-[44px] rounded-[10px] border px-3.5 text-[14px] font-medium focus:outline-none focus:border-[#FFBE38]"
                    style={{
                      backgroundColor: "var(--sp-bg)",
                      borderColor: "var(--sp-line)",
                      color: "var(--sp-ink)",
                    }}
                  >
                    {tracks.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Repeat Options (checks real offered slots for conflicts) */}
              {reserveSlot.date && (
                <>
                  <div>
                    <label className="block text-[13.5px] font-semibold mb-2">Repeat</label>
                    <select
                      value={reserveRepeatMode}
                      onChange={(e) => setReserveRepeatMode(e.target.value as any)}
                      className="w-full min-h-[44px] rounded-[10px] border px-3.5 text-[14px]"
                      style={{
                        backgroundColor: "var(--sp-bg)",
                        borderColor: "var(--sp-line)",
                        color: "var(--sp-ink)",
                      }}
                    >
                      <option value="ONCE">Does not repeat (single slot)</option>
                      <option value="WEEKLY">Weekly on {reserveSlot.dayOfWeek}</option>
                    </select>
                  </div>

                  {reserveRepeatMode === "WEEKLY" && (
                    <div>
                      <label className="block text-[13.5px] font-semibold mb-2">
                        Last occurrence
                      </label>
                      <input
                        type="date"
                        min={reserveSlot.date}
                        value={reserveLastDate}
                        onChange={(e) => setReserveLastDate(e.target.value)}
                        className="w-full min-h-[44px] rounded-[10px] border px-3.5 text-[14px]"
                        style={{
                          backgroundColor: "var(--sp-bg)",
                          borderColor: "var(--sp-line)",
                          color: "var(--sp-ink)",
                        }}
                      />
                    </div>
                  )}
                </>
              )}

              {/* Booking Summary & Conflict Check */}
              <div
                className="rounded-[12px] border p-4 space-y-2"
                style={{ backgroundColor: "var(--sp-bg)", borderColor: "var(--sp-line)" }}
              >
                <div className="flex items-center justify-between text-[14px]">
                  <span className="font-bold">Booking summary</span>
                  <span className="font-semibold">
                    {seriesPreview.matchingAvailable.length}{" "}
                    {seriesPreview.matchingAvailable.length === 1 ? "slot" : "slots"} ·{" "}
                    {seriesPreview.hours} hours
                  </span>
                </div>

                {seriesPreview.conflicts.length === 0 ? (
                  <p className="text-[13px] text-emerald-500 dark:text-[#5CDBB5] inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>
                      {seriesPreview.matchingAvailable.length === 1
                        ? "Slot available"
                        : `All ${seriesPreview.matchingAvailable.length} slots available`}
                    </span>
                  </p>
                ) : (
                  <div className="space-y-1 text-[12.5px] text-rose-400">
                    <p className="font-semibold">Conflicts detected in series:</p>
                    {seriesPreview.conflicts.map((c) => (
                      <p key={c}>• {c}</p>
                    ))}
                  </div>
                )}
              </div>

              <label className="flex items-center gap-2.5 text-[13.5px] cursor-pointer">
                <input
                  type="checkbox"
                  checked={broadcastAnnouncement}
                  onChange={(e) => setBroadcastAnnouncement(e.target.checked)}
                  className="w-4 h-4 accent-[#FFBE38]"
                />
                <span>Notify track students via schedule announcement</span>
              </label>
            </div>

            <div
              className="pt-5 mt-6 border-t flex items-center justify-between gap-3"
              style={{ borderColor: "var(--sp-line)" }}
            >
              <button
                type="button"
                disabled={bookingBusy}
                onClick={() => setReserveSlot(null)}
                className="min-h-[44px] px-4 text-[14px] font-medium text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={bookingBusy || seriesPreview.conflicts.length > 0}
                onClick={handleConfirmReservation}
                className="min-h-[44px] px-5 rounded-[10px] bg-[#FFBE38] hover:bg-[#FFD068] text-[14px] font-bold cursor-pointer disabled:opacity-50"
                style={{ color: "#061321" }}
              >
                {bookingBusy
                  ? "Reserving..."
                  : `Reserve ${seriesPreview.matchingAvailable.length} ${
                      seriesPreview.matchingAvailable.length === 1 ? "slot" : "slots"
                    }`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Booked / Offered Slot Details Drawer */}
      {detailSlot && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Slot details"
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex justify-end"
          onClick={() => setDetailSlot(null)}
        >
          <div
            className="w-full max-w-md h-full overflow-y-auto border-l p-6 flex flex-col justify-between shadow-2xl"
            style={{
              backgroundColor: "var(--sp-panel)",
              borderColor: "var(--sp-line)",
              color: "var(--sp-ink)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-[1.6px] text-[#946000] dark:text-[#FFBE38] block">
                    Slot details
                  </span>
                  <h3 className="text-[22px] font-bold mt-1">{detailSlot.hallName}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setDetailSlot(null)}
                  className="p-1.5 text-[var(--sp-muted)] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div
                className="rounded-[12px] border p-4 space-y-2.5 text-[14px]"
                style={{ backgroundColor: "var(--sp-bg)", borderColor: "var(--sp-line)" }}
              >
                <div className="flex justify-between">
                  <span className="text-[var(--sp-muted)]">Day &amp; date</span>
                  <span className="font-semibold">
                    {detailSlot.dayOfWeek}
                    {detailSlot.date ? ` · ${detailSlot.date}` : ""}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--sp-muted)]">Time (Cairo)</span>
                  <span className="font-semibold">{detailSlot.timeSlot}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--sp-muted)]">Capacity</span>
                  <span className="font-semibold">{detailSlot.capacity || 50} seats</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--sp-muted)]">Status</span>
                  <span className="font-semibold">
                    {detailSlot.status === "BOOKED"
                      ? `Booked (${detailSlot.bookedTrackName || "Track"})`
                      : "Available"}
                  </span>
                </div>
                {detailSlot.bookedByName && (
                  <div className="flex justify-between">
                    <span className="text-[var(--sp-muted)]">Reserved by</span>
                    <span className="font-semibold">{detailSlot.bookedByName}</span>
                  </div>
                )}
                {detailSlot.notes && (
                  <p className="pt-2 border-t text-[13px] text-[var(--sp-muted)]" style={{ borderColor: "var(--sp-line)" }}>
                    {detailSlot.notes}
                  </p>
                )}
              </div>
            </div>

            <div
              className="pt-5 mt-6 border-t flex flex-wrap items-center justify-between gap-2.5"
              style={{ borderColor: "var(--sp-line)" }}
            >
              {canManageSlots && (
                <button
                  type="button"
                  onClick={() => handleDeleteSlot(detailSlot)}
                  className="min-h-[42px] px-3.5 rounded-[10px] border border-rose-500/35 text-rose-400 text-[13.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete</span>
                </button>
              )}

              <div className="flex items-center gap-2 ml-auto">
                {canManageSlots && (
                  <button
                    type="button"
                    onClick={() => {
                      setHallName(detailSlot.hallName);
                      setTimeSlot(detailSlot.timeSlot);
                      setCapacity(String(detailSlot.capacity || 50));
                      setNotes(detailSlot.notes || "");
                      setDetailSlot(null);
                      setShowAddModal(true);
                    }}
                    className="min-h-[42px] px-3.5 rounded-[10px] border text-[13.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
                    style={{ borderColor: "var(--sp-line)" }}
                  >
                    <Copy className="w-4 h-4" />
                    <span>Duplicate</span>
                  </button>
                )}

                {detailSlot.status === "BOOKED" &&
                  (user?.role === "ADMIN" ||
                    user?.role === "CHAIR_PERSON" ||
                    detailSlot.bookedById === user?.id ||
                    (user?.role === "INSTRUCTOR" &&
                      detailSlot.bookedTrackId === user?.assignedTrackId)) && (
                    <button
                      type="button"
                      onClick={() => handleReleaseSlot(detailSlot)}
                      className="min-h-[42px] px-4 rounded-[10px] bg-rose-600 text-[13.5px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      style={{ color: "#FFFFFF" }}
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Release slot</span>
                    </button>
                  )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Offered Hall / Slot Modal */}
      {showAddModal && canManageSlots && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Add offered hall slot"
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setShowAddModal(false)}
        >
          <div
            className="w-full max-w-md rounded-[16px] border p-6 space-y-4 shadow-2xl"
            style={{
              backgroundColor: "var(--sp-panel)",
              borderColor: "var(--sp-line)",
              color: "var(--sp-ink)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[19px] font-bold">Add offered hall or slot</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1.5 text-[var(--sp-muted)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSlot} className="space-y-3.5 text-[13.5px]">
              <div>
                <label className="block font-semibold mb-1.5">Hall / Room name *</label>
                <input
                  type="text"
                  required
                  value={hallName}
                  onChange={(e) => setHallName(e.target.value)}
                  placeholder="e.g. Lab 2 / Room 3"
                  className="w-full min-h-[44px] rounded-[10px] border px-3.5 focus:outline-none focus:border-[#FFBE38]"
                  style={{ backgroundColor: "var(--sp-bg)", borderColor: "var(--sp-line)" }}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1.5">Date *</label>
                  <input
                    type="date"
                    required
                    value={slotDate}
                    onChange={(e) => {
                      setSlotDate(e.target.value);
                      const d = parseLocalDate(e.target.value);
                      if (d) setDayOfWeek(DAY_NAMES[d.getDay()]);
                    }}
                    className="w-full min-h-[44px] rounded-[10px] border px-3"
                    style={{ backgroundColor: "var(--sp-bg)", borderColor: "var(--sp-line)" }}
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1.5">Day</label>
                  <select
                    value={dayOfWeek}
                    onChange={(e) => setDayOfWeek(e.target.value)}
                    className="w-full min-h-[44px] rounded-[10px] border px-3"
                    style={{ backgroundColor: "var(--sp-bg)", borderColor: "var(--sp-line)" }}
                  >
                    {DAY_NAMES.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1.5">Time slot *</label>
                  <input
                    type="text"
                    required
                    value={timeSlot}
                    onChange={(e) => setTimeSlot(e.target.value)}
                    placeholder="10:00 AM - 12:00 PM"
                    className="w-full min-h-[44px] rounded-[10px] border px-3"
                    style={{ backgroundColor: "var(--sp-bg)", borderColor: "var(--sp-line)" }}
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1.5">Repeat weeks</label>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={repeatWeeks}
                    onChange={(e) => setRepeatWeeks(Number(e.target.value) || 1)}
                    className="w-full min-h-[44px] rounded-[10px] border px-3"
                    style={{ backgroundColor: "var(--sp-bg)", borderColor: "var(--sp-line)" }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1.5">Capacity</label>
                  <input
                    type="number"
                    min={1}
                    max={1000}
                    value={capacity}
                    onChange={(e) => setCapacity(e.target.value)}
                    className="w-full min-h-[44px] rounded-[10px] border px-3"
                    style={{ backgroundColor: "var(--sp-bg)", borderColor: "var(--sp-line)" }}
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1.5">Notes</label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Projector, WiFi..."
                    className="w-full min-h-[44px] rounded-[10px] border px-3"
                    style={{ backgroundColor: "var(--sp-bg)", borderColor: "var(--sp-line)" }}
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="min-h-[44px] px-4 rounded-[10px] border font-medium cursor-pointer"
                  style={{ borderColor: "var(--sp-line)" }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingSlot}
                  className="min-h-[44px] px-5 rounded-[10px] bg-[#FFBE38] hover:bg-[#FFD068] font-bold cursor-pointer disabled:opacity-50"
                  style={{ color: "#061321" }}
                >
                  {submittingSlot ? "Saving..." : "Add offered slot"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
