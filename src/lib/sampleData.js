// Realistic demo data, so the dashboard looks full for the presentation.
// Dates are relative to "now", so there is always something overdue, due today, and so on.

export const SAMPLE_COURSES = [
  { name: 'Marketing Management', code: 'MM', credits: 3, color: '#6366f1' },
  { name: 'Financial Accounting', code: 'FA', credits: 3, color: '#0ea5e9' },
  { name: 'Organisational Behaviour', code: 'OB', credits: 2, color: '#10b981' },
  { name: 'Managerial Economics', code: 'ME', credits: 3, color: '#f59e0b' },
  { name: 'Business Statistics', code: 'BS', credits: 2, color: '#ec4899' },
]

export function buildSampleTasks(courses, now = new Date()) {
  const id = (code) => courses.find((c) => c.code === code)?.id ?? null
  const hoursFromNow = (h) => new Date(now.getTime() + h * 3600 * 1000).toISOString()
  const dayAt = (days, hour, minute = 0) => {
    const d = new Date(now)
    d.setDate(d.getDate() + days)
    d.setHours(hour, minute, 0, 0)
    return d.toISOString()
  }

  return [
    { course_id: id('FA'), title: 'Journal entries problem set', type: 'assignment', due_at: hoursFromNow(-26), priority: 'high', weightage: 10, submission_mode: 'LMS' },
    { course_id: id('OB'), title: 'Reflection paper: team dynamics', type: 'assignment', due_at: hoursFromNow(-5), priority: 'medium', submission_mode: 'LMS' },
    { course_id: id('MM'), title: 'Quiz 2: segmentation and targeting', type: 'quiz', due_at: hoursFromNow(4), priority: 'high', weightage: 5, submission_mode: 'In class' },
    { course_id: id('ME'), title: 'Demand estimation case write-up', type: 'assignment', due_at: hoursFromNow(20), priority: 'high', weightage: 15, is_group: true, group_name: 'Group 4', group_members: 'Asha, Rohan, Meera, Kabir', submission_mode: 'LMS' },
    { course_id: id('BS'), title: 'Descriptive statistics worksheet', type: 'assignment', due_at: dayAt(1, 23, 59), priority: 'medium', status: 'in_progress', submission_mode: 'LMS' },
    { course_id: id('BS'), title: 'Hypothesis testing quiz', type: 'quiz', due_at: dayAt(2, 9), priority: 'medium', weightage: 5, submission_mode: 'In class' },
    { course_id: id('MM'), title: 'Brand audit presentation', type: 'presentation', due_at: dayAt(3, 14), priority: 'high', weightage: 20, is_group: true, group_name: 'Group 4', group_members: 'Asha, Rohan, Meera, Kabir', submission_mode: 'In class', notes: '10-minute presentation plus Q&A. Slides due on LMS the night before.' },
    { course_id: id('FA'), title: 'Mid-term exam', type: 'exam', due_at: dayAt(5, 10), priority: 'high', weightage: 30, submission_mode: 'In class', notes: 'Chapters 1 to 6. Calculator allowed.' },
    { course_id: id('OB'), title: 'Case prep: leadership styles', type: 'assignment', due_at: dayAt(6, 8), priority: 'low' },
    { course_id: id('ME'), title: 'Problem set 3: elasticity', type: 'assignment', due_at: dayAt(9, 23, 59), priority: 'medium', weightage: 5, submission_mode: 'LMS' },
    { course_id: id('BS'), title: 'Regression project report', type: 'assignment', due_at: dayAt(12, 23, 59), priority: 'high', weightage: 25, is_group: true, group_name: 'Stats Squad', group_members: 'Asha, Dev, Nisha', submission_mode: 'Email' },
    { course_id: id('ME'), title: 'Quiz 3', type: 'quiz', due_at: dayAt(14, 9), priority: 'medium', weightage: 5, submission_mode: 'In class' },
    { course_id: id('MM'), title: 'End-term exam', type: 'exam', due_at: dayAt(20, 10), priority: 'high', weightage: 40, submission_mode: 'In class' },
    { course_id: id('MM'), title: 'Quiz 1: marketing basics', type: 'quiz', due_at: hoursFromNow(-72), priority: 'medium', status: 'completed', completed_at: hoursFromNow(-73) },
    { course_id: id('FA'), title: 'Problem set 1', type: 'assignment', due_at: hoursFromNow(-120), priority: 'medium', status: 'completed', completed_at: hoursFromNow(-125) },
    { course_id: id('OB'), title: 'Personality assessment write-up', type: 'assignment', due_at: hoursFromNow(-48), priority: 'low', status: 'completed', completed_at: hoursFromNow(-50) },
  ]
}
