import Buddy from './Buddy'

export default function Logo({ showText = true, light = false }) {
  return (
    <span className={`flex items-center gap-1.5 ${light ? 'text-white' : 'text-ink'}`}>
      <Buddy mood="later" level={0.8} className="h-10 w-auto" />
      {showText && <span className="font-display pt-1.5 text-[22px] leading-none font-bold">DeadlineBuddy</span>}
    </span>
  )
}
