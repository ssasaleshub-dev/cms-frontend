export const APP_NAME = 'SSA-CMS'

/** The client's SSA logo with the project name beside it. */
export default function Brand({ onDark }: { onDark?: boolean }) {
  return (
    <span className="flex items-center gap-3">
      <img src="/logo-icon.png" alt="SSA" width={44} height={44} />
      <span className={`text-xl font-bold tracking-tight ${onDark ? 'text-white' : 'text-brand-800'}`}>{APP_NAME}</span>
    </span>
  )
}
