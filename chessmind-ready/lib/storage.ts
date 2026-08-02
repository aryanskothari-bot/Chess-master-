"use client";

import type { GameRecord, PlayerProfile, SkillKey } from "./types";

const PROFILE_KEY = "chessmind.profile.v2";
const GAMES_KEY = "chessmind.games.v2";

export const defaultProfile: PlayerProfile = {
  gamesPlayed: 0,
  lessonsCompleted: [],
  lessonScores: {},
  skillScores: { opening: 40, tactics: 35, strategy: 30, endgame: 20, calculation: 30, kingSafety: 38 },
  recurringMistakes: {},
  recentAccuracy: [],
  streak: 1,
  xp: 0,
};

export function getProfile(): PlayerProfile {
  if (typeof window === "undefined") return structuredClone(defaultProfile);
  try {
    const stored = JSON.parse(localStorage.getItem(PROFILE_KEY) || "{}") as Partial<PlayerProfile>;
    return {
      ...structuredClone(defaultProfile),
      ...stored,
      skillScores: { ...defaultProfile.skillScores, ...(stored.skillScores || {}) },
      recurringMistakes: { ...(stored.recurringMistakes || {}) },
      lessonScores: { ...(stored.lessonScores || {}) },
    };
  } catch { return structuredClone(defaultProfile); }
}

export function saveProfile(profile: PlayerProfile) {
  if (typeof window !== "undefined") localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
}

export function getGames(): GameRecord[] {
  if (typeof window === "undefined") return [];
  try { return JSON.parse(localStorage.getItem(GAMES_KEY) || "[]") as GameRecord[]; }
  catch { return []; }
}

export function saveGame(game: GameRecord) {
  const games = [game, ...getGames()].slice(0, 50);
  localStorage.setItem(GAMES_KEY, JSON.stringify(games));
  const profile = getProfile();
  profile.gamesPlayed += 1;
  profile.recentAccuracy = [game.accuracy, ...profile.recentAccuracy].slice(0, 10);
  profile.xp += 75;
  for (const tag of game.mistakeTags) profile.recurringMistakes[tag] = (profile.recurringMistakes[tag] || 0) + 1;
  for (const review of game.reviews) {
    for (const [skill, impact] of Object.entries(review.skillImpact)) {
      const key = skill as SkillKey;
      const n = Number(impact) || 0;
      profile.skillScores[key] = Math.max(0, Math.min(100, Math.round(profile.skillScores[key] + n)));
    }
  }
  saveProfile(profile);
}

export function completeLesson(id: string, score: number, skill: SkillKey) {
  const profile = getProfile();
  if (!profile.lessonsCompleted.includes(id)) profile.lessonsCompleted.push(id);
  profile.lessonScores[id] = Math.max(profile.lessonScores[id] || 0, score);
  profile.skillScores[skill] = Math.min(100, Math.round(profile.skillScores[skill] + score * 0.06));
  profile.xp += Math.max(10, Math.round(score / 2));
  saveProfile(profile);
  return profile;
}
