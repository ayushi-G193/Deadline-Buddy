import Logo from '../components/Logo'

// Shown only if the Supabase keys are missing (e.g. Vercel environment variables not set yet)
export default function SetupNeeded() {
  return (
    <div className="grid min-h-screen place-items-center px-5">
      <div className="card max-w-lg p-8">
        <Logo />
        <h1 className="mt-6 title text-2xl">Connect Supabase to finish setup</h1>
        <p className="mt-2 text-base text-ink-soft">
          The app can&apos;t find its Supabase keys. Add these two environment variables, then redeploy:
        </p>
        <pre className="mt-4 overflow-x-auto rounded-xl bg-ink p-4 text-[15px] text-white">
          VITE_SUPABASE_URL{'\n'}VITE_SUPABASE_ANON_KEY
        </pre>
        <ul className="mt-4 list-disc space-y-1 pl-5 text-base text-ink-soft">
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
