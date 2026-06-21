import { NavLink, Outlet } from 'react-router-dom'
import { LayoutDashboard, Keyboard, Music, ArrowLeftRight } from 'lucide-react'
import MobileNav from './MobileNav'

const navItems = [
  { to: '/', label: '数据看板', icon: LayoutDashboard },
  { to: '/keyboards', label: '键盘列表', icon: Keyboard },
  { to: '/sound-library', label: '打字音库', icon: Music },
  { to: '/change-records', label: '更换记录', icon: ArrowLeftRight },
]

export default function Layout() {
  return (
    <div className="flex min-h-screen">
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-[#0f0f1e] border-r border-[#c9a96e]/20">
        <div className="flex items-center gap-3 px-6 h-14 border-b border-[#c9a96e]/10">
          <Keyboard className="w-6 h-6 text-[#c9a96e]" />
          <span className="font-display text-xl font-bold text-[#c9a96e] tracking-wide">
            KB Manager
          </span>
        </div>

        <nav className="flex-1 py-4 px-3 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors border-l-2 ${
                  isActive
                    ? 'text-[#c9a96e] bg-[#c9a96e]/10 border-[#c9a96e]'
                    : 'text-[#8a8a9a] border-transparent hover:text-[#f0e6d3]'
                }`
              }
            >
              <item.icon className="w-5 h-5" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="px-6 py-4 border-t border-[#c9a96e]/10">
          <p className="text-xs text-[#8a8a9a]">数据存储于浏览器 IndexedDB</p>
        </div>
      </aside>

      <div className="flex-1 md:ml-64 flex flex-col min-h-screen bg-[#1a1a2e]">
        <header className="h-14 bg-[#16213e] border-b border-[#c9a96e]/10 flex items-center px-6 shrink-0" />
        <main className="flex-1 p-6 overflow-auto">
          <Outlet />
        </main>
      </div>

      <MobileNav items={navItems} />
    </div>
  )
}
