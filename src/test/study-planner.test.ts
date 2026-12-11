import { describe, expect, it } from "vitest";

import {
  DEFAULT_WEEKLY_GOAL_HOURS,
  adjustSyllabusCount,
  createDefaultExamDate,
  createDefaultSyllabusProgress,
  createSampleSessions,
  getDaysUntilDate,
  getGoalProgress,
  getInactivityAlerts,
  getPeerPace,
  getStudyStreak,
  matchesSessionSearch,
  restoreStoredSessions,
  setSyllabusTotal,
  getWeakestSubject,
  sessionsInLastSevenDays,
  validateSessionDraft,
  type StudySession,
} from "@/lib/study-planner";

const today = new Date(2026, 11, 7);

function session(id: string, date: string, subject: string, confidence = 3): StudySession {
  return { id, date, subject, topic: "Core concepts", minutes: 30, confidence };
}

describe("study planner rules", () => {
  it("uses a 10-hour default weekly goal", () => {
    expect(DEFAULT_WEEKLY_GOAL_HOURS).toBe(10);
  });

  it("includes today and the previous six days, but not the seventh previous day", () => {
    const sessions = [
      session("today", "2026-12-07", "Maths"),
      session("six-days", "2026-12-01", "Physics"),
      session("seven-days", "2026-11-30", "Chemistry"),
      session("tomorrow", "2026-12-08", "Biology"),
    ];
    expect(sessionsInLastSevenDays(sessions, today).map((entry) => entry.id)).toEqual([
      "today",
      "six-days",
    ]);
  });

  it("preloads five fictional sessions across the last seven days", () => {
    const samples = createSampleSessions(today);
    expect(samples).toHaveLength(5);
    expect(sessionsInLastSevenDays(samples, today)).toHaveLength(5);
    expect(samples.map((entry) => entry.subject).sort()).toEqual(
      ["Maths", "Physics", "Chemistry", "Biology", "English"].sort(),
    );
  });

  it("rejects blank fields, zero or negative minutes, impossible dates, and future dates", () => {
    const blankErrors = validateSessionDraft(
      { date: "", subject: "  ", topic: "  ", minutes: "", confidence: 0 },
      today,
    );
    expect(blankErrors.date).toBeTruthy();
    expect(blankErrors.subject).toBeTruthy();
    expect(blankErrors.topic).toBeTruthy();
    expect(blankErrors.minutes).toBeTruthy();
    expect(blankErrors.confidence).toBeTruthy();
    expect(validateSessionDraft({ date: "2026-12-07", subject: "Maths", topic: "Algebra", minutes: "0", confidence: 3 }, today).minutes).toBeTruthy();
    expect(validateSessionDraft({ date: "2026-12-07", subject: "Maths", topic: "Algebra", minutes: "-5", confidence: 3 }, today).minutes).toBeTruthy();
    expect(validateSessionDraft({ date: "2026-02-31", subject: "Maths", topic: "Algebra", minutes: "30", confidence: 3 }, today).date).toBeTruthy();
    expect(validateSessionDraft({ date: "2026-12-08", subject: "Maths", topic: "Algebra", minutes: "30", confidence: 3 }, today).date).toBeTruthy();
  });

  it("requires a topic and makes topics searchable with subjects", () => {
    const errors = validateSessionDraft(
      { date: "2026-12-07", subject: "Maths", topic: "", minutes: "30", confidence: 3 },
      today,
    );
    expect(errors.topic).toBe("Enter the topic you studied.");
    const logged = session("optics", "2026-12-07", "Physics");
    expect(matchesSessionSearch(logged, "core concepts")).toBe(true);
    expect(matchesSessionSearch(logged, "PHYSICS")).toBe(true);
  });

  it("restores older saved sessions with a neutral topic", () => {
    const legacy = JSON.stringify([
      { id: "old", date: "2026-12-07", subject: "Maths", minutes: 30, confidence: 4 },
    ]);
    expect(restoreStoredSessions(legacy, today).at(0)?.topic).toBe("General study");
  });

  it("identifies the subject with the lowest average confidence", () => {
    const result = getWeakestSubject([
      session("m1", "2026-12-07", "Maths", 4),
      session("m2", "2026-12-06", "Maths", 2),
      session("p1", "2026-12-07", "Physics", 2),
      session("p2", "2026-12-06", "Physics", 2),
    ]);
    expect(result).toEqual({ subject: "Physics", average: 2 });
  });

  it("updates inactivity at three days and target gap at the goal", () => {
    expect(getInactivityAlerts([session("p", "2026-12-04", "Physics")], today)).toEqual([
      { subject: "Physics", days: 3 },
    ]);
    expect(getInactivityAlerts([session("p", "2026-12-05", "Physics")], today)).toEqual([]);
    expect(getGoalProgress(480, 10)).toEqual({ percent: 80, remainingHours: 2, isMet: false });
    expect(getGoalProgress(600, 10)).toEqual({ percent: 100, remainingHours: 0, isMet: true });
  });

  it("sets the exam date 90 calendar days from today and counts down by date", () => {
    expect(createDefaultExamDate(today)).toBe("2027-03-07");
    expect(getDaysUntilDate("2026-12-10", today)).toBe(3);
  });

  it("protects a streak through one missed day, but not two", () => {
    const protectedStreak = getStudyStreak(
      [session("today", "2026-12-07", "Maths"), session("before-gap", "2026-12-05", "Physics")],
      today,
    );
    expect(protectedStreak).toEqual({ days: 2, protected: true, needsSessionToday: false });

    const oneDayLeft = getStudyStreak([session("last", "2026-12-05", "Maths")], today);
    expect(oneDayLeft).toEqual({ days: 1, protected: true, needsSessionToday: true });

    const broken = getStudyStreak([session("last", "2026-12-04", "Maths")], today);
    expect(broken.days).toBe(0);
  });

  it("ranks the user against the fictional classmates using rolling-week hours", () => {
    const pace = getPeerPace(480);
    expect(pace.rank).toBe(3);
    expect(pace.nextClassmate?.name).toBe("Diya");
    expect(pace.hoursToOvertake).toBe(3.1);
    expect(pace.leaderboard.map((entry) => entry.name)).toEqual(["Aarav", "Diya", "You", "Kabir"]);
  });

  it("keeps syllabus counts within their chapter totals and starts subjects at 0 of 12", () => {
    let syllabus = createDefaultSyllabusProgress(["Maths"]);
    expect(syllabus["Maths"]).toEqual({ completed: 0, total: 12 });
    syllabus = adjustSyllabusCount(syllabus, "Maths", "completed", 1);
    expect(syllabus["Maths"]).toEqual({ completed: 1, total: 12 });
    syllabus = setSyllabusTotal(syllabus, "Maths", 1);
    expect(syllabus["Maths"]).toEqual({ completed: 1, total: 1 });
    syllabus = adjustSyllabusCount(syllabus, "Maths", "completed", 1);
    expect(syllabus["Maths"]).toEqual({ completed: 1, total: 1 });
    syllabus = adjustSyllabusCount(syllabus, "Maths", "total", -5);
    expect(syllabus["Maths"]).toEqual({ completed: 1, total: 1 });
  });
});