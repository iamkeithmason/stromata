import Link from 'next/link'
import LogoutButton from './LogoutButton'
import AnalyticsDeviceNote from './AnalyticsDeviceNote'
import AdminNav from './AdminNav'

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-stone-50 font-sans normal-nums">
      <header className="bg-stone-800 text-white px-4 sm:px-8 py-3 flex justify-between items-center gap-4">
        <Link href="/admin" className="shrink-0 text-sm font-medium hover:text-stone-300 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
          Stromata Admin
        </Link>
        <div className="flex items-center gap-4">
          <AnalyticsDeviceNote />
          <LogoutButton />
        </div>
      </header>
      <AdminNav />
      <div id="main-content" tabIndex={-1} className="max-w-3xl mx-auto px-4 sm:px-8 py-6 sm:py-8 outline-none">
        {children}
      </div>
    </div>
  )
}
