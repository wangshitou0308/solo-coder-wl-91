import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeftRight, Filter } from 'lucide-react'
import { changeRecordDb, keyboardDb } from '@/lib/db'
import { useKeyboardStore } from '@/hooks/useKeyboardStore'
import { cn, formatDate } from '@/lib/utils'
import type { ChangeRecord, Keyboard } from '@/types'

type ChangeTypeFilter = 'all' | 'switch' | 'keycap'

interface RecordWithKeyboard extends ChangeRecord {
  keyboard?: Keyboard
}

const switchFields = ['brand', 'type', 'stabilizerModel'] as const
const keycapFields = ['material', 'profile', 'colorway'] as const

const fieldLabels: Record<string, string> = {
  brand: '品牌',
  type: '类型',
  stabilizerModel: '卫星轴',
  material: '材质',
  profile: '高度',
  colorway: '配色',
}

const changeTypeOptions: { value: ChangeTypeFilter; label: string }[] = [
  { value: 'all', label: '全部' },
  { value: 'switch', label: '轴体更换' },
  { value: 'keycap', label: '键帽更换' },
]

export default function ChangeRecords() {
  const { keyboards } = useKeyboardStore()
  const [records, setRecords] = useState<RecordWithKeyboard[]>([])
  const [loading, setLoading] = useState(true)
  const [changeTypeFilter, setChangeTypeFilter] = useState<ChangeTypeFilter>('all')
  const [keyboardFilter, setKeyboardFilter] = useState<string>('all')

  useEffect(() => {
    (async () => {
      setLoading(true)
      const allRecords = await changeRecordDb.getAll()
      const enriched: RecordWithKeyboard[] = []
      for (const rec of allRecords) {
        const kb = await keyboardDb.getById(rec.keyboardId)
        enriched.push({ ...rec, keyboard: kb })
      }
      setRecords(enriched)
      setLoading(false)
    })()
  }, [])

  const filtered = records
    .filter(rec => {
      if (changeTypeFilter !== 'all' && rec.changeType !== changeTypeFilter) return false
      if (keyboardFilter !== 'all' && rec.keyboardId !== keyboardFilter) return false
      return true
    })
    .sort((a, b) => b.changeDate.localeCompare(a.changeDate))

  const parseSnapshot = (snapshot: string) => {
    try {
      return JSON.parse(snapshot)
    } catch {
      return {}
    }
  }

  const renderComparison = (rec: ChangeRecord) => {
    const before = parseSnapshot(rec.beforeSnapshot)
    const after = parseSnapshot(rec.afterSnapshot)
    const fields = rec.changeType === 'switch' ? switchFields : keycapFields

    return (
      <div className="grid grid-cols-2 gap-x-4 mt-3">
        <div>
          <p className="text-xs text-[#8a8a9a] mb-1.5">更换前</p>
          <div className="space-y-1">
            {fields.map(f => (
              <p key={f} className="text-sm">
                <span className="text-[#8a8a9a]">{fieldLabels[f]}: </span>
                <span className={cn(before[f] !== after[f] ? 'text-[#c9a96e]' : 'text-[#f0e6d3]')}>
                  {before[f] ?? '-'}
                </span>
              </p>
            ))}
          </div>
        </div>
        <div>
          <p className="text-xs text-[#8a8a9a] mb-1.5">更换后</p>
          <div className="space-y-1">
            {fields.map(f => (
              <p key={f} className="text-sm">
                <span className="text-[#8a8a9a]">{fieldLabels[f]}: </span>
                <span className={cn(before[f] !== after[f] ? 'text-[#c9a96e]' : 'text-[#f0e6d3]')}>
                  {after[f] ?? '-'}
                </span>
              </p>
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="w-8 h-8 border-2 border-[#c9a96e] border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <h1 className="font-display text-2xl font-bold text-[#f0e6d3]">更换记录</h1>
      </div>

      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-[#8a8a9a]" />
          <span className="text-sm text-[#8a8a9a]">筛选</span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {changeTypeOptions.map(opt => (
            <button
              key={opt.value}
              onClick={() => setChangeTypeFilter(opt.value)}
              className={cn(
                'px-4 py-1.5 rounded-full text-sm transition-colors',
                changeTypeFilter === opt.value
                  ? 'bg-[#c9a96e]/20 text-[#c9a96e]'
                  : 'bg-[#16213e] text-[#8a8a9a] hover:text-[#f0e6d3]'
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <select
          value={keyboardFilter}
          onChange={e => setKeyboardFilter(e.target.value)}
          className="bg-[#0f0f1e] border border-[#c9a96e]/20 rounded-lg px-3 py-2 text-sm text-[#f0e6d3] max-w-xs"
        >
          <option value="all">所有键盘</option>
          {keyboards.map(kb => (
            <option key={kb.id} value={kb.id}>{kb.brand} {kb.model}</option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20">
          <ArrowLeftRight className="w-12 h-12 text-[#8a8a9a] mb-4" />
          <p className="text-[#8a8a9a] text-lg">还没有更换记录</p>
        </div>
      ) : (
        <div className="space-y-0">
          {filtered.map((rec, idx) => (
            <div key={rec.id} className="flex gap-4 items-start">
              <div className="w-20 shrink-0 text-right pt-5">
                <p className="text-xs text-[#8a8a9a]">{formatDate(rec.changeDate)}</p>
                <span
                  className={cn(
                    'inline-block mt-1 text-xs font-medium px-2 py-0.5 rounded-full',
                    rec.changeType === 'switch'
                      ? 'bg-[#c9a96e]/10 text-[#c9a96e]'
                      : 'bg-[#b8463b]/10 text-[#b8463b]'
                  )}
                >
                  {rec.changeType === 'switch' ? '轴体更换' : '键帽更换'}
                </span>
              </div>
              <div className="flex flex-col items-center">
                <div className="w-3 h-3 rounded-full bg-[#c9a96e] shrink-0" />
                {idx < filtered.length - 1 && (
                  <div className="border-l-2 border-[#c9a96e]/30 flex-1 min-h-[24px]" />
                )}
              </div>
              <div className="flex-1 bg-[#16213e] rounded-xl p-5 border border-[#c9a96e]/10 mb-2">
                {rec.keyboard && (
                  <Link
                    to={`/keyboards/${rec.keyboardId}`}
                    className="text-sm text-[#c9a96e] hover:underline font-medium"
                  >
                    {rec.keyboard.brand} {rec.keyboard.model}
                  </Link>
                )}
                {renderComparison(rec)}
                {rec.feelNote && (
                  <p className="mt-3 text-sm text-[#8a8a9a] italic">"{rec.feelNote}"</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
