import type { AIGenerationConfig, GeneratedQuestion } from '../features/ai-question-generator/types';
import { tables } from './tables';
import { inLanguage } from './text';

interface BankRow {
  course_id: number;
  content: string;
  type: 'multiple_choice' | 'true_false' | 'essay';
  difficulty: string;
  options: { text: string }[] | null;
  correct_answer: string | null;
  explanation: string;
}

/** No AI is called in the demo. These come from the teacher's own question bank. */
export function sampleQuestions({ questionCount, types, difficulty, courseId, language }: AIGenerationConfig): GeneratedQuestion[] {
  const fits = (row: BankRow) => Number(row.course_id === courseId) * 2 + Number(row.difficulty === difficulty);
  return (inLanguage(tables.question_bank, language) as BankRow[])
    .map((row) => ({ row, type: row.type === 'multiple_choice' ? ('mcq' as const) : row.type }))
    .filter(({ type }) => types.includes(type))
    .sort((a, b) => fits(b.row) - fits(a.row))
    .slice(0, questionCount)
    .map(({ row, type }) => ({
      text: row.content,
      type,
      options: type === 'true_false' ? ['True', 'False'] : row.options?.map((option) => option.text),
      correct_answer: type === 'true_false' ? (row.correct_answer === 'true' ? 'True' : 'False') : (row.correct_answer ?? row.explanation),
      explanation: row.explanation,
      marks: type === 'essay' ? 5 : 1,
    }));
}
