export const TASK_TYPES = [
  { value: 'assignment', label: 'Assignment' },
  { value: 'quiz', label: 'Quiz' },
  { value: 'exam', label: 'Exam' },
  { value: 'presentation', label: 'Presentation' },
  { value: 'project', label: 'Project' },
]

export const PRIORITIES = [
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
]

export const STATUSES = [
  { value: 'pending', label: 'Not started' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'completed', label: 'Completed' },
]

export const SUBMISSION_MODES = ['LMS', 'Email', 'In class', 'Other']

export const COURSE_COLORS = [
  '#6366f1', // indigo
  '#0ea5e9', // sky
  '#10b981', // emerald
  '#f59e0b', // amber
  '#ef4444', // red
  '#ec4899', // pink
  '#8b5cf6', // violet
  '#14b8a6', // teal
]

export const labelOf = (list, value) => list.find((item) => item.value === value)?.label ?? value

// ---------- Terms ----------
export const TERMS = [1, 2, 3, 4, 5, 6]
// The term the app opens on the first time. Change this number when a new term starts.
export const CURRENT_TERM = 2

// ---------- Programmes ----------
// PGP has sections A–H. PGP-Finance and PGP-LSM have one section each.
export const PROGRAMMES = [
  { value: 'PGP', label: 'PGP', sections: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'] },
  { value: 'PGP-Finance', label: 'PGP-Finance', sections: [] },
  { value: 'PGP-LSM', label: 'PGP-LSM', sections: [] },
]
export const sectionsOf = (programme) => PROGRAMMES.find((p) => p.value === programme)?.sections ?? []
export const programmeLabel = (profile) =>
  profile?.programme ? `${profile.programme}${profile.section ? ` Section ${profile.section}` : ''}` : ''
