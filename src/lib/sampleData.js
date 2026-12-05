// Realistic demo data, so the dashboard looks full for the presentation.
// Dates are relative to "now", so there is always something overdue, due today, and so on.

// PGP's Term 2 subjects (same as the master list in supabase/terms_update.sql)
export const SAMPLE_COURSES = [
  { term: 2, name: 'Optimisation with Spreadsheets', code: 'OWS', color: '#6366f1' },
  { term: 2, name: 'Economic Environment', code: 'EE', color: '#0ea5e9' },
  { term: 2, name: 'Cost and Management Accounting', code: 'CMA', color: '#10b981' },
  { term: 2, name: 'Human Resource Management', code: 'HRM', color: '#f59e0b' },
  { term: 2, name: 'Information Systems', code: 'IS', color: '#ef4444' },
  { term: 2, name: 'Corporate Finance', code: 'CF', color: '#ec4899' },
  { term: 2, name: 'Legal and Ethical Perspectives for Managers', code: 'LEPM', color: '#8b5cf6' },
]

export function buildSampleTasks(courses, now = new Date()) {
  // Match by short code or name. Students in other programmes have different subjects,
  // so any task without a match goes to one of their own subjects in turn.
  let next = 0
  const id = (code) => {
    const name = SAMPLE_COURSES.find((c) => c.code === code)?.name.toLowerCase()
    const match = courses.find((c) => c.code === code || c.name.toLowerCase() === name)
    if (match) return match.id
    return courses.length ? courses[next++ % courses.length].id : null
  }
  const hoursFromNow = (h) => new Date(now.getTime() + h * 3600 * 1000).toISOString()
  const dayAt = (days, hour, minute = 0) => {
    const d = new Date(now)
    d.setDate(d.getDate() + days)
    d.setHours(hour, minute, 0, 0)
    return d.toISOString()
  }

  return [
    {
      course_id: id('CMA'),
      title: 'Job costing problem set',
      type: 'assignment',
      due_at: hoursFromNow(-26),
      priority: 'high',
      weightage: 10,
      submission_mode: 'LMS',
    },
    {
      course_id: id('HRM'),
      title: 'Reflection paper: performance appraisal',
      type: 'assignment',
      due_at: hoursFromNow(-5),
      priority: 'medium',
      submission_mode: 'LMS',
    },
    {
      course_id: id('IS'),
      title: 'Quiz 2: ERP and enterprise systems',
      type: 'quiz',
      due_at: hoursFromNow(4),
      priority: 'high',
      weightage: 5,
      submission_mode: 'In class',
    },
    {
      course_id: id('EE'),
      title: 'Monetary policy case write-up',
      type: 'assignment',
      due_at: hoursFromNow(20),
      priority: 'high',
      weightage: 15,
      is_group: true,
      group_name: 'Group 4',
      group_members: 'Asha, Rohan, Meera, Kabir',
      submission_mode: 'LMS',
    },
    {
      course_id: id('OWS'),
      title: 'Linear programming in Solver worksheet',
      type: 'assignment',
      due_at: dayAt(1, 23, 59),
      priority: 'medium',
      status: 'in_progress',
      submission_mode: 'LMS',
    },
    {
      course_id: id('CF'),
      title: 'Quiz: time value of money',
      type: 'quiz',
      due_at: dayAt(2, 9),
      priority: 'medium',
      weightage: 5,
      submission_mode: 'In class',
    },
    {
      course_id: id('IS'),
      title: 'DeadlineBuddy project presentation',
      type: 'presentation',
      due_at: dayAt(3, 14),
      priority: 'high',
      weightage: 20,
      is_group: true,
      group_name: 'Group 4',
      group_members: 'Asha, Rohan, Meera, Kabir',
      submission_mode: 'In class',
      notes: '10-minute demo plus Q&A. Slides due on LMS the night before.',
    },
    {
      course_id: id('CMA'),
      title: 'Mid-term exam',
      type: 'exam',
      due_at: dayAt(5, 10),
      priority: 'high',
      weightage: 30,
      submission_mode: 'In class',
      notes: 'Chapters 1 to 6. Calculator allowed.',
    },
    {
      course_id: id('LEPM'),
      title: 'Case prep: corporate governance',
      type: 'assignment',
      due_at: dayAt(6, 8),
      priority: 'low',
    },
    {
      course_id: id('CF'),
      title: 'Capital budgeting problem set',
      type: 'assignment',
      due_at: dayAt(9, 23, 59),
      priority: 'medium',
      weightage: 5,
      submission_mode: 'LMS',
    },
    {
      course_id: id('OWS'),
      title: 'Optimisation project report',
      type: 'assignment',
      due_at: dayAt(12, 23, 59),
      priority: 'high',
      weightage: 25,
      is_group: true,
      group_name: 'Solver Squad',
      group_members: 'Asha, Dev, Nisha',
      submission_mode: 'Email',
    },
    {
      course_id: id('HRM'),
      title: 'Quiz 3',
      type: 'quiz',
      due_at: dayAt(14, 9),
      priority: 'medium',
      weightage: 5,
      submission_mode: 'In class',
    },
    {
      course_id: id('EE'),
      title: 'End-term exam',
      type: 'exam',
      due_at: dayAt(20, 10),
      priority: 'high',
      weightage: 40,
      submission_mode: 'In class',
    },
    {
      course_id: id('IS'),
      title: 'Quiz 1: information systems basics',
      type: 'quiz',
      due_at: hoursFromNow(-72),
      priority: 'medium',
      status: 'completed',
      completed_at: hoursFromNow(-73),
    },
    {
      course_id: id('CMA'),
      title: 'Problem set 1',
      type: 'assignment',
      due_at: hoursFromNow(-120),
      priority: 'medium',
      status: 'completed',
      completed_at: hoursFromNow(-125),
    },
    {
      course_id: id('LEPM'),
      title: 'Contract law reading notes',
      type: 'assignment',
      due_at: hoursFromNow(-48),
      priority: 'low',
      status: 'completed',
      completed_at: hoursFromNow(-50),
    },
  ]
}
