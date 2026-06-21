import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { Search, Plus, Keyboard } from 'lucide-react'
import { useKeyboardStore } from '@/hooks/useKeyboardStore'
import { photoDb } from '@/lib/db'
import { cn, formatPrice, getStatusLabel, getLayoutLabel } from '@/lib/utils'
import type { KeyboardStatus, LayoutOption } from '@/types'
import { LayoutLabel } from '@/types'

const statusFilters: { value: KeyboardStatus | 'all'; label: string }[] = [
  { value: 'all', label: '全部' },
  { value: 'in_use', label: '使用中' },
  { value: 'stored', label: '已收纳' },
  { value: 'sold', label: '已出手' },
  { value: 'pending_repair', label: '待维修' },
]

const layoutOptions: { value: LayoutOption | 'all'; label: string }[] = [
  { value: 'all', label: '全部布局' },
  ...(Object.entries(LayoutLabel) as [LayoutOption, string][]).map(([value, label]) => ({
    value,
    label,
  })),
]

const statusBadgeStyles: Record<KeyboardStatus, string> = {
  in_use: 'text-[#4ade80] bg-green-500/10',
  stored: 'text-[#60a5fa] bg-blue-500/10',
  sold: 'text-[#9ca3af] bg-gray-500/10',
  pending_repair: 'text-[#f87171] bg-red-500/10',
}

const statusLabelMap: Record<KeyboardStatus, string> = {
  in_use: '使用中',
  stored: '已收纳',
  sold: '已出手',
  pending_repair: '待维修',
}

export default function KeyboardList() {
  const { keyboards, currentSwitches, currentKeycaps, loadKeyboards, loading } = useKeyboardStore()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<KeyboardStatus | 'all'>('all')
  const [layoutFilter, setLayoutFilter] = useState<LayoutOption | 'all'>('all')
  const [photoUrls, setPhotoUrls] = useState<Map<string, string>>(new Map())
  const urlsRef = useRef<Map<string, string>>(new Map())

  useEffect(() => {
    loadKeyboards()
  }, [loadKeyboards])

  useEffect(() => {
    let cancelled = false

    async function loadPhotos() {
      const newUrls = new Map<string, string>()

      for (const kb of keyboards) {
        if (cancelled) break
        try {
          const photos = await photoDb.getByKeyboard(kb.id)
          if (photos.length > 0 && !cancelled) {
            const url = URL.createObjectURL(
              new Blob([photos[0].data], { type: photos[0].mimeType })
            )
            newUrls.set(kb.id, url)
          }
        } catch {
          // skip failed photo loads
        }
      }

      if (!cancelled) {
        urlsRef.current.forEach((url) => URL.revokeObjectURL(url))
        urlsRef.current = newUrls
        setPhotoUrls(newUrls)
      } else {
        newUrls.forEach((url) => URL.revokeObjectURL(url))
      }
    }

    if (keyboards.length > 0) {
      loadPhotos()
    }

    return () => {
      cancelled = true
    }
  }, [keyboards])

  useEffect(() => {
    return () => {
      urlsRef.current.forEach((url) => URL.revokeObjectURL(url))
    }
  }, [])

  const filtered = keyboards.filter((kb) => {
    if (statusFilter !== 'all' && kb.status !== statusFilter) return false
    if (layoutFilter !== 'all' && kb.layout !== layoutFilter) return false
    if (search) {
      const q = search.toLowerCase()
      if (!kb.brand.toLowerCase().includes(q) && !kb.model.toLowerCase().includes(q)) return false
    }
    return true
  })

  if (loading && keyboards.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-[#8a8a9a]">加载中...</div>
    )
  }

  if (keyboards.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <Plus className="w-16 h-16 text-[#8a8a9a]" />
        <p className="text-[#8a8a9a]">还没有添加任何键盘</p>
        <Link
          to="/keyboards/new"
          className="flex items-center gap-2 px-4 py-2 bg-[#c9a96e] text-[#1a1a2e] rounded-lg font-medium"
        >
          <Plus className="w-4 h-4" />
          添加第一把键盘
        </Link>
      </div>
    )
  }

  return (
    <div>
      <div className="space-y-3 mb-6">
        <div className="flex items-center gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8a8a9a]" />
            <input
              type="text"
              placeholder="搜索品牌或型号..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-[#16213e] border border-[#c9a96e]/10 rounded-lg text-[#f0e6d3] placeholder-[#8a8a9a] focus:outline-none focus:border-[#c9a96e]/40"
            />
          </div>
          <select
            value={layoutFilter}
            onChange={(e) => setLayoutFilter(e.target.value as LayoutOption | 'all')}
            className="px-3 py-2 bg-[#16213e] border border-[#c9a96e]/10 rounded-lg text-[#f0e6d3] focus:outline-none focus:border-[#c9a96e]/40"
          >
            {layoutOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-wrap gap-2">
          {statusFilters.map((filter) => (
            <button
              key={filter.value}
              onClick={() => setStatusFilter(filter.value)}
              className={cn(
                'px-3 py-1 rounded-full text-sm border transition',
                statusFilter === filter.value
                  ? 'bg-[#c9a96e]/20 text-[#c9a96e] border-[#c9a96e]'
                  : 'text-[#8a8a9a] border-[#8a8a9a]/20 hover:text-[#f0e6d3]'
              )}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((kb) => {
          const sw = currentSwitches.get(kb.id)
          const kc = currentKeycaps.get(kb.id)
          const photoUrl = photoUrls.get(kb.id)

          return (
            <Link
              key={kb.id}
              to={`/keyboards/${kb.id}`}
              className="flex gap-4 p-4 bg-[#16213e] rounded-xl border border-[#c9a96e]/10 hover:border-[#c9a96e]/40 transition"
            >
              <div className="shrink-0">
                {photoUrl ? (
                  <img
                    src={photoUrl}
                    alt={`${kb.brand} ${kb.model}`}
                    className="w-32 h-24 object-cover rounded-lg"
                  />
                ) : (
                  <div className="w-32 h-24 bg-[#1a1a2e] rounded-lg flex items-center justify-center">
                    <Keyboard className="w-8 h-8 text-[#8a8a9a]" />
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0 flex flex-col justify-between">
                <div>
                  <h3 className="font-display text-lg font-bold text-[#f0e6d3] truncate">
                    {kb.brand} {kb.model}
                  </h3>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs bg-[#c9a96e]/10 text-[#c9a96e] px-2 py-0.5 rounded">
                      {getLayoutLabel(kb.layout)}
                    </span>
                    <span
                      className={cn(
                        'text-xs px-2 py-0.5 rounded',
                        statusBadgeStyles[kb.status]
                      )}
                    >
                      {statusLabelMap[kb.status]}
                    </span>
                  </div>
                  {sw && (
                    <p className="text-sm text-[#8a8a9a] mt-1 truncate">
                      {sw.brand} {sw.type}
                    </p>
                  )}
                  {kc && (
                    <p className="text-sm text-[#8a8a9a] truncate">
                      {kc.profile} {kc.material}
                    </p>
                  )}
                </div>
                <p className="font-display text-[#c9a96e] font-bold">
                  {formatPrice(kb.price)}
                </p>
              </div>
            </Link>
          )
        })}
      </div>

      {filtered.length === 0 && keyboards.length > 0 && (
        <div className="flex flex-col items-center justify-center py-16 text-[#8a8a9a]">
          <Search className="w-12 h-12 mb-3" />
          <p>没有找到匹配的键盘</p>
        </div>
      )}

      <Link
        to="/keyboards/new"
        className="fixed bottom-24 right-6 md:bottom-6 bg-[#c9a96e] text-[#1a1a2e] rounded-full w-14 h-14 shadow-lg flex items-center justify-center"
      >
        <Plus className="w-6 h-6" />
      </Link>
    </div>
  )
}
