export type SkillKey = "opening" | "tactics" | "strategy" | "endgame" | "calculation" | "kingSafety";

export type Classification = "brilliant" | "great" | "best" | "good" | "inaccuracy" | "mistake" | "blunder";

export type MoveReview = {
  classification: Classification;
  summary: string;
  whatYouDidWell: string;
  whatWentWrong: string;
  betterPlan: string;
  candidateMoves: string[];
  principle: string;
  tags: string[];
  skillImpact: Partial<Record<SkillKey, number>>;
};

export type GameRecord = {
  id: string;
  createdAt: string;
  result: string;
  pgn: string;
  moves: string[];
  reviews: MoveReview[];
  accuracy: number;
  mistakeTags: string[];
};

export type PlayerProfile = {
  gamesPlayed: number;
  lessonsCompleted: string[];
  lessonScores: Record<string, number>;
  skillScores: Record<SkillKey, number>;
  recurringMistakes: Record<string, number>;
  recentAccuracy: number[];
  streak: number;
  xp: number;
};
