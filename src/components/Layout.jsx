import { NavLink, Link, Outlet } from 'react-router-dom'
import { LayoutDashboard, BookOpen, LogOut } from 'lucide-react'
import Logo from './Logo'
import { useAuth } from '../context/AuthContext'

const linkClass = ({ isActive }) =>
  `flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
  }`

export default function Layout() {
  const { profile, user, signOut } = useAuth()
  const name = profile?.name || user?.email

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/85 backdrop-blur">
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
        <Outlet />
      </main>
    </div>
  )
}
