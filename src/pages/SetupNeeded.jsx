import Logo from '../components/Logo'

// Shown only if the Supabase keys are missing (e.g. Vercel environment variables not set yet)
export default function SetupNeeded() {
  return (
    <div className="grid min-h-screen place-items-center px-5">
      <div className="card max-w-lg p-8">
        <Logo />
        <h1 className="mt-6 text-xl font-bold text-slate-900">Connect Supabase to finish setup</h1>
        <p className="mt-2 text-sm text-slate-600">
          The app can&apos;t find its Supabase keys. Add these two environment variables, then redeploy:
        </p>
        <pre className="mt-4 overflow-x-auto rounded-xl bg-slate-900 p-4 text-xs text-slate-100">
          VITE_SUPABASE_URL{'\n'}VITE_SUPABASE_ANON_KEY
        </pre>
        <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-slate-600">
          <li>
            <strong>On Vercel:</strong> Project → Settings → Environment Variables, then redeploy.
          </li>
          <li>
            <strong>On your laptop:</strong> copy <code>.env.example</code> to <code>.env.local</code> and fill it in.
          </li>
        </ul>
      </div>
    </div>
  )
}
