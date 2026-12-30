export type Tier = "beginner" | "intermediate" | "advanced";

export interface MultipleChoiceQuestion {
  id: string;
  type: "multiple_choice";
  prompt: string;
  options: string[];
}

export interface OrderingQuestion {
  id: string;
  type: "ordering";
  prompt: string;
  items: string[];
}

export interface FillBlankQuestion {
  id: string;
  type: "fill_blank";
  prompt: string;
}

export interface MatchPairsQuestion {
  id: string;
  type: "match_pairs";
  prompt: string;
  left_items: string[];
  right_items: string[];
}

export type Question =
  | MultipleChoiceQuestion
  | OrderingQuestion
  | FillBlankQuestion
  | MatchPairsQuestion;

/** multiple_choice: option index; ordering: displayed indices in learner order;
 * fill_blank: text; match_pairs: [left, right] pairs. */
export type Answer = number | number[] | string | [string, string][];

export type ConceptState = "locked" | "available" | "completed";

export interface WorldConcept {
  id: string;
  title: string;
  difficulty: string;
  state: ConceptState;
}

export interface World {
  id: string;
  title: string;
  order: number;
  status: "live" | "locked";
  total_concepts: number;
  authored_concepts: number;
  completed_concepts: number;
  boss_unlocked: boolean;
  concept_names: string[];
  concepts: WorldConcept[];
}

export interface Profile {
  xp: number;
  level: number;
  hearts: number;
  streak: number;
  badges: string[];
}

export interface Source {
  title: string;
  url: string;
}

export interface Concept {
  id: string;
  world: string;
  title: string;
  difficulty: string;
  lesson_md: string;
  sources: Source[];
  last_verified: string;
  questions: Question[];
  solved_question_ids: string[];
  lab: string | null;
}

export interface AnswerResult {
  correct: boolean;
  xp_gained: number;
  hearts: number;
  out_of_hearts: boolean;
  concept_completed: boolean;
}

export interface Boss {
  world: string;
  size: number;
  questions: Question[];
}

export interface BossResult {
  correct: number;
  total: number;
  score: number;
  passed: boolean;
  xp_gained: number;
  badge: string | null;
}

export interface LabStep {
  id: string;
  prompt: string;
  question: Question;
}

export interface RealModeSpec {
  prompt_template: string;
}

export interface GuideSection {
  title: string;
  body_md: string;
}

export interface Sandbox {
  language: "javascript" | "python";
  task_md: string;
  starter_code: string;
  tests: { name: string; expr: string; expected: unknown }[];
  hints: string[];
  guide: GuideSection[];
}

export interface Lab {
  id: string;
  title: string;
  concept_id: string;
  intro_md: string;
  steps: LabStep[];
  sandbox: Sandbox | null;
  sandbox_completed: boolean;
  real_mode: RealModeSpec | null;
  completed_step_ids: string[];
}

export interface LabStepResult {
  correct: boolean;
  mock_output: string | null;
  lab_completed: boolean;
}

export type PlacementQuestion = Question & { tier: Tier };

export interface Placement {
  taken: boolean;
  questions: PlacementQuestion[];
}

export interface PlacementResult {
  passed_tiers: string[];
  completed_concept_ids: string[];
}

export const MAX_HEARTS = 5;
export const XP_PER_LEVEL = 100;
