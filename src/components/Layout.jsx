import { useState } from 'react'
import { NavLink, Link, Outlet } from 'react-router-dom'
import { LogOut } from 'lucide-react'
import Logo from './Logo'
import Modal from './Modal'
import ProgrammeForm from './ProgrammeForm'
import { useAuth } from '../context/AuthContext'
import { programmeLabel } from '../lib/constants'

const linkClass = ({ isActive }) =>
  `rounded-full px-2.5 py-2 text-base max-[374px]:px-2 max-[374px]:text-[15px] leading-none font-semibold transition-colors sm:px-4 ${
    isActive ? 'bg-wall text-ink' : 'text-ink-soft hover:text-ink'
  }`

export default function Layout() {
  const { profile, user, signOut } = useAuth()
  const name = profile?.name || user?.email
  const [editingProgramme, setEditingProgramme] = useState(false)
  const label = programmeLabel(profile)

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-1 px-4 max-[374px]:px-2 sm:gap-4">
          <Link to="/" aria-label="DeadlineBuddy home">
            <span className="sm:hidden">
              <Logo showText={false} />
            </span>
            <span className="hidden sm:inline">
              <Logo />
            </span>
          </Link>

          <nav className="flex sm:ml-3 sm:gap-1">
            <NavLink to="/" end className={linkClass}>
              Deadlines
            </NavLink>
            <NavLink to="/courses" className={linkClass}>
              Subjects
            </NavLink>
          </nav>

          <div className="ml-auto flex items-center gap-1.5 sm:gap-3">
            {label && (
              <button
                onClick={() => setEditingProgramme(true)}
                title="Change programme or section"
                className="rounded-full border-2 border-line px-2.5 py-1.5 text-[15px] leading-none font-medium whitespace-nowrap hover:border-ink"
              >
                <span className="hidden sm:inline">{label}</span>
                <span className="sm:hidden">
                  {profile.section ? `${profile.programme} ${profile.section}` : profile.programme}
                </span>
              </button>
            )}
            <span className="hidden max-w-[180px] truncate text-[15px] text-ink-soft lg:block">{name}</span>
            <button
              onClick={signOut}
              className="flex items-center gap-1.5 rounded-full p-1.5 text-[15px] sm:p-2 font-medium text-ink-soft hover:text-ink"
              aria-label="Log out"
            >
              <LogOut size={18} />
              <span className="hidden sm:inline">Log out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-28 pt-6 sm:pb-16 sm:pt-8">
        <Outlet />
      </main>

      <Modal open={editingProgramme} onClose={() => setEditingProgramme(false)} title="Your programme">
        {editingProgramme && <ProgrammeForm onDone={() => setEditingProgramme(false)} />}
      </Modal>
    </div>
  )
}
