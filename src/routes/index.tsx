import { createFileRoute } from "@tanstack/react-router";
import { format } from "date-fns";
import {
  AlertCircle,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  Check,
  CircleHelp,
  Clock3,
  Flame,
  GraduationCap,
  Minus,
  Moon,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
  Target,
  Trash2,
  Trophy,
  Users,
} from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  createDefaultExamDate,
  createSampleSessions,
  DEFAULT_WEEKLY_GOAL_HOURS,
  getDaysUntilDate,
  formatStudyTime,
  getGoalProgress,
  getInactivityAlerts,
  matchesSessionSearch,
  getPeerPace,
  getSubjectMinutes,
  getStudyStreak,
  getWeakestSubject,
  localDateString,
  parseLocalDate,
  restoreStoredSessions,
  restoreSyllabusProgress,
  adjustSyllabusCount,
  sessionsInLastSevenDays,
  setSyllabusTotal,
  sortSessionsNewestFirst,
  STANDARD_SUBJECTS,
  type SyllabusProgressMap,
  validateSessionDraft,
  type SessionDraft,
  type SessionErrors,
  type StudySession,
} from "@/lib/study-planner";

const SESSION_STORAGE_KEY = "studysprint.sessions.v1";
const GOAL_STORAGE_KEY = "studysprint.weekly-goal.v1";
const EXAM_STORAGE_KEY = "studysprint.exam.v1";
const THEME_STORAGE_KEY = "studysprint.theme.v1";
const SYLLABUS_STORAGE_KEY = "studysprint.syllabus.v1";
const CUSTOM_SUBJECT = "__custom_subject__";
const ALL_SUBJECTS = "__all_subjects__";
const DEFAULT_EXAM_NAME = "HS Board Exam";

const emptyDraft = (): SessionDraft => ({
  date: "",
  subject: "",
  topic: "",
  minutes: "",
  confidence: 3,
});

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "StudySprint — Smart Study Planner" },
      {
        name: "description",
        content: "Track study sessions, stay on top of weekly goals, and keep every subject moving forward.",
      },
      { property: "og:title", content: "StudySprint — Smart Study Planner" },
      {
        property: "og:description",
        content: "Track study sessions, stay on top of weekly goals, and keep every subject moving forward.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: StudySprint,
});

function StudySprint() {
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [syllabus, setSyllabus] = useState<SyllabusProgressMap>({});
  const [goalHours, setGoalHours] = useState(DEFAULT_WEEKLY_GOAL_HOURS);
  const [today, setToday] = useState<Date | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [examName, setExamName] = useState(DEFAULT_EXAM_NAME);
  const [examDate, setExamDate] = useState("");
  const [examEditing, setExamEditing] = useState(false);
  const [examNameDraft, setExamNameDraft] = useState(DEFAULT_EXAM_NAME);
  const [examDateDraft, setExamDateDraft] = useState("");
  const [examError, setExamError] = useState("");
  const [form, setForm] = useState<SessionDraft>(emptyDraft);
  const [errors, setErrors] = useState<SessionErrors>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [goalOpen, setGoalOpen] = useState(false);
  const [goalInput, setGoalInput] = useState(String(DEFAULT_WEEKLY_GOAL_HOURS));
  const [goalError, setGoalError] = useState("");
  const [search, setSearch] = useState("");
  const [subjectFilter, setSubjectFilter] = useState(ALL_SUBJECTS);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  useEffect(() => {
    const currentDate = new Date();
    setToday(currentDate);

    try {
      const savedSessions = window.localStorage.getItem(SESSION_STORAGE_KEY);
      const savedGoal = window.localStorage.getItem(GOAL_STORAGE_KEY);
      const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
      const restoredExam = readExamSettings(window.localStorage.getItem(EXAM_STORAGE_KEY), currentDate);
      const restoredSessions = restoreStoredSessions(savedSessions, currentDate);
      const savedSyllabus = window.localStorage.getItem(SYLLABUS_STORAGE_KEY);
      const restoredSyllabus = restoreSyllabusProgress(
        savedSyllabus,
        [...STANDARD_SUBJECTS, ...restoredSessions.map((session) => session.subject)],
      );

      const restoredGoal = Number(savedGoal);
      setSessions(restoredSessions);
      setSyllabus(restoredSyllabus);
      setGoalHours(Number.isFinite(restoredGoal) && restoredGoal > 0 ? restoredGoal : DEFAULT_WEEKLY_GOAL_HOURS);
      setGoalInput(
        Number.isFinite(restoredGoal) && restoredGoal > 0
          ? String(restoredGoal)
          : String(DEFAULT_WEEKLY_GOAL_HOURS),
      );
      setTheme(savedTheme === "dark" ? "dark" : "light");
      setExamName(restoredExam.name);
      setExamNameDraft(restoredExam.name);
      setExamDate(restoredExam.date);
      setExamDateDraft(restoredExam.date);
      setForm((previous) => ({ ...previous, date: localDateString(currentDate) }));
    } catch {
      const samples = createSampleSessions(currentDate);
      setSessions(samples);
      setSyllabus(restoreSyllabusProgress(null, [...STANDARD_SUBJECTS, ...samples.map((session) => session.subject)]));
      setGoalHours(DEFAULT_WEEKLY_GOAL_HOURS);
      setGoalInput(String(DEFAULT_WEEKLY_GOAL_HOURS));
      setExamName(DEFAULT_EXAM_NAME);
      setExamNameDraft(DEFAULT_EXAM_NAME);
      setExamDate(createDefaultExamDate(currentDate));
      setExamDateDraft(createDefaultExamDate(currentDate));
      setForm((previous) => ({ ...previous, date: localDateString(currentDate) }));
    }

    setHydrated(true);
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setToday(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(sessions));
      window.localStorage.setItem(GOAL_STORAGE_KEY, String(goalHours));
      window.localStorage.setItem(EXAM_STORAGE_KEY, JSON.stringify({ name: examName, date: examDate }));
      window.localStorage.setItem(SYLLABUS_STORAGE_KEY, JSON.stringify(syllabus));
    } catch {
      // The planner remains usable for this visit if browser storage is unavailable.
    }
  }, [examDate, examName, goalHours, hydrated, sessions, syllabus]);

  useEffect(() => {
    if (!hydrated) return;
    document.documentElement.classList.toggle("dark", theme === "dark");
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // The selected theme remains active until this page is closed.
    }
  }, [hydrated, theme]);

  const weekSessions = useMemo(
    () => (today ? sessionsInLastSevenDays(sessions, today) : []),
    [sessions, today],
  );
  const weekMinutes = weekSessions.reduce((total, session) => total + session.minutes, 0);
  const progress = getGoalProgress(weekMinutes, goalHours);
  const weakest = getWeakestSubject(sessions);
  const subjectMinutes = getSubjectMinutes(weekSessions);
  const inactivityAlerts = today ? getInactivityAlerts(sessions, today) : [];
  const streak = today
    ? getStudyStreak(sessions, today)
    : { days: 0, protected: false, needsSessionToday: true };
  const peerPace = getPeerPace(weekMinutes);
  const daysUntilExam = today && examDate ? getDaysUntilDate(examDate, today) : null;

  const historySubjects = useMemo(
    () => [...new Set([...STANDARD_SUBJECTS, ...sessions.map((session) => session.subject)])].sort((a, b) => a.localeCompare(b)),
    [sessions],
  );
  const syllabusSubjects = useMemo(
    () => [...new Set([...STANDARD_SUBJECTS, ...sessions.map((session) => session.subject)])].sort((a, b) => a.localeCompare(b)),
    [sessions],
  );
  const filteredSessions = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return sortSessionsNewestFirst(sessions).filter((session) => {
      const matchesSearch = matchesSessionSearch(session, query);
      const matchesSubject = subjectFilter === ALL_SUBJECTS || session.subject === subjectFilter;
      const matchesFrom = !fromDate || session.date >= fromDate;
      const matchesTo = !toDate || session.date <= toDate;
      return matchesSearch && matchesSubject && matchesFrom && matchesTo;
    });
  }, [fromDate, search, sessions, subjectFilter, toDate]);

  const selectedSubject = STANDARD_SUBJECTS.includes(form.subject as (typeof STANDARD_SUBJECTS)[number])
    ? form.subject
    : form.subject
      ? CUSTOM_SUBJECT
      : "";

  function updateForm(changes: Partial<SessionDraft>) {
    setForm((previous) => ({ ...previous, ...changes }));
    setErrors({});
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validation = validateSessionDraft(form, new Date());
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    const entry: StudySession = {
      id: editingId ?? globalThis.crypto.randomUUID(),
      date: form.date,
      subject: form.subject.trim(),
      topic: form.topic.trim(),
      minutes: Number(form.minutes),
      confidence: form.confidence,
    };

    setSessions((previous) =>
      sortSessionsNewestFirst(
        editingId
          ? previous.map((session) => (session.id === editingId ? entry : session))
          : [...previous, entry],
      ),
    );
    setSyllabus((previous) => ({
      ...previous,
      [entry.subject]: previous[entry.subject] ?? { completed: 0, total: 12 },
    }));
    setEditingId(null);
    setForm({ ...emptyDraft(), date: localDateString(new Date()) });
    setErrors({});
  }

  function startEditing(session: StudySession) {
    setEditingId(session.id);
    setForm({
      date: session.date,
      subject: session.subject,
      topic: session.topic,
      minutes: String(session.minutes),
      confidence: session.confidence,
    });
    setErrors({});
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEditing() {
    setEditingId(null);
    setForm({ ...emptyDraft(), date: localDateString(new Date()) });
    setErrors({});
  }

  function saveGoal() {
    const nextGoal = Number(goalInput);
    if (!Number.isFinite(nextGoal) || nextGoal <= 0) {
      setGoalError("Choose a goal greater than zero.");
      return;
    }
    setGoalHours(nextGoal);
    setGoalInput(String(nextGoal));
    setGoalError("");
    setGoalOpen(false);
  }

  function saveExam() {
    if (!examNameDraft.trim()) {
      setExamError("Enter an exam name.");
      return;
    }
    if (!parseLocalDate(examDateDraft)) {
      setExamError("Choose a valid exam date.");
      return;
    }
    setExamName(examNameDraft.trim());
    setExamDate(examDateDraft);
    setExamEditing(false);
    setExamError("");
  }

  function startExamEdit() {
    setExamNameDraft(examName);
    setExamDateDraft(examDate);
    setExamError("");
    setExamEditing(true);
  }

  function clearFilters() {
    setSearch("");
    setSubjectFilter(ALL_SUBJECTS);
    setFromDate("");
    setToDate("");
  }

  function loadSamples() {
    setSessions(createSampleSessions(today ?? new Date()));
  }

  const goalMessage = progress.isMet
    ? "You've reached this week's study goal. Keep the momentum going!"
    : `You're ${formatGoalHours(progress.remainingHours)} hours short of this week's target.`;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card/80">
        <div className="mx-auto grid max-w-[1440px] grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3.5 sm:flex sm:justify-between sm:px-6 lg:px-10">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <BookOpen className="size-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-base font-semibold leading-tight text-foreground">StudySprint</p>
              <p className="mt-0.5 text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                Smart study planner
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2 sm:ml-auto">
            <div className="hidden items-center gap-2 text-sm text-muted-foreground sm:flex">
              <CalendarDays className="size-4" aria-hidden="true" />
              <span>Last 7 days · rolling view</span>
            </div>
            <span className="text-xs font-semibold text-primary sm:hidden">{formatGoalHours(goalHours)}h goal</span>
            <Button
              variant="outline"
              size="icon"
              className="size-10 shrink-0"
              aria-label={theme === "light" ? "Switch to dark mode" : "Switch to light mode"}
              title={theme === "light" ? "Switch to dark mode" : "Switch to light mode"}
              onClick={() => setTheme((current) => (current === "light" ? "dark" : "light"))}
            >
              {theme === "light" ? <Moon className="size-4" aria-hidden="true" /> : <Sun className="size-4" aria-hidden="true" />}
            </Button>
          </div>
        </div>
      </header>

      <nav aria-label="Quick jump" className="sticky top-0 z-30 border-b border-border bg-background/95 shadow-sm backdrop-blur">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-2 px-4 py-1.5 sm:justify-end sm:px-6 lg:px-10">
          <Button asChild variant="ghost" size="sm" className="min-h-10 flex-1 gap-1.5 px-2 text-xs sm:flex-none sm:px-3 sm:text-sm">
            <a href="#overview"><BookOpen className="size-4" aria-hidden="true" />Overview</a>
          </Button>
          <Button asChild variant="ghost" size="sm" className="min-h-10 flex-1 gap-1.5 px-2 text-xs sm:flex-none sm:px-3 sm:text-sm">
            <a href="#quick-log"><Plus className="size-4" aria-hidden="true" />Quick Log</a>
          </Button>
          <Button asChild variant="ghost" size="sm" className="min-h-10 flex-1 gap-1.5 px-2 text-xs sm:flex-none sm:px-3 sm:text-sm">
            <a href="#history"><CalendarDays className="size-4" aria-hidden="true" />History</a>
          </Button>
        </div>
      </nav>

      <main id="overview" className="mx-auto max-w-[1440px] scroll-mt-24 px-4 pb-12 pt-7 sm:px-6 sm:pt-9 lg:px-10 lg:pt-10">
        <section className="mb-7 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-primary">
              <span className="size-2 rounded-full bg-chart-2" aria-hidden="true" />
              Your study rhythm
            </p>
            <h1 className="font-display text-3xl leading-tight text-foreground sm:text-4xl">
              Your week, in focus.
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground sm:text-base">
              Small, steady sessions add up. Here's how your last seven days are shaping up.
            </p>
          </div>
          <Popover
            open={goalOpen}
            onOpenChange={(open) => {
              setGoalOpen(open);
              if (open) {
                setGoalInput(String(goalHours));
                setGoalError("");
              }
            }}
          >
            <PopoverTrigger asChild>
              <Button variant="outline" className="min-h-11 w-full gap-2 sm:w-auto">
                <Target className="size-4 text-primary" aria-hidden="true" />
                <span>Weekly goal · {formatGoalHours(goalHours)}h</span>
                <Pencil className="ml-1 size-3.5 text-muted-foreground" aria-hidden="true" />
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-72">
              <div className="space-y-3">
                <div>
                  <p className="font-semibold text-foreground">Weekly study hours goal</p>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">
                    Set the number of hours you want to study over seven days.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Input
                    aria-label="Weekly study hours goal"
                    type="number"
                    min="0.5"
                    step="0.5"
                    value={goalInput}
                    onChange={(event) => setGoalInput(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") saveGoal();
                    }}
                  />
                  <span className="text-sm text-muted-foreground">hours</span>
                </div>
                {goalError ? <p className="text-sm text-destructive">{goalError}</p> : null}
                <Button className="w-full" onClick={saveGoal}>
                  Save goal
                </Button>
              </div>
            </PopoverContent>
          </Popover>
        </section>

        <section aria-label="Smart alerts" className="mb-7 grid gap-3 md:grid-cols-2">
          {inactivityAlerts.length > 0 ? (
            inactivityAlerts.slice(0, 3).map((alert) => (
              <div
                key={alert.subject}
                role="status"
                className="flex min-h-16 items-start gap-3 rounded-lg border border-destructive/20 bg-destructive/5 px-4 py-3.5"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden="true" />
                <p className="text-sm leading-6 text-foreground">
                  You haven't studied <span className="font-semibold">{alert.subject}</span> for{" "}
                  <span className="font-semibold">{alert.days} days</span>. Time to revise it!
                </p>
              </div>
            ))
          ) : (
            <div
              role="status"
              className="flex min-h-16 items-center gap-3 rounded-lg border border-chart-2/25 bg-chart-2/10 px-4 py-3.5"
            >
              <Check className="size-4 shrink-0 text-chart-2" aria-hidden="true" />
              <p className="text-sm leading-6 text-foreground">
                Your recent subjects are fresh. Keep that steady rhythm going.
              </p>
            </div>
          )}
          <div
            role="status"
            className={`flex min-h-16 items-center gap-3 rounded-lg border px-4 py-3.5 ${progress.isMet ? "border-chart-2/25 bg-chart-2/10" : "border-primary/15 bg-primary/5"}`}
          >
            {progress.isMet ? (
              <Trophy className="size-4 shrink-0 text-chart-2" aria-hidden="true" />
            ) : (
              <Target className="size-4 shrink-0 text-primary" aria-hidden="true" />
            )}
            <p className="text-sm leading-6 text-foreground">{goalMessage}</p>
          </div>
        </section>

        <section aria-label="Weekly summary" className="mb-7 grid grid-cols-2 gap-2.5 sm:gap-3 xl:grid-cols-4">
          <SummaryCard
            icon={<Clock3 className="size-4" aria-hidden="true" />}
            label="Study time"
            value={formatStudyTime(weekMinutes)}
            detail="in the last 7 days"
            tone="primary"
          />
          <div className="rounded-lg border border-border bg-card p-3 shadow-sm sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex size-9 items-center justify-center rounded-lg bg-chart-2/10 text-chart-2">
                <Target className="size-4" aria-hidden="true" />
              </div>
              <span className="text-sm font-semibold tabular-nums text-foreground">{progress.percent}%</span>
            </div>
            <p className="mt-3 text-xs font-medium text-muted-foreground sm:mt-4 sm:text-sm">Weekly goal progress</p>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="truncate text-lg font-semibold tabular-nums text-foreground sm:text-xl">{formatStudyTime(weekMinutes)}</span>
              <span className="shrink-0 text-xs text-muted-foreground sm:text-sm">of {formatGoalHours(goalHours)}h</span>
            </div>
            <div
              className="mt-3 h-2 overflow-hidden rounded-full bg-secondary"
              role="progressbar"
              aria-label="Weekly goal progress"
              aria-valuenow={progress.percent}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div className="h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${progress.percent}%` }} />
            </div>
          </div>
          <SummaryCard
            icon={<CircleHelp className="size-4" aria-hidden="true" />}
            label="Weakest subject"
            value={weakest?.subject ?? "—"}
            detail={weakest ? `Average confidence ${weakest.average.toFixed(1)} / 5` : "No sessions yet"}
            tone="chart-3"
          />
          <SummaryCard
            icon={<Flame className="size-4" aria-hidden="true" />}
            label="Sessions logged"
            value={String(weekSessions.length)}
            detail="in the last 7 days"
            tone="chart-4"
          />
        </section>

        <div className="mb-8 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.65fr)_minmax(300px,0.95fr)]">
          <section aria-labelledby="chart-heading" className="order-3 min-w-0 rounded-lg border border-border bg-card p-5 shadow-sm lg:order-none lg:col-start-1 lg:row-start-1 sm:p-6">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h2 id="chart-heading" className="text-base font-semibold text-foreground">Study time by subject</h2>
                <p className="mt-1 text-sm text-muted-foreground">Hours and minutes across your last 7 days</p>
              </div>
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <ArrowUpRight className="size-4" aria-hidden="true" />
              </div>
            </div>
            <div className="h-[270px] min-w-0 w-full sm:h-[280px]">
              {subjectMinutes.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={subjectMinutes} margin={{ top: 8, right: 6, left: 12, bottom: 0 }}>
                    <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 5" vertical={false} />
                    <XAxis
                      dataKey="subject"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "var(--color-muted-foreground)", fontSize: 10 }}
                      tickFormatter={(value: string) => value.length > 9 ? `${value.slice(0, 8)}…` : value}
                      tickMargin={10}
                      interval={0}
                      angle={-25}
                      textAnchor="end"
                      height={56}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "var(--color-muted-foreground)", fontSize: 11 }}
                      tickFormatter={(value: number) => formatStudyTime(value)}
                      width={68}
                    />
                    <Tooltip
                      cursor={{ fill: "var(--color-muted)", opacity: 0.45 }}
                      contentStyle={{
                        border: "1px solid var(--color-border)",
                        borderRadius: "8px",
                        background: "var(--color-popover)",
                        color: "var(--color-popover-foreground)",
                      }}
                      formatter={(value) => [formatStudyTime(Number(value)), "Study time"]}
                    />
                    <Bar dataKey="minutes" fill="var(--color-chart-1)" radius={[5, 5, 0, 0]} maxBarSize={52} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-muted/40 text-center">
                  <BookOpen className="size-6 text-muted-foreground" aria-hidden="true" />
                  <p className="text-sm font-medium text-foreground">Your next session will show up here</p>
                  <p className="text-xs text-muted-foreground">Log a few minutes to see your subject mix.</p>
                </div>
              )}
            </div>
          </section>

          <section id="quick-log" aria-labelledby="session-form-heading" className="order-1 scroll-mt-24 rounded-lg border border-border bg-card p-5 shadow-sm lg:order-none lg:col-start-2 lg:row-start-1 sm:p-6">
            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.1em] text-primary">
                  <Plus className="size-3.5" aria-hidden="true" />
                  Quick log
                </div>
                <h2 id="session-form-heading" className="text-base font-semibold text-foreground">
                  {editingId ? "Edit study session" : "Add a study session"}
                </h2>
              </div>
              {editingId ? (
                <Button variant="ghost" size="sm" onClick={cancelEditing}>
                  Cancel
                </Button>
              ) : null}
            </div>

            <form className="space-y-4" onSubmit={handleSubmit} noValidate>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground" htmlFor="session-date">Date</label>
                <DatePicker
                  id="session-date"
                  value={form.date}
                  onChange={(date) => updateForm({ date })}
                  placeholder="Choose a date"
                  {...(today ? { disabledAfter: today } : {})}
                />
                {errors.date ? <InlineError>{errors.date}</InlineError> : null}
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground" htmlFor="subject-select">Subject</label>
                <Select
                  value={selectedSubject}
                  onValueChange={(value) => updateForm({ subject: value === CUSTOM_SUBJECT ? "" : value })}
                >
                  <SelectTrigger id="subject-select" className="min-h-11">
                    <SelectValue placeholder="Choose a subject" />
                  </SelectTrigger>
                  <SelectContent>
                    {STANDARD_SUBJECTS.map((subject) => (
                      <SelectItem key={subject} value={subject}>{subject}</SelectItem>
                    ))}
                    <SelectItem value={CUSTOM_SUBJECT}>Custom subject…</SelectItem>
                  </SelectContent>
                </Select>
                {selectedSubject === CUSTOM_SUBJECT ? (
                  <Input
                    aria-label="Custom subject"
                    className="mt-2 min-h-11"
                    placeholder="Type a subject"
                    value={form.subject}
                    onChange={(event) => updateForm({ subject: event.target.value })}
                  />
                ) : null}
                {errors.subject ? <InlineError>{errors.subject}</InlineError> : null}
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground" htmlFor="study-topic">Topic</label>
                <Input
                  id="study-topic"
                  className="min-h-11"
                  placeholder="e.g. Algebra, Optics"
                  value={form.topic}
                  onChange={(event) => updateForm({ topic: event.target.value })}
                  aria-invalid={Boolean(errors.topic)}
                  aria-describedby={errors.topic ? "topic-error" : undefined}
                  required
                />
                {errors.topic ? <InlineError id="topic-error">{errors.topic}</InlineError> : null}
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground" htmlFor="study-minutes">Minutes studied</label>
                <Input
                  id="study-minutes"
                  className="min-h-11"
                  type="number"
                  min="1"
                  step="1"
                  inputMode="numeric"
                  placeholder="e.g. 45"
                  value={form.minutes}
                  onChange={(event) => updateForm({ minutes: event.target.value })}
                  aria-invalid={Boolean(errors.minutes)}
                  aria-describedby={errors.minutes ? "minutes-error" : undefined}
                />
                {errors.minutes ? <InlineError id="minutes-error">{errors.minutes}</InlineError> : null}
              </div>

              <div className="space-y-1.5">
                <p className="text-sm font-medium text-foreground">Confidence rating</p>
                <div className="flex min-h-11 items-center gap-1" role="group" aria-label="Confidence rating from 1 to 5">
                  {[1, 2, 3, 4, 5].map((rating) => (
                    <Button
                      key={rating}
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-10"
                      aria-label={`${rating} out of 5 confidence`}
                      aria-pressed={form.confidence === rating}
                      onClick={() => updateForm({ confidence: rating })}
                    >
                      <span className={`text-xl leading-none ${rating <= form.confidence ? "text-chart-3" : "text-muted-foreground/40"}`} aria-hidden="true">★</span>
                    </Button>
                  ))}
                  <span className="ml-2 text-sm text-muted-foreground">{form.confidence} / 5</span>
                </div>
                {errors.confidence ? <InlineError>{errors.confidence}</InlineError> : null}
              </div>

              <Button type="submit" className="min-h-11 w-full gap-2">
                {editingId ? <Check className="size-4" aria-hidden="true" /> : <Plus className="size-4" aria-hidden="true" />}
                {editingId ? "Save changes" : "Save session"}
              </Button>
            </form>
          </section>
        <section id="history" aria-labelledby="history-heading" className="order-2 scroll-mt-24 lg:order-none lg:col-span-2 lg:row-start-2">
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-[0.1em] text-primary">Your records</p>
              <h2 id="history-heading" className="text-lg font-semibold text-foreground">Study history</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {filteredSessions.length} {filteredSessions.length === 1 ? "session" : "sessions"} shown
              </p>
            </div>
            {sessions.length === 0 ? (
              <Button variant="outline" className="min-h-10 gap-2" onClick={loadSamples}>
                <Sparkles className="size-4" aria-hidden="true" />
                Load sample data
              </Button>
            ) : null}
          </div>

          <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(220px,1.5fr)_minmax(170px,1fr)_minmax(170px,1fr)_minmax(170px,1fr)_auto]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input
                aria-label="Search by subject or topic"
                className="min-h-11 pl-9"
                placeholder="Search subjects or topics…"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            <Select value={subjectFilter} onValueChange={setSubjectFilter}>
              <SelectTrigger aria-label="Filter by subject" className="min-h-11">
                <SelectValue placeholder="All subjects" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_SUBJECTS}>All subjects</SelectItem>
                {historySubjects.map((subject) => (
                  <SelectItem key={subject} value={subject}>{subject}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <DatePicker
              id="history-from-date"
              value={fromDate}
              onChange={setFromDate}
              placeholder="From date"
              ariaLabel="Filter from date"
            />
            <DatePicker
              id="history-to-date"
              value={toDate}
              onChange={setToDate}
              placeholder="To date"
              ariaLabel="Filter to date"
            />
            <Button
              variant="outline"
              className="min-h-11 sm:col-span-2 xl:col-span-1"
              onClick={clearFilters}
              disabled={!search && subjectFilter === ALL_SUBJECTS && !fromDate && !toDate}
            >
              Clear filters
            </Button>
          </div>

          {filteredSessions.length > 0 ? (
            <ul className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3" aria-label="Saved study sessions">
              {filteredSessions.map((session) => (
                <li key={session.id} className="relative min-w-0 rounded-lg border border-border bg-card p-4 shadow-sm">
                  <div className="flex min-w-0 items-center gap-3 pr-20">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                      <BookOpen className="size-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className={`inline-flex max-w-full items-center rounded-full px-2 py-0.5 text-xs font-semibold ${subjectBadgeClass(session.subject)}`}>
                        <span className="truncate">{session.subject}</span>
                        </span>
                        <span className="rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">
                          {formatStudyTime(session.minutes)}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                        <span>{formatSessionDate(session.date)}</span>
                        <span className="max-w-full truncate">Topic: {session.topic}</span>
                        <span className="flex items-center gap-1" aria-label={`${session.confidence} out of 5 confidence`}>
                          <span className="text-chart-3" aria-hidden="true">★</span>
                          Confidence {session.confidence}/5
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="absolute right-2 top-2 flex items-center gap-0.5">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-9"
                      title={`Edit ${session.subject} session`}
                      aria-label={`Edit ${session.subject} session`}
                      onClick={() => startEditing(session)}
                    >
                      <Pencil className="size-4" aria-hidden="true" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-9 text-destructive hover:text-destructive"
                      title={`Delete ${session.subject} session`}
                      aria-label={`Delete ${session.subject} session`}
                      onClick={() => setSessions((previous) => previous.filter((entry) => entry.id !== session.id))}
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          ) : sessions.length > 0 ? (
            <div className="rounded-lg border border-dashed border-border px-4 py-10 text-center">
              <Search className="mx-auto size-5 text-muted-foreground" aria-hidden="true" />
              <p className="mt-3 font-medium text-foreground">No sessions match those filters</p>
              <p className="mt-1 text-sm text-muted-foreground">Try a different subject or date range.</p>
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-border px-4 py-10 text-center">
              <BookOpen className="mx-auto size-5 text-muted-foreground" aria-hidden="true" />
              <p className="mt-3 font-medium text-foreground">No study sessions saved</p>
              <p className="mt-1 text-sm text-muted-foreground">Add a session or bring back the sample entries.</p>
            </div>
          )}
        </section>

        </div>

        <section aria-label="Study momentum widgets" className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-lg border border-border bg-card p-4 shadow-sm sm:p-5 lg:col-span-1">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-violet-accent/10 text-violet-accent">
                  <GraduationCap className="size-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h2 className="truncate text-sm font-semibold text-foreground">Exam countdown</h2>
                  <p className="truncate text-xs text-muted-foreground">{examName}</p>
                </div>
              </div>
              {!examEditing ? (
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-9 shrink-0"
                  title="Edit exam countdown"
                  aria-label="Edit exam countdown"
                  onClick={startExamEdit}
                >
                  <Pencil className="size-4" aria-hidden="true" />
                </Button>
              ) : null}
            </div>
            {!examEditing ? (
              <div className="mt-4 flex items-end justify-between gap-3">
                <div>
                  <p className="font-display text-4xl leading-none text-violet-accent">
                    {daysUntilExam === null ? "—" : Math.max(0, daysUntilExam)}
                  </p>
                  <p className="mt-1 text-sm font-medium text-foreground">
                    {daysUntilExam !== null && daysUntilExam < 0 ? "days since exam" : "days left"}
                  </p>
                </div>
                <p className="pb-1 text-right text-xs text-muted-foreground">
                  {examDate ? formatSessionDate(examDate) : "Choose an exam date"}
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                <Input
                  aria-label="Exam name"
                  className="min-h-10"
                  value={examNameDraft}
                  onChange={(event) => setExamNameDraft(event.target.value)}
                  placeholder="Exam name"
                />
                <DatePicker
                  id="exam-date"
                  value={examDateDraft}
                  onChange={setExamDateDraft}
                  placeholder="Choose exam date"
                  ariaLabel="Exam date"
                />
                {examError ? <InlineError>{examError}</InlineError> : null}
                <div className="flex gap-2">
                  <Button className="min-h-10 flex-1" onClick={saveExam}>Save exam</Button>
                  <Button variant="outline" className="min-h-10" onClick={() => setExamEditing(false)}>Cancel</Button>
                </div>
              </div>
            )}
          </div>

          <div className="rounded-lg border border-border bg-card p-4 shadow-sm sm:p-5 lg:col-span-1">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-chart-3/15 text-chart-3">
                  <Flame className="size-4" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-foreground">Study streak</h2>
                  <p className="text-xs text-muted-foreground">Built one session at a time</p>
                </div>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-violet-accent/10 px-2 py-1 text-[0.68rem] font-semibold text-violet-accent">
                <ShieldCheck className="size-3.5" aria-hidden="true" />
                1-Day Freeze Shield
              </span>
            </div>
            <div className="mt-4 flex items-end gap-2">
              <p className="font-display text-4xl leading-none text-foreground">{streak.days}</p>
              <p className="pb-0.5 text-sm font-medium text-muted-foreground">
                {streak.days === 1 ? "study day" : "study days"}
              </p>
            </div>
            <p className="mt-2 text-sm leading-5 text-muted-foreground">
              {streak.days === 0
                ? "A fresh streak starts with one session today."
                : streak.needsSessionToday && streak.protected
                  ? "Streak protected! Log a session today to keep it going."
                  : streak.needsSessionToday
                    ? "Log a session today to keep your streak rolling."
                    : streak.protected
                      ? "Your freeze shield covered one missed day. Keep it going today."
                      : "Today's session is in. Keep showing up tomorrow."}
            </p>
          </div>

          <div className="col-span-2 rounded-lg border border-border bg-card p-4 shadow-sm sm:p-5">
            <div className="flex items-start gap-2.5">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Users className="size-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-foreground">Peer study pace</h2>
                <p className="text-xs text-muted-foreground">Rolling seven-day hours</p>
              </div>
            </div>
            <div className="mt-3 space-y-1.5">
              {peerPace.leaderboard.map((entry) => (
                <div
                  key={entry.name}
                  className={`flex items-center gap-2 rounded-md border px-2.5 py-1.5 ${entry.isUser ? "border-primary/20 bg-primary/5" : "border-transparent bg-muted/50"}`}
                >
                  <span className="w-6 shrink-0 text-xs font-semibold tabular-nums text-muted-foreground">#{entry.rank}</span>
                  <span className={`min-w-0 flex-1 truncate text-sm ${entry.isUser ? "font-semibold text-primary" : "text-foreground"}`}>
                    {entry.name}{entry.isUser ? " · you" : ""}
                  </span>
                  <span className="shrink-0 text-sm font-semibold tabular-nums text-foreground">{formatGoalHours(entry.hours)}h</span>
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs leading-5 text-muted-foreground">
              {peerPace.rank === 1
                ? "You're leading your study group. Keep setting the pace!"
                : `You're #${peerPace.rank} in your study group — add ${formatGoalHours(peerPace.hoursToOvertake)}h this week to overtake ${peerPace.nextClassmate?.name ?? "the next spot"}!`}
            </p>
          </div>

          <div className="col-span-2 rounded-lg border border-border bg-card p-4 shadow-sm sm:p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-chart-2/10 text-chart-2">
                  <BookOpen className="size-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h2 className="truncate text-sm font-semibold text-foreground">Syllabus progress</h2>
                  <p className="text-xs text-muted-foreground">Chapter check-in by subject</p>
                </div>
              </div>
            </div>
            <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
              {syllabusSubjects.map((subject) => {
                const counts = syllabus[subject] ?? { completed: 0, total: 12 };
                const percent = Math.round((counts.completed / counts.total) * 100);
                return (
                  <div key={subject} className="min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`inline-flex max-w-[52%] items-center truncate rounded-full px-2 py-0.5 text-xs font-semibold ${subjectBadgeClass(subject)}`}>
                        {subject}
                      </span>
                      <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                        {counts.completed} / {counts.total} chapters
                      </span>
                    </div>
                    <div
                      className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary"
                      role="progressbar"
                      aria-label={`${subject} syllabus progress`}
                      aria-valuenow={percent}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >
                      <div className="h-full rounded-full bg-chart-2 transition-[width]" style={{ width: `${percent}%` }} />
                    </div>
                    <div className="mt-1.5 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="size-7"
                          aria-label={`Decrease ${subject} completed chapters`}
                          onClick={() => setSyllabus((previous) => adjustSyllabusCount(previous, subject, "completed", -1))}
                        >
                          <Minus className="size-3" aria-hidden="true" />
                        </Button>
                        <span className="min-w-20 text-center text-xs text-muted-foreground">completed</span>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="size-7"
                          aria-label={`Increase ${subject} completed chapters`}
                          onClick={() => setSyllabus((previous) => adjustSyllabusCount(previous, subject, "completed", 1))}
                        >
                          <Plus className="size-3" aria-hidden="true" />
                        </Button>
                      </div>
                      <label className="flex items-center gap-1 text-[0.68rem] text-muted-foreground">
                        Total
                        <Input
                          key={`${subject}-${counts.total}`}
                          aria-label={`${subject} total chapters`}
                          className="h-7 w-14 px-1.5 text-center text-xs"
                          type="number"
                          min="1"
                          step="1"
                          defaultValue={counts.total}
                          onBlur={(event) => {
                            const total = Number(event.currentTarget.value);
                            if (Number.isInteger(total) && total > 0) {
                              setSyllabus((previous) => setSyllabusTotal(previous, subject, total));
                            } else {
                              event.currentTarget.value = String(counts.total);
                            }
                          }}
                        />
                      </label>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          Your study sessions and goal stay saved in this browser.
        </p>
      </main>
    </div>
  );
}

function SummaryCard({
  icon,
  label,
  value,
  detail,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  detail: string;
  tone: "primary" | "chart-3" | "chart-4";
}) {
  const toneClass = {
    primary: "bg-primary/10 text-primary",
    "chart-3": "bg-chart-3/15 text-chart-3",
    "chart-4": "bg-chart-4/10 text-chart-4",
  }[tone];

  return (
    <div className="rounded-lg border border-border bg-card p-3 shadow-sm sm:p-5">
      <div className="flex size-9 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
        <span className={toneClass}>{icon}</span>
      </div>
      <p className="mt-3 text-xs font-medium text-muted-foreground sm:mt-4 sm:text-sm">{label}</p>
      <p className="mt-1 truncate text-lg font-semibold text-foreground sm:text-xl" title={value}>{value}</p>
      <p className="mt-1 truncate text-[0.68rem] text-muted-foreground sm:text-xs">{detail}</p>
    </div>
  );
}

function InlineError({ children, id }: { children: string; id?: string }) {
  return <p id={id} role="alert" className="text-sm leading-5 text-destructive">{children}</p>;
}

function DatePicker({
  id,
  value,
  onChange,
  placeholder,
  disabledAfter,
  ariaLabel,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  disabledAfter?: Date;
  ariaLabel?: string;
}) {
  const date = value ? parseLocalDate(value) : null;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          aria-label={ariaLabel ?? placeholder}
          className="min-h-11 w-full justify-start gap-2 px-3 text-left font-normal"
        >
          <CalendarDays className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span className={date ? "text-foreground" : "text-muted-foreground"}>
            {date ? format(date, "MMM d, yyyy") : placeholder}
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0">
        <Calendar
          mode="single"
          selected={date ?? undefined}
          onSelect={(selectedDate) => {
            if (selectedDate) onChange(localDateString(selectedDate));
          }}
          disabled={disabledAfter ? { after: disabledAfter } : undefined}
          initialFocus
          className="pointer-events-auto p-3"
        />
      </PopoverContent>
    </Popover>
  );
}

function isStudySession(value: unknown): value is StudySession {
  if (!value || typeof value !== "object") return false;
  const entry = value as Partial<StudySession>;
  return (
    typeof entry.id === "string" &&
    typeof entry.date === "string" &&
    parseLocalDate(entry.date) !== null &&
    typeof entry.subject === "string" &&
    entry.subject.trim().length > 0 &&
    Number.isInteger(entry.minutes) &&
    Number(entry.minutes) > 0 &&
    Number.isInteger(entry.confidence) &&
    Number(entry.confidence) >= 1 &&
    Number(entry.confidence) <= 5
  );
}

function formatGoalHours(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

function formatSessionDate(value: string): string {
  const date = parseLocalDate(value);
  return date ? format(date, "EEEE, MMM d") : value;
}

function subjectBadgeClass(subject: string): string {
  const subjectClasses: Record<string, string> = {
    Maths: "bg-subject-maths text-subject-maths-foreground",
    Physics: "bg-subject-physics text-subject-physics-foreground",
    Chemistry: "bg-subject-chemistry text-subject-chemistry-foreground",
    Biology: "bg-subject-biology text-subject-biology-foreground",
    English: "bg-subject-english text-subject-english-foreground",
  };
  return subjectClasses[subject] ?? "bg-secondary text-secondary-foreground";
}

function readExamSettings(value: string | null, today: Date): { name: string; date: string } {
  const fallback = { name: DEFAULT_EXAM_NAME, date: createDefaultExamDate(today) };
  if (!value) return fallback;

  try {
    const parsed: unknown = JSON.parse(value);
    if (!parsed || typeof parsed !== "object") return fallback;
    const exam = parsed as { name?: unknown; date?: unknown };
    if (typeof exam.name !== "string" || !exam.name.trim() || typeof exam.date !== "string") return fallback;
    if (!parseLocalDate(exam.date)) return fallback;
    return { name: exam.name.trim(), date: exam.date };
  } catch {
    return fallback;
  }
}