import { analyse, type AnalyseResult } from '@/lib/analyse';
import type { Prompt } from '@/types';

export type FeedbackService = {
  analyseTake: (text: string, secs: number, prompt: Prompt) => AnalyseResult;
};

/** Heuristic stand-in until OpenAI R.O.O.M. scoring is wired. STT uses OpenAI. */
export const heuristicFeedback: FeedbackService = {
  analyseTake: analyse,
};

export const feedbackService = heuristicFeedback;
