export const DEFAULT_WEEKLY_GOAL_HOURS = 10;
export const DEFAULT_SYLLABUS_CHAPTERS = 12;

export const STANDARD_SUBJECTS = [
  "Maths",
  "Physics",
  "Chemistry",
  "Biology",
  "Science",
  "English",
  "History",
] as const;

export const PEER_STUDENTS = [
  { name: "Aarav", hours: 14 },
  { name: "Diya", hours: 11 },
  { name: "Kabir", hours: 8 },
] as const;

export type StudySession = {
  id: string;
  date: string;
  subject: string;
  topic: string;
  minutes: number;
  confidence: number;
};

export type SessionDraft = {
  date: string;
  subject: string;
  topic: string;
  minutes: string;
  confidence: number;
};

export type SessionErrors = Partial<Record<keyof SessionDraft, string>>;
export type SyllabusProgress = { completed: number; total: number };
export type SyllabusProgressMap = Record<string, SyllabusProgress>;

const DAY_MS = 24 * 60 * 60 * 1000;

export function localDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseLocalDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);

  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null;
  }
  return date;
}

export function validateSessionDraft(draft: SessionDraft, today: Date): SessionErrors {
  const errors: SessionErrors = {};
  const date = parseLocalDate(draft.date);
  const subject = draft.subject.trim();
  const topic = draft.topic.trim();
  const minutes = Number(draft.minutes);

  if (!draft.date.trim()) {
    errors.date = "Choose a study date.";
  } else if (!date) {
    errors.date = "Enter a valid calendar date.";
  } else if (draft.date > localDateString(today)) {
    errors.date = "Study sessions can't be dated in the future.";
  }

  if (!subject) errors.subject = "Enter or choose a subject.";
  if (!topic) errors.topic = "Enter the topic you studied.";

  if (!draft.minutes.trim()) {
    errors.minutes = "Enter the minutes you studied.";
  } else if (!Number.isInteger(minutes) || minutes <= 0) {
    errors.minutes = "Minutes must be a whole number greater than zero.";
  }

  if (!Number.isInteger(draft.confidence) || draft.confidence < 1 || draft.confidence > 5) {
    errors.confidence = "Choose a confidence rating from 1 to 5.";
  }

  return errors;
}

export function createSampleSessions(today: Date): StudySession[] {
  const samples = [
    { subject: "Maths", topic: "Algebra", minutes: 65, confidence: 4, daysAgo: 0 },
    { subject: "Physics", topic: "Optics", minutes: 45, confidence: 3, daysAgo: 1 },
    { subject: "Chemistry", topic: "Chemical bonding", minutes: 50, confidence: 3, daysAgo: 3 },
    { subject: "Biology", topic: "Cell structure", minutes: 60, confidence: 5, daysAgo: 5 },
    { subject: "English", topic: "Argument essay", minutes: 40, confidence: 4, daysAgo: 6 },
  ];

  return samples.map((sample, index) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - sample.daysAgo);
    return {
      id: `sample-${index + 1}`,
      date: localDateString(date),
      subject: sample.subject,
      topic: sample.topic,
      minutes: sample.minutes,
      confidence: sample.confidence,
    };
  });
}

export function restoreStoredSessions(value: string | null, today: Date): StudySession[] {
  if (value === null) return createSampleSessions(today);

  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    return createSampleSessions(today);
  }
  if (!Array.isArray(parsed)) return createSampleSessions(today);

  return parsed.flatMap((item): StudySession[] => {
    if (!item || typeof item !== "object") return [];
    const candidate = item as Partial<StudySession>;
    const topic = typeof candidate.topic === "string" && candidate.topic.trim()
      ? candidate.topic.trim()
      : "General study";
    const restored = { ...candidate, topic };
    if (
      typeof restored.id !== "string" ||
      typeof restored.date !== "string" ||
      !parseLocalDate(restored.date) ||
      typeof restored.subject !== "string" ||
      !restored.subject.trim() ||
      !Number.isInteger(restored.minutes) ||
      Number(restored.minutes) <= 0 ||
      !Number.isInteger(restored.confidence) ||
      Number(restored.confidence) < 1 ||
      Number(restored.confidence) > 5
    ) {
      return [];
    }
    return [{
      id: restored.id,
      date: restored.date,
      subject: restored.subject.trim(),
      topic,
      minutes: Number(restored.minutes),
      confidence: Number(restored.confidence),
    }];
  });
}

export function matchesSessionSearch(session: StudySession, query: string): boolean {
  const normalized = query.trim().toLocaleLowerCase();
  if (!normalized) return true;
  return `${session.subject} ${session.topic}`.toLocaleLowerCase().includes(normalized);
}

export function createDefaultSyllabusProgress(subjects: string[]): SyllabusProgressMap {
  return Object.fromEntries(
    [...new Set(subjects)].map((subject) => [subject, { completed: 0, total: DEFAULT_SYLLABUS_CHAPTERS }]),
  );
}

export function restoreSyllabusProgress(
  value: string | null,
  subjects: string[],
): SyllabusProgressMap {
  const progress = createDefaultSyllabusProgress(subjects);
  if (!value) return progress;

  try {
    const parsed: unknown = JSON.parse(value);
    if (!parsed || typeof parsed !== "object") return progress;
    const stored = parsed as Record<string, unknown>;
    for (const subject of Object.keys(stored)) {
      const entry = stored[subject];
      if (!entry || typeof entry !== "object") continue;
      const counts = entry as Partial<SyllabusProgress>;
      const total = Number.isInteger(counts.total) && Number(counts.total) > 0
        ? Number(counts.total)
        : DEFAULT_SYLLABUS_CHAPTERS;
      const completed = Number.isInteger(counts.completed) && Number(counts.completed) >= 0
        ? Math.min(Number(counts.completed), total)
        : 0;
      progress[subject] = { completed, total };
    }
    return progress;
  } catch {
    return progress;
  }
}

export function adjustSyllabusCount(
  progress: SyllabusProgressMap,
  subject: string,
  field: "completed" | "total",
  delta: number,
): SyllabusProgressMap {
  const current = progress[subject] ?? { completed: 0, total: DEFAULT_SYLLABUS_CHAPTERS };
  if (field === "total") {
    const total = Math.max(1, current.total + Math.trunc(delta));
    return { ...progress, [subject]: { completed: Math.min(current.completed, total), total } };
  }
  const completed = Math.min(current.total, Math.max(0, current.completed + Math.trunc(delta)));
  return { ...progress, [subject]: { ...current, completed } };
}

export function setSyllabusTotal(
  progress: SyllabusProgressMap,
  subject: string,
  totalValue: number,
): SyllabusProgressMap {
  if (!Number.isFinite(totalValue)) return progress;
  const current = progress[subject] ?? { completed: 0, total: DEFAULT_SYLLABUS_CHAPTERS };
  const total = Math.max(1, Math.floor(totalValue));
  return { ...progress, [subject]: { completed: Math.min(current.completed, total), total } };
}

export function sessionsInLastSevenDays(sessions: StudySession[], today: Date): StudySession[] {
  const todayKey = localDateString(today);
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 6);
  const startKey = localDateString(start);
  return sessions.filter((session) => session.date >= startKey && session.date <= todayKey);
}

export function sortSessionsNewestFirst(sessions: StudySession[]): StudySession[] {
  return [...sessions].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
}

export function getSubjectMinutes(sessions: StudySession[]): { subject: string; minutes: number }[] {
  const totals = new Map<string, number>();
  for (const session of sessions) {
    totals.set(session.subject, (totals.get(session.subject) ?? 0) + session.minutes);
  }
  return [...totals.entries()]
    .map(([subject, minutes]) => ({ subject, minutes }))
    .sort((a, b) => b.minutes - a.minutes || a.subject.localeCompare(b.subject));
}

export function getWeakestSubject(sessions: StudySession[]): { subject: string; average: number } | null {
  if (sessions.length === 0) return null;
  const ratings = new Map<string, { total: number; count: number }>();
  for (const session of sessions) {
    const current = ratings.get(session.subject) ?? { total: 0, count: 0 };
    current.total += session.confidence;
    current.count += 1;
    ratings.set(session.subject, current);
  }

  const weakest = [...ratings.entries()]
    .map(([subject, value]) => ({ subject, average: value.total / value.count }))
    .sort((a, b) => a.average - b.average || a.subject.localeCompare(b.subject))[0];
  return weakest ?? null;
}

export function getInactivityAlerts(
  sessions: StudySession[],
  today: Date,
): { subject: string; days: number }[] {
  const todayOrdinal = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const lastStudied = new Map<string, string>();

  for (const session of sessions) {
    const current = lastStudied.get(session.subject);
    if (!current || session.date > current) lastStudied.set(session.subject, session.date);
  }

  return [...lastStudied.entries()]
    .map(([subject, date]) => {
      const parsed = parseLocalDate(date);
      if (!parsed) return null;
      const ordinal = Date.UTC(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
      return { subject, days: Math.floor((todayOrdinal - ordinal) / DAY_MS) };
    })
    .filter((entry): entry is { subject: string; days: number } => entry !== null && entry.days >= 3)
    .sort((a, b) => b.days - a.days || a.subject.localeCompare(b.subject));
}

export function getGoalProgress(totalMinutes: number, goalHours: number) {
  const studiedHours = totalMinutes / 60;
  const remainingHours = Math.max(0, goalHours - studiedHours);
  return {
    percent: goalHours > 0 ? Math.min(100, Math.round((studiedHours / goalHours) * 100)) : 0,
    remainingHours: Math.round(remainingHours * 10) / 10,
    isMet: studiedHours >= goalHours,
  };
}

export function createDefaultExamDate(today: Date): string {
  return localDateString(new Date(today.getFullYear(), today.getMonth(), today.getDate() + 90));
}

export function getDaysUntilDate(dateValue: string, today: Date): number | null {
  const date = parseLocalDate(dateValue);
  if (!date) return null;
  const todayOrdinal = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const dateOrdinal = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.floor((dateOrdinal - todayOrdinal) / DAY_MS);
}

export function getStudyStreak(sessions: StudySession[], today: Date) {
  const todayKey = localDateString(today);
  const studyDates = [...new Set(sessions.map((session) => session.date))]
    .filter((date) => date <= todayKey && parseLocalDate(date) !== null)
    .sort((a, b) => b.localeCompare(a));
  const latestDate = studyDates[0];

  if (!latestDate) {
    return { days: 0, protected: false, needsSessionToday: true };
  }

  const daysSinceLatest = getDaysUntilDate(todayKey, parseLocalDate(latestDate) ?? today) ?? Number.POSITIVE_INFINITY;
  if (daysSinceLatest > 2) {
    return { days: 0, protected: false, needsSessionToday: true };
  }

  let days = 1;
  let shieldUsed = daysSinceLatest === 2;
  let previousDate = latestDate;

  for (const date of studyDates.slice(1)) {
    const gap = getDaysUntilDate(previousDate, parseLocalDate(date) ?? today);
    if (gap === 1) {
      days += 1;
      previousDate = date;
    } else if (gap === 2 && !shieldUsed) {
      days += 1;
      shieldUsed = true;
      previousDate = date;
    } else {
      break;
    }
  }

  return {
    days,
    protected: shieldUsed,
    needsSessionToday: daysSinceLatest > 0,
  };
}

export function getPeerPace(totalMinutes: number) {
  const userHours = totalMinutes / 60;
  const rank = 1 + PEER_STUDENTS.filter((peer) => peer.hours > userHours).length;
  const nextClassmate = PEER_STUDENTS
    .filter((peer) => peer.hours > userHours)
    .sort((a, b) => a.hours - b.hours)[0];
  const hoursToOvertake = nextClassmate
    ? Math.ceil((nextClassmate.hours - userHours + 0.01) * 10) / 10
    : 0;
  const leaderboard = [
    ...PEER_STUDENTS.map((peer) => ({ ...peer, isUser: false })),
    { name: "You", hours: userHours, isUser: true },
  ].sort((a, b) => b.hours - a.hours || Number(b.isUser) - Number(a.isUser));
  const rankedLeaderboard = leaderboard.map((entry) => ({
    ...entry,
    rank: 1 + leaderboard.filter((other) => other.hours > entry.hours).length,
  }));

  return { userHours, rank, nextClassmate, hoursToOvertake, leaderboard: rankedLeaderboard };
}

export function formatStudyTime(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  if (hours === 0) return `${remainder}m`;
  if (remainder === 0) return `${hours}h`;
  return `${hours}h ${remainder}m`;
}