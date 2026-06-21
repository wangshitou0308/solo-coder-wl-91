import { useState, useEffect, useRef, useCallback } from 'react'
import { Music, Upload, Trash2, Search, Check, X, GitCompare } from 'lucide-react'
import { useKeyboardStore } from '@/hooks/useKeyboardStore'
import { soundDb, keyboardDb, switchDb, keycapDb } from '@/lib/db'
import { cn, formatDate } from '@/lib/utils'
import type { TypingSound, Keyboard, SwitchInfo, KeycapInfo } from '@/types'

interface SoundWithDetails {
  sound: TypingSound
  keyboard?: Keyboard
  switchInfo?: SwitchInfo
  keycap?: KeycapInfo
  audioUrl: string
}

function SoundCard({
  item,
  compareMode,
  selected,
  onToggleSelect,
  onDelete,
}: {
  item: SoundWithDetails
  compareMode: boolean
  selected: boolean
  onToggleSelect: () => void
  onDelete: () => void
}) {
  const { sound, keyboard, switchInfo, keycap, audioUrl } = item

  return (
    <div className="bg-[#16213e] rounded-xl p-4 border border-[#c9a96e]/10">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-3">
            {compareMode && (
              <button
                onClick={onToggleSelect}
                className={cn(
                  'w-5 h-5 rounded border flex items-center justify-center flex-shrink-0',
                  selected
                    ? 'bg-[#c9a96e] border-[#c9a96e]'
                    : 'border-[#8a8a9a]'
                )}
              >
                {selected && <Check className="w-3 h-3 text-[#16213e]" />}
              </button>
            )}
            <span className="text-[#f0e6d3] font-medium">
              {keyboard ? `${keyboard.brand} ${keyboard.model}` : '未知键盘'}
            </span>
          </div>
          <span className="text-[#8a8a9a] text-sm ml-0">
            {formatDate(sound.recordedAt)}
          </span>
        </div>
        <button
          onClick={onDelete}
          className="text-red-400 hover:text-red-300 p-1"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      <div className="flex flex-wrap gap-2 mt-2">
        {switchInfo && (
          <span className="bg-[#c9a96e]/10 text-[#c9a96e] text-xs px-2 py-0.5 rounded">
            {switchInfo.brand} {switchInfo.type}
          </span>
        )}
        {keycap && (
          <span className="bg-[#c9a96e]/10 text-[#c9a96e] text-xs px-2 py-0.5 rounded">
            {keycap.profile} {keycap.material}
          </span>
        )}
      </div>

      <div className="mt-3">
        <audio controls className="w-full h-8" src={audioUrl} />
      </div>

      {sound.feelNote && (
        <p className="text-sm text-[#8a8a9a] italic mt-2">{sound.feelNote}</p>
      )}
    </div>
  )
}

function UploadModal({
  onClose,
  onUploaded,
}: {
  onClose: () => void
  onUploaded: () => void
}) {
  const { keyboards, currentSwitches, currentKeycaps, addSound } = useKeyboardStore()
  const [selectedKeyboardId, setSelectedKeyboardId] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [feelNote, setFeelNote] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const selectedSwitch = selectedKeyboardId
    ? currentSwitches.get(selectedKeyboardId)
    : undefined
  const selectedKeycap = selectedKeyboardId
    ? currentKeycaps.get(selectedKeyboardId)
    : undefined

  const handleSubmit = async () => {
    if (!selectedKeyboardId || !file) return
    setSubmitting(true)
    try {
      await addSound(
        selectedKeyboardId,
        selectedSwitch?.id ?? '',
        selectedKeycap?.id ?? '',
        file,
        feelNote
      )
      onUploaded()
      onClose()
    } catch {
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
      <div className="bg-[#1a1a2e] rounded-xl p-6 w-full max-w-md border border-[#c9a96e]/10">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-medium text-[#f0e6d3]">上传打字音</h2>
          <button onClick={onClose} className="text-[#8a8a9a] hover:text-[#f0e6d3]">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm text-[#8a8a9a] mb-1">选择键盘</label>
            <select
              value={selectedKeyboardId}
              onChange={(e) => setSelectedKeyboardId(e.target.value)}
              className="w-full bg-[#16213e] text-[#f0e6d3] rounded-lg px-3 py-2 border border-[#c9a96e]/10"
            >
              <option value="">请选择键盘</option>
              {keyboards.map((kb) => (
                <option key={kb.id} value={kb.id}>
                  {kb.brand} {kb.model}
                </option>
              ))}
            </select>
          </div>

          {selectedKeyboardId && (
            <div className="flex gap-2">
              {selectedSwitch && (
                <span className="bg-[#c9a96e]/10 text-[#c9a96e] text-xs px-2 py-1 rounded">
                  轴体: {selectedSwitch.brand} {selectedSwitch.type}
                </span>
              )}
              {selectedKeycap && (
                <span className="bg-[#c9a96e]/10 text-[#c9a96e] text-xs px-2 py-1 rounded">
                  键帽: {selectedKeycap.profile} {selectedKeycap.material}
                </span>
              )}
            </div>
          )}

          <div>
            <label className="block text-sm text-[#8a8a9a] mb-1">音频文件</label>
            <input
              type="file"
              accept="audio/*"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="w-full text-[#f0e6d3] text-sm file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-sm file:bg-[#c9a96e]/20 file:text-[#c9a96e]"
            />
          </div>

          <div>
            <label className="block text-sm text-[#8a8a9a] mb-1">手感笔记</label>
            <textarea
              value={feelNote}
              onChange={(e) => setFeelNote(e.target.value)}
              rows={3}
              className="w-full bg-[#16213e] text-[#f0e6d3] rounded-lg px-3 py-2 border border-[#c9a96e]/10 resize-none"
              placeholder="描述一下手感..."
            />
          </div>

          <div className="flex gap-3 justify-end">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-[#8a8a9a] hover:text-[#f0e6d3] border border-[#8a8a9a]/30"
            >
              取消
            </button>
            <button
              onClick={handleSubmit}
              disabled={!selectedKeyboardId || !file || submitting}
              className={cn(
                'px-4 py-2 rounded-lg font-medium',
                selectedKeyboardId && file && !submitting
                  ? 'bg-[#c9a96e] text-[#16213e] hover:bg-[#c9a96e]/90'
                  : 'bg-[#c9a96e]/30 text-[#16213e]/50 cursor-not-allowed'
              )}
            >
              {submitting ? '上传中...' : '上传'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function ComparisonPanel({
  items,
  onClear,
}: {
  items: SoundWithDetails[]
  onClear: () => void
}) {
  if (items.length === 0) return null

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-[#1a1a2e] border-t border-[#c9a96e]/20 p-4 z-40">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-[#f0e6d3] font-medium">声音对比</h3>
        <button
          onClick={onClear}
          className="text-sm text-[#8a8a9a] hover:text-[#f0e6d3] flex items-center gap-1"
        >
          <X className="w-3 h-3" /> 清除选择
        </button>
      </div>
      <div
        className="grid gap-4"
        style={{ gridTemplateColumns: `repeat(${items.length}, 1fr)` }}
      >
        {items.map((item) => (
          <div
            key={item.sound.id}
            className="bg-[#16213e] rounded-lg p-3 border border-[#c9a96e]/10"
          >
            <p className="text-[#f0e6d3] font-medium text-sm">
              {item.keyboard ? `${item.keyboard.brand} ${item.keyboard.model}` : '未知键盘'}
            </p>
            <div className="flex flex-wrap gap-1 mt-1">
              {item.switchInfo && (
                <span className="bg-[#c9a96e]/10 text-[#c9a96e] text-xs px-1.5 py-0.5 rounded">
                  {item.switchInfo.brand} {item.switchInfo.type}
                </span>
              )}
              {item.keycap && (
                <span className="bg-[#c9a96e]/10 text-[#c9a96e] text-xs px-1.5 py-0.5 rounded">
                  {item.keycap.profile} {item.keycap.material}
                </span>
              )}
            </div>
            <audio controls className="w-full h-7 mt-2" src={item.audioUrl} />
            {item.sound.feelNote && (
              <p className="text-xs text-[#8a8a9a] italic mt-1 line-clamp-2">
                {item.sound.feelNote}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

export default function SoundLibrary() {
  const { keyboards, addSound, deleteSound } = useKeyboardStore()
  const [sounds, setSounds] = useState<SoundWithDetails[]>([])
  const [search, setSearch] = useState('')
  const [showUpload, setShowUpload] = useState(false)
  const [compareMode, setCompareMode] = useState(false)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const objectUrlsRef = useRef<string[]>([])

  const loadSounds = useCallback(async () => {
    for (const url of objectUrlsRef.current) {
      URL.revokeObjectURL(url)
    }
    objectUrlsRef.current = []

    const allSounds = await soundDb.getAll()
    const results: SoundWithDetails[] = []

    for (const sound of allSounds) {
      const [keyboard, switchInfo, keycap] = await Promise.all([
        keyboardDb.getById(sound.keyboardId),
        switchDb.getById(sound.switchId),
        keycapDb.getById(sound.keycapId),
      ])
      const audioUrl = URL.createObjectURL(
        new Blob([sound.audioData], { type: sound.audioMimeType })
      )
      objectUrlsRef.current.push(audioUrl)
      results.push({ sound, keyboard, switchInfo, keycap, audioUrl })
    }

    results.sort(
      (a, b) =>
        new Date(b.sound.recordedAt).getTime() -
        new Date(a.sound.recordedAt).getTime()
    )
    setSounds(results)
  }, [])

  useEffect(() => {
    loadSounds()
    return () => {
      for (const url of objectUrlsRef.current) {
        URL.revokeObjectURL(url)
      }
      objectUrlsRef.current = []
    }
  }, [loadSounds])

  const filteredSounds = sounds.filter((item) => {
    if (!search.trim()) return true
    const q = search.toLowerCase()
    const kb = item.keyboard
    return (
      (kb && `${kb.brand} ${kb.model}`.toLowerCase().includes(q))
    )
  })

  const handleDelete = async (soundId: string) => {
    await deleteSound(soundId)
    setSelectedIds((prev) => {
      const next = new Set(prev)
      next.delete(soundId)
      return next
    })
    await loadSounds()
  }

  const toggleSelect = (soundId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(soundId)) {
        next.delete(soundId)
      } else if (next.size < 3) {
        next.add(soundId)
      }
      return next
    })
  }

  const comparisonItems = filteredSounds.filter((item) =>
    selectedIds.has(item.sound.id)
  )

  return (
    <div className={cn('min-h-screen p-4', compareMode && selectedIds.size > 0 ? 'pb-64' : '')}>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-2xl font-bold text-[#f0e6d3]">打字音库</h1>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setCompareMode(!compareMode)}
            className={cn(
              'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm border',
              compareMode
                ? 'bg-[#c9a96e]/20 text-[#c9a96e] border-[#c9a96e]/30'
                : 'text-[#8a8a9a] border-[#8a8a9a]/30 hover:text-[#f0e6d3]'
            )}
          >
            <GitCompare className="w-4 h-4" />
            对比模式
          </button>
          <button
            onClick={() => setShowUpload(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm bg-[#c9a96e] text-[#16213e] font-medium hover:bg-[#c9a96e]/90"
          >
            <Upload className="w-4 h-4" />
            上传
          </button>
        </div>
      </div>

      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8a8a9a]" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="搜索键盘品牌或型号..."
          className="w-full bg-[#16213e] text-[#f0e6d3] rounded-lg pl-10 pr-4 py-2 border border-[#c9a96e]/10 placeholder:text-[#8a8a9a]/60"
        />
      </div>

      {filteredSounds.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20">
          <Music className="w-12 h-12 text-[#8a8a9a] mb-3" />
          <p className="text-[#8a8a9a] mb-4">还没有打字音记录</p>
          <button
            onClick={() => setShowUpload(true)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm bg-[#c9a96e] text-[#16213e] font-medium hover:bg-[#c9a96e]/90"
          >
            <Upload className="w-4 h-4" />
            上传打字音
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredSounds.map((item) => (
            <SoundCard
              key={item.sound.id}
              item={item}
              compareMode={compareMode}
              selected={selectedIds.has(item.sound.id)}
              onToggleSelect={() => toggleSelect(item.sound.id)}
              onDelete={() => handleDelete(item.sound.id)}
            />
          ))}
        </div>
      )}

      {compareMode && selectedIds.size > 0 && (
        <ComparisonPanel items={comparisonItems} onClear={() => setSelectedIds(new Set())} />
      )}

      {showUpload && (
        <UploadModal
          onClose={() => setShowUpload(false)}
          onUploaded={loadSounds}
        />
      )}
    </div>
  )
}
