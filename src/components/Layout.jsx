import { useState } from 'react'
import { NavLink, Link, Outlet, useLocation } from 'react-router-dom'
import { LayoutDashboard, BookOpen, LogOut, GraduationCap } from 'lucide-react'
import Logo from './Logo'
import Modal from './Modal'
import ProgrammeForm from './ProgrammeForm'
import { useAuth } from '../context/AuthContext'
import { programmeLabel } from '../lib/constants'

const linkClass = ({ isActive }) =>
  `flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive ? 'bg-ink text-white shadow-sm shadow-indigo-900/20' : 'text-slate-500 hover:bg-slate-200/60 hover:text-slate-900'
  }`

export default function Layout() {
  const { profile, user, signOut } = useAuth()
  const name = profile?.name || user?.email
  const [editingProgramme, setEditingProgramme] = useState(false)
  const label = programmeLabel(profile)
  const location = useLocation()

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-paper/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center gap-2 px-4 sm:gap-4">
          <Link to="/" aria-label="DeadlineBuddy home">
            <span className="sm:hidden">
              <Logo showText={false} />
            </span>
            <span className="hidden sm:inline">
              <Logo />
            </span>
          </Link>

          <nav className="ml-1 flex gap-1 sm:ml-4">
            <NavLink to="/" end className={linkClass}>
              <LayoutDashboard size={16} /> Dashboard
            </NavLink>
            <NavLink to="/courses" className={linkClass}>
              <BookOpen size={16} /> Subjects
            </NavLink>
          </nav>

          <div className="ml-auto flex items-center gap-3">
            {label && (
              <button
                onClick={() => setEditingProgramme(true)}
                title="Change programme or section"
                className="flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-700"
              >
                <GraduationCap size={14} />
                <span className="hidden sm:inline">{label}</span>
                <span className="sm:hidden">
                  {profile.section ? `${profile.programme} ${profile.section}` : profile.programme}
                </span>
              </button>
            )}
            <span className="hidden max-w-[180px] truncate text-sm text-slate-500 md:block">{name}</span>
            <button
              onClick={signOut}
              className="flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
              aria-label="Log out"
            >
              <LogOut size={16} />
              <span className="hidden sm:inline">Log out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pb-28 pt-6 sm:pb-16 sm:pt-8">
        <div key={location.pathname} className="page-in">
          <Outlet />
        </div>
      </main>

      <Modal open={editingProgramme} onClose={() => setEditingProgramme(false)} title="Your programme">
        {editingProgramme && <ProgrammeForm onDone={() => setEditingProgramme(false)} />}
      </Modal>
    </div>
  )
}
