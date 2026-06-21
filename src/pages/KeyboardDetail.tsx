import { useState, useEffect, useRef, useCallback } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { ArrowLeft, Pencil, Trash2, Cpu, Layers, Upload, X, Clock, Play, Volume2 } from 'lucide-react'
import { useKeyboardStore } from '@/hooks/useKeyboardStore'
import { photoDb, soundDb, switchDb, keycapDb } from '@/lib/db'
import { cn, formatDate, formatPrice, getStatusLabel, getLayoutLabel } from '@/lib/utils'
import type { KeyboardPhoto, TypingSound, ChangeRecord, SwitchInfo, KeycapInfo, KeyboardStatus } from '@/types'
import { StatusLabel } from '@/types'

const statusColors: Record<KeyboardStatus, string> = {
  in_use: 'bg-emerald-500/20 text-emerald-400',
  stored: 'bg-blue-500/20 text-blue-400',
  sold: 'bg-gray-500/20 text-gray-400',
  pending_repair: 'bg-amber-500/20 text-amber-400',
}

export default function KeyboardDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { keyboards, currentSwitches, currentKeycaps, deleteKeyboard, changeSwitch, changeKeycap, updateKeyboardStatus, addPhoto, deletePhoto, addSound, deleteSound, getChangeRecords } = useKeyboardStore()

  const [photos, setPhotos] = useState<KeyboardPhoto[]>([])
  const [sounds, setSounds] = useState<TypingSound[]>([])
  const [changeRecords, setChangeRecords] = useState<ChangeRecord[]>([])
  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>({})
  const [soundUrls, setSoundUrls] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [showSwitchModal, setShowSwitchModal] = useState(false)
  const [showKeycapModal, setShowKeycapModal] = useState(false)
  const [statusDropdown, setStatusDropdown] = useState(false)

  const [switchForm, setSwitchForm] = useState({ brand: '', type: '', stabilizerModel: '', changeDate: new Date().toISOString().slice(0, 10), feelNote: '' })
  const [keycapForm, setKeycapForm] = useState({ material: '', profile: '', colorway: '', changeDate: new Date().toISOString().slice(0, 10), feelNote: '' })
  const [soundForm, setSoundForm] = useState({ feelNote: '' })
  const soundFileRef = useRef<HTMLInputElement>(null)
  const photoFileRef = useRef<HTMLInputElement>(null)

  const keyboard = keyboards.find(kb => kb.id === id)
  const currentSwitch = id ? currentSwitches.get(id) : undefined
  const currentKeycap = id ? currentKeycaps.get(id) : undefined

  const loadPhotos = useCallback(async () => {
    if (!id) return
    const p = await photoDb.getByKeyboard(id)
    setPhotos(p)
    const urls: Record<string, string> = {}
    p.forEach(ph => { urls[ph.id] = URL.createObjectURL(new Blob([ph.data], { type: ph.mimeType })) })
    setPhotoUrls(urls)
  }, [id])

  const loadSounds = useCallback(async () => {
    if (!id) return
    const s = await soundDb.getByKeyboard(id)
    setSounds(s)
    const urls: Record<string, string> = {}
    s.forEach(sd => { urls[sd.id] = URL.createObjectURL(new Blob([sd.audioData], { type: sd.audioMimeType })) })
    setSoundUrls(urls)
  }, [id])

  useEffect(() => {
    if (!id) return
    (async () => {
      setLoading(true)
      await Promise.all([loadPhotos(), loadSounds(), getChangeRecords(id).then(setChangeRecords)])
      setLoading(false)
    })()
    return () => {
      Object.values(photoUrls).forEach(u => URL.revokeObjectURL(u))
      Object.values(soundUrls).forEach(u => URL.revokeObjectURL(u))
    }
  }, [id])

  if (loading) return <div className="flex justify-center items-center h-64"><div className="w-8 h-8 border-2 border-[#c9a96e] border-t-transparent rounded-full animate-spin" /></div>
  if (!keyboard) return <div className="text-center py-20"><p className="text-[#8a8a9a] text-lg mb-4">未找到该键盘</p><Link to="/keyboards" className="text-[#c9a96e] hover:underline">返回列表</Link></div>

  const handleDelete = async () => { await deleteKeyboard(keyboard.id); navigate('/keyboards') }
  const handleAddPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => { const f = e.target.files?.[0]; if (f) { await addPhoto(keyboard.id, f); await loadPhotos() } e.target.value = '' }
  const handleDeletePhoto = async (photoId: string) => { await deletePhoto(photoId); await loadPhotos() }
  const handleChangeSwitch = async () => { await changeSwitch(keyboard.id, { brand: switchForm.brand, type: switchForm.type, stabilizerModel: switchForm.stabilizerModel }, switchForm.feelNote, switchForm.changeDate); setShowSwitchModal(false); setSwitchForm({ brand: '', type: '', stabilizerModel: '', changeDate: new Date().toISOString().slice(0, 10), feelNote: '' }); await loadSounds(); setChangeRecords(await getChangeRecords(keyboard.id)) }
  const handleChangeKeycap = async () => { await changeKeycap(keyboard.id, { material: keycapForm.material, profile: keycapForm.profile, colorway: keycapForm.colorway }, keycapForm.feelNote, keycapForm.changeDate); setShowKeycapModal(false); setKeycapForm({ material: '', profile: '', colorway: '', changeDate: new Date().toISOString().slice(0, 10), feelNote: '' }); await loadSounds(); setChangeRecords(await getChangeRecords(keyboard.id)) }
  const handleAddSound = async (e: React.ChangeEvent<HTMLInputElement>) => { const f = e.target.files?.[0]; if (f && currentSwitch && currentKeycap) { await addSound(keyboard.id, currentSwitch.id, currentKeycap.id, f, soundForm.feelNote); await loadSounds(); setSoundForm({ feelNote: '' }) } e.target.value = '' }
  const handleDeleteSound = async (soundId: string) => { await deleteSound(soundId); await loadSounds() }
  const handleStatusChange = async (status: KeyboardStatus) => { await updateKeyboardStatus(keyboard.id, status); setStatusDropdown(false) }

  const parseDiff = (before: string, after: string) => {
    try {
      const b = JSON.parse(before), a = JSON.parse(after)
      const keys = new Set([...Object.keys(b), ...Object.keys(a)])
      const diffs: { key: string; from: string; to: string }[] = []
      keys.forEach(k => { if (b[k] !== a[k] && k !== 'id' && k !== 'keyboardId' && k !== 'isCurrent' && k !== 'installedDate') diffs.push({ key: k, from: String(b[k] ?? '-'), to: String(a[k] ?? '-') }) })
      return diffs
    } catch { return [] }
  }

  const fieldLabels: Record<string, string> = { brand: '品牌', type: '类型', stabilizerModel: '卫星轴', material: '材质', profile: '高度', colorway: '配色' }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/keyboards')} className="p-2 rounded-lg hover:bg-[#16213e] text-[#8a8a9a] hover:text-[#f0e6d3] transition-colors"><ArrowLeft className="w-5 h-5" /></button>
          <h1 className="font-display text-2xl font-bold text-[#f0e6d3]">{keyboard.brand} {keyboard.model}</h1>
          <span className={cn('px-2 py-0.5 rounded-full text-xs font-medium', statusColors[keyboard.status])}>{getStatusLabel(keyboard.status)}</span>
        </div>
        <div className="flex items-center gap-2">
          <Link to={`/keyboards/${keyboard.id}/edit`} className="p-2 rounded-lg hover:bg-[#16213e] text-[#8a8a9a] hover:text-[#f0e6d3] transition-colors"><Pencil className="w-5 h-5" /></Link>
          <button onClick={() => setShowDeleteDialog(true)} className="p-2 rounded-lg hover:bg-red-500/10 text-[#8a8a9a] hover:text-red-400 transition-colors"><Trash2 className="w-5 h-5" /></button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 bg-[#16213e] rounded-xl p-5 border border-[#c9a96e]/10">
        <div><span className="text-xs text-[#8a8a9a]">布局</span><p className="text-[#f0e6d3]">{getLayoutLabel(keyboard.layout)}</p></div>
        <div><span className="text-xs text-[#8a8a9a]">购买日期</span><p className="text-[#f0e6d3]">{formatDate(keyboard.purchaseDate)}</p></div>
        <div><span className="text-xs text-[#8a8a9a]">价格</span><p className="text-[#f0e6d3]">{formatPrice(keyboard.price)}</p></div>
        <div className="relative">
          <span className="text-xs text-[#8a8a9a]">状态</span>
          <button onClick={() => setStatusDropdown(!statusDropdown)} className="text-[#f0e6d3] hover:text-[#c9a96e] transition-colors">{getStatusLabel(keyboard.status)} ▾</button>
          {statusDropdown && <div className="absolute z-10 top-full mt-1 bg-[#0f0f1e] border border-[#c9a96e]/20 rounded-lg shadow-lg py-1 w-32">
            {(Object.keys(StatusLabel) as KeyboardStatus[]).map(s => <button key={s} onClick={() => handleStatusChange(s)} className="w-full text-left px-3 py-1.5 text-sm text-[#f0e6d3] hover:bg-[#c9a96e]/10">{StatusLabel[s]}</button>)}
          </div>}
        </div>
        {keyboard.notes && <div className="col-span-2"><span className="text-xs text-[#8a8a9a]">备注</span><p className="text-[#f0e6d3]">{keyboard.notes}</p></div>}
      </div>

      <section>
        <h2 className="font-display text-lg font-bold text-[#f0e6d3] mb-3">照片</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {photos.map(ph => <div key={ph.id} className="relative group"><img src={photoUrls[ph.id]} className="w-full aspect-square rounded-lg object-cover cursor-pointer" onClick={() => setLightboxUrl(photoUrls[ph.id])} /><button onClick={() => handleDeletePhoto(ph.id)} className="absolute top-1 right-1 p-1 rounded-full bg-black/60 text-white opacity-0 group-hover:opacity-100 transition-opacity"><X className="w-3 h-3" /></button></div>)}
          <button onClick={() => photoFileRef.current?.click()} className="flex flex-col items-center justify-center aspect-square rounded-lg border-2 border-dashed border-[#c9a96e]/30 text-[#8a8a9a] hover:border-[#c9a96e] hover:text-[#c9a96e] transition-colors"><Upload className="w-6 h-6 mb-1" /><span className="text-xs">添加照片</span></button>
          <input ref={photoFileRef} type="file" accept="image/*" className="hidden" onChange={handleAddPhoto} />
        </div>
      </section>

      {lightboxUrl && <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center" onClick={() => setLightboxUrl(null)}><img src={lightboxUrl} className="max-w-[90vw] max-h-[90vh] object-contain rounded-lg" /></div>}

      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-[#16213e] rounded-xl p-5 border border-[#c9a96e]/10">
          <div className="flex items-center gap-2 mb-3"><Cpu className="w-5 h-5 text-[#c9a96e]" /><h3 className="font-display text-base font-bold text-[#f0e6d3]">当前轴体</h3></div>
          {currentSwitch ? <div className="space-y-1 text-sm"><p className="text-[#8a8a9a]">品牌: <span className="text-[#f0e6d3]">{currentSwitch.brand}</span></p><p className="text-[#8a8a9a]">类型: <span className="text-[#f0e6d3]">{currentSwitch.type}</span></p><p className="text-[#8a8a9a]">卫星轴: <span className="text-[#f0e6d3]">{currentSwitch.stabilizerModel}</span></p></div> : <p className="text-[#8a8a9a] text-sm">未设置</p>}
          <button onClick={() => setShowSwitchModal(true)} className="mt-3 w-full py-2 rounded-lg bg-[#c9a96e]/10 text-[#c9a96e] text-sm hover:bg-[#c9a96e]/20 transition-colors">更换轴体</button>
        </div>
        <div className="bg-[#16213e] rounded-xl p-5 border border-[#c9a96e]/10">
          <div className="flex items-center gap-2 mb-3"><Layers className="w-5 h-5 text-[#c9a96e]" /><h3 className="font-display text-base font-bold text-[#f0e6d3]">当前键帽</h3></div>
          {currentKeycap ? <div className="space-y-1 text-sm"><p className="text-[#8a8a9a]">材质: <span className="text-[#f0e6d3]">{currentKeycap.material}</span></p><p className="text-[#8a8a9a]">高度: <span className="text-[#f0e6d3]">{currentKeycap.profile}</span></p><p className="text-[#8a8a9a]">配色: <span className="text-[#f0e6d3]">{currentKeycap.colorway}</span></p></div> : <p className="text-[#8a8a9a] text-sm">未设置</p>}
          <button onClick={() => setShowKeycapModal(true)} className="mt-3 w-full py-2 rounded-lg bg-[#c9a96e]/10 text-[#c9a96e] text-sm hover:bg-[#c9a96e]/20 transition-colors">更换键帽</button>
        </div>
      </section>

      {changeRecords.length > 0 && <section>
        <h2 className="font-display text-lg font-bold text-[#f0e6d3] mb-3 flex items-center gap-2"><Clock className="w-5 h-5 text-[#c9a96e]" />更换历史</h2>
        <div className="space-y-0">
          {[...changeRecords].sort((a, b) => b.changeDate.localeCompare(a.changeDate)).map(rec => {
            const diffs = parseDiff(rec.beforeSnapshot, rec.afterSnapshot)
            return <div key={rec.id} className="flex gap-4 items-start"><div className="w-20 shrink-0 text-right text-xs text-[#8a8a9a] pt-1">{formatDate(rec.changeDate)}</div><div className="flex flex-col items-center"><div className="w-3 h-3 rounded-full bg-[#c9a96e] shrink-0" /><div className="w-px flex-1 bg-[#c9a96e]/20 min-h-[24px]" /></div><div className="flex-1 bg-[#16213e] rounded-lg p-3 border border-[#c9a96e]/10 mb-2"><span className={cn('text-xs font-medium px-2 py-0.5 rounded-full', rec.changeType === 'switch' ? 'bg-purple-500/20 text-purple-400' : 'bg-cyan-500/20 text-cyan-400')}>{rec.changeType === 'switch' ? '轴体' : '键帽'}</span><div className="mt-2 space-y-1">{diffs.map((d, i) => <p key={i} className="text-xs"><span className="text-[#8a8a9a]">{fieldLabels[d.key] ?? d.key}: </span><span className="text-red-400">{d.from}</span><span className="text-[#8a8a9a]"> → </span><span className="text-emerald-400">{d.to}</span></p>)}</div>{rec.feelNote && <p className="mt-1 text-xs text-[#8a8a9a] italic">"{rec.feelNote}"</p>}</div></div>
          })}
        </div>
      </section>}

      <section>
        <h2 className="font-display text-lg font-bold text-[#f0e6d3] mb-3 flex items-center gap-2"><Volume2 className="w-5 h-5 text-[#c9a96e]" />打字音</h2>
        <div className="space-y-3">
          {sounds.map(sd => <div key={sd.id} className="bg-[#16213e] rounded-xl p-4 border border-[#c9a96e]/10 flex items-center gap-4">
            <Play className="w-4 h-4 text-[#c9a96e] shrink-0" />
            <audio controls src={soundUrls[sd.id]} className="flex-1 h-8" />
            <span className="text-xs text-[#8a8a9a] shrink-0 max-w-[120px] truncate">{sd.feelNote || '无备注'}</span>
            <button onClick={() => handleDeleteSound(sd.id)} className="p-1.5 rounded-lg hover:bg-red-500/10 text-[#8a8a9a] hover:text-red-400 transition-colors shrink-0"><Trash2 className="w-4 h-4" /></button>
          </div>)}
          <div className="flex items-center gap-3">
            <input value={soundForm.feelNote} onChange={e => setSoundForm({ feelNote: e.target.value })} placeholder="手感备注" className="flex-1 bg-[#0f0f1e] border border-[#c9a96e]/20 rounded-lg px-3 py-2 text-sm text-[#f0e6d3] placeholder-[#8a8a9a]" />
            <button onClick={() => soundFileRef.current?.click()} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#c9a96e]/10 text-[#c9a96e] text-sm hover:bg-[#c9a96e]/20 transition-colors"><Upload className="w-4 h-4" />上传音频</button>
            <input ref={soundFileRef} type="file" accept="audio/*" className="hidden" onChange={handleAddSound} />
          </div>
        </div>
      </section>

      {showDeleteDialog && <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center" onClick={() => setShowDeleteDialog(false)}><div className="bg-[#16213e] rounded-xl p-6 max-w-sm w-full border border-[#c9a96e]/10" onClick={e => e.stopPropagation()}><p className="text-[#f0e6d3] mb-4">确定要删除这把键盘吗？所有相关数据将一并删除。</p><div className="flex gap-3 justify-end"><button onClick={() => setShowDeleteDialog(false)} className="px-4 py-2 rounded-lg text-[#8a8a9a] hover:text-[#f0e6d3] transition-colors">取消</button><button onClick={handleDelete} className="px-4 py-2 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors">确认删除</button></div></div></div>}

      {showSwitchModal && <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center" onClick={() => setShowSwitchModal(false)}><div className="bg-[#16213e] rounded-xl p-6 max-w-md w-full border border-[#c9a96e]/10" onClick={e => e.stopPropagation()}>
        <h3 className="font-display text-lg font-bold text-[#f0e6d3] mb-4">更换轴体</h3>
        <div className="space-y-3">
          <input value={switchForm.brand} onChange={e => setSwitchForm(f => ({ ...f, brand: e.target.value }))} placeholder="轴体品牌" className="w-full bg-[#0f0f1e] border border-[#c9a96e]/20 rounded-lg px-3 py-2 text-sm text-[#f0e6d3] placeholder-[#8a8a9a]" />
          <input value={switchForm.type} onChange={e => setSwitchForm(f => ({ ...f, type: e.target.value }))} placeholder="轴体类型" className="w-full bg-[#0f0f1e] border border-[#c9a96e]/20 rounded-lg px-3 py-2 text-sm text-[#f0e6d3] placeholder-[#8a8a9a]" />
          <input value={switchForm.stabilizerModel} onChange={e => setSwitchForm(f => ({ ...f, stabilizerModel: e.target.value }))} placeholder="卫星轴型号" className="w-full bg-[#0f0f1e] border border-[#c9a96e]/20 rounded-lg px-3 py-2 text-sm text-[#f0e6d3] placeholder-[#8a8a9a]" />
          <input type="date" value={switchForm.changeDate} onChange={e => setSwitchForm(f => ({ ...f, changeDate: e.target.value }))} className="w-full bg-[#0f0f1e] border border-[#c9a96e]/20 rounded-lg px-3 py-2 text-sm text-[#f0e6d3]" />
          <textarea value={switchForm.feelNote} onChange={e => setSwitchForm(f => ({ ...f, feelNote: e.target.value }))} placeholder="手感备注" rows={2} className="w-full bg-[#0f0f1e] border border-[#c9a96e]/20 rounded-lg px-3 py-2 text-sm text-[#f0e6d3] placeholder-[#8a8a9a] resize-none" />
        </div>
        <div className="flex gap-3 justify-end mt-4"><button onClick={() => setShowSwitchModal(false)} className="px-4 py-2 rounded-lg text-[#8a8a9a] hover:text-[#f0e6d3] transition-colors">取消</button><button onClick={handleChangeSwitch} className="px-4 py-2 rounded-lg bg-[#c9a96e]/20 text-[#c9a96e] hover:bg-[#c9a96e]/30 transition-colors">确认更换</button></div>
      </div></div>}

      {showKeycapModal && <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center" onClick={() => setShowKeycapModal(false)}><div className="bg-[#16213e] rounded-xl p-6 max-w-md w-full border border-[#c9a96e]/10" onClick={e => e.stopPropagation()}>
        <h3 className="font-display text-lg font-bold text-[#f0e6d3] mb-4">更换键帽</h3>
        <div className="space-y-3">
          <input value={keycapForm.material} onChange={e => setKeycapForm(f => ({ ...f, material: e.target.value }))} placeholder="键帽材质" className="w-full bg-[#0f0f1e] border border-[#c9a96e]/20 rounded-lg px-3 py-2 text-sm text-[#f0e6d3] placeholder-[#8a8a9a]" />
          <input value={keycapForm.profile} onChange={e => setKeycapForm(f => ({ ...f, profile: e.target.value }))} placeholder="键帽高度" className="w-full bg-[#0f0f1e] border border-[#c9a96e]/20 rounded-lg px-3 py-2 text-sm text-[#f0e6d3] placeholder-[#8a8a9a]" />
          <input value={keycapForm.colorway} onChange={e => setKeycapForm(f => ({ ...f, colorway: e.target.value }))} placeholder="键帽配色" className="w-full bg-[#0f0f1e] border border-[#c9a96e]/20 rounded-lg px-3 py-2 text-sm text-[#f0e6d3] placeholder-[#8a8a9a]" />
          <input type="date" value={keycapForm.changeDate} onChange={e => setKeycapForm(f => ({ ...f, changeDate: e.target.value }))} className="w-full bg-[#0f0f1e] border border-[#c9a96e]/20 rounded-lg px-3 py-2 text-sm text-[#f0e6d3]" />
          <textarea value={keycapForm.feelNote} onChange={e => setKeycapForm(f => ({ ...f, feelNote: e.target.value }))} placeholder="手感备注" rows={2} className="w-full bg-[#0f0f1e] border border-[#c9a96e]/20 rounded-lg px-3 py-2 text-sm text-[#f0e6d3] placeholder-[#8a8a9a] resize-none" />
        </div>
        <div className="flex gap-3 justify-end mt-4"><button onClick={() => setShowKeycapModal(false)} className="px-4 py-2 rounded-lg text-[#8a8a9a] hover:text-[#f0e6d3] transition-colors">取消</button><button onClick={handleChangeKeycap} className="px-4 py-2 rounded-lg bg-[#c9a96e]/20 text-[#c9a96e] hover:bg-[#c9a96e]/30 transition-colors">确认更换</button></div>
      </div></div>}
    </div>
  )
}
