import { callAdmin } from '../../../services/adminBackend';
import type {
  CourseApprovalStatus,
  CourseForReview,
  CourseDetails,
  ExamForReview,
  MaterialForReview,
  Specialty,
  SpecialtyInput,
  ContentReport,
} from '../types';

interface LevelInput {
  name: string;
  code: string;
  display_order: number;
}

const cleanSpecialty = (input: SpecialtyInput) => ({
  name: input.name.trim(),
  code: input.code.trim() || null,
  description: input.description.trim() || null,
});

const cleanLevel = (input: LevelInput) => ({
  name: input.name.trim(),
  code: input.code.trim() || null,
  display_order: input.display_order,
});

export const adminControlApi = {
  // ─── Courses ───────────────────────────────────────────────────────────────

  getCourseQueue: async (status?: CourseApprovalStatus) =>
    (await callAdmin('courses.list', { status })) as unknown as CourseForReview[],

  getCourseDetails: async (courseId: number) =>
    (await callAdmin('courses.details', { courseId })) as unknown as CourseDetails,

  resetCourseToReview: (id: number) => callAdmin('content.decide', { kind: 'course', id, decision: 'pending' }),
  approveCourse: (id: number, notes?: string) => callAdmin('content.decide', { kind: 'course', id, decision: 'approved', notes }),
  rejectCourse: (id: number, notes: string) => callAdmin('content.decide', { kind: 'course', id, decision: 'rejected', notes }),

  // ─── Exams ─────────────────────────────────────────────────────────────────

  getExamQueue: async (status?: CourseApprovalStatus) =>
    (await callAdmin('exams.list', { status })) as unknown as ExamForReview[],

  resetExamToReview: (id: number) => callAdmin('content.decide', { kind: 'exam', id, decision: 'pending' }),
  approveExam: (id: number, notes?: string) => callAdmin('content.decide', { kind: 'exam', id, decision: 'approved', notes }),
  rejectExam: (id: number, notes: string) => callAdmin('content.decide', { kind: 'exam', id, decision: 'rejected', notes }),

  // ─── Material ──────────────────────────────────────────────────────────────

  async getMaterialQueue(status?: CourseApprovalStatus): Promise<MaterialForReview[]> {
    type Raw = Omit<MaterialForReview, 'teacher' | 'course'> & {
      course: { title: string; code: string; teacher: MaterialForReview['teacher'] } | null;
    };
    const rows = (await callAdmin('materials.list', { status })) as unknown as Raw[];
    return rows.map(({ course, ...row }) => ({
      ...row,
      course: course && { title: course.title, code: course.code },
      teacher: course?.teacher ?? null,
    }));
  },

  resetMaterialToReview: (id: number) => callAdmin('content.decide', { kind: 'material', id, decision: 'pending' }),
  approveMaterial: (id: number, notes?: string) => callAdmin('content.decide', { kind: 'material', id, decision: 'approved', notes }),
  rejectMaterial: (id: number, notes: string) => callAdmin('content.decide', { kind: 'material', id, decision: 'rejected', notes }),

  // ─── Specialties ───────────────────────────────────────────────────────────

  getSpecialties: async (): Promise<Specialty[]> => callAdmin('specialties.list', {}),
  createSpecialty: async (input: SpecialtyInput): Promise<Specialty> => callAdmin('specialties.create', cleanSpecialty(input)),
  updateSpecialty: (id: number, input: SpecialtyInput) => callAdmin('specialties.update', { id, ...cleanSpecialty(input) }),
  deleteSpecialty: (id: number) => callAdmin('specialties.remove', { id }),

  // ─── Academic levels ───────────────────────────────────────────────────────

  getAcademicLevels: () => callAdmin('levels.list', {}),
  createAcademicLevel: (input: LevelInput) => callAdmin('levels.create', cleanLevel(input)),
  updateAcademicLevel: (id: number, input: LevelInput) => callAdmin('levels.update', { id, ...cleanLevel(input) }),
  deleteAcademicLevel: (id: number) => callAdmin('levels.remove', { id }),

  // ─── Reports ───────────────────────────────────────────────────────────────

  getContentReports: async (status?: 'open' | 'resolved') =>
    (await callAdmin('reports.list', { status })) as unknown as ContentReport[],
  resolveReport: (reportId: string) => callAdmin('reports.resolve', { reportId }),
  submitCourseReport: (courseId: number, reason: string) => callAdmin('reports.create', { courseId, reason }),
};
