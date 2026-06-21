import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Save, X, Upload, Image } from 'lucide-react'
import { useKeyboardStore } from '@/hooks/useKeyboardStore'
import { keyboardDb, switchDb, keycapDb, photoDb } from '@/lib/db'
import { formatDate } from '@/lib/utils'
import type { LayoutOption, KeyboardStatus, KeyboardPhoto } from '@/types'
import { LayoutLabel, StatusLabel } from '@/types'

const layoutOptions: LayoutOption[] = ['Full', 'TKL', '75%', '65%', '60%', '40%', 'Numpad', 'Other']
const statusOptions: KeyboardStatus[] = ['in_use', 'stored', 'sold', 'pending_repair']

const inputClass =
  'w-full bg-[#0f0f1e] border border-[#c9a96e]/20 rounded-lg px-3 py-2 text-[#f0e6d3] placeholder-[#8a8a9a] focus:border-[#c9a96e] focus:outline-none transition'
const sectionClass = 'bg-[#16213e] rounded-xl p-5 mb-5 border border-[#c9a96e]/10'

export default function KeyboardForm() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const isEdit = Boolean(id)

  const addKeyboard = useKeyboardStore((s) => s.addKeyboard)
  const updateKeyboard = useKeyboardStore((s) => s.updateKeyboard)
  const changeSwitch = useKeyboardStore((s) => s.changeSwitch)
  const changeKeycap = useKeyboardStore((s) => s.changeKeycap)
  const addPhoto = useKeyboardStore((s) => s.addPhoto)
  const deletePhotoAction = useKeyboardStore((s) => s.deletePhoto)

  const [loading, setLoading] = useState(isEdit)
  const [submitting, setSubmitting] = useState(false)

  const [brand, setBrand] = useState('')
  const [model, setModel] = useState('')
  const [layout, setLayout] = useState<LayoutOption>('60%')
  const [status, setStatus] = useState<KeyboardStatus>('in_use')
  const [purchaseDate, setPurchaseDate] = useState('')
  const [price, setPrice] = useState(0)
  const [notes, setNotes] = useState('')

  const [switchBrand, setSwitchBrand] = useState('')
  const [switchType, setSwitchType] = useState('')
  const [stabilizerModel, setStabilizerModel] = useState('')

  const [keycapMaterial, setKeycapMaterial] = useState('')
  const [keycapProfile, setKeycapProfile] = useState('')
  const [keycapColorway, setKeycapColorway] = useState('')

  const [selectedFiles, setSelectedFiles] = useState<File[]>([])
  const [previewUrls, setPreviewUrls] = useState<string[]>([])
  const [existingPhotos, setExistingPhotos] = useState<KeyboardPhoto[]>([])
  const [existingPhotoUrls, setExistingPhotoUrls] = useState<Map<string, string>>(new Map())

  const [originalSwitch, setOriginalSwitch] = useState({ brand: '', type: '', stabilizerModel: '' })
  const [originalKeycap, setOriginalKeycap] = useState({ material: '', profile: '', colorway: '' })

  const fileInputRef = useRef<HTMLInputElement>(null)
  const objectUrlsRef = useRef<string[]>([])

  useEffect(() => {
    return () => {
      objectUrlsRef.current.forEach((u) => URL.revokeObjectURL(u))
    }
  }, [])

  useEffect(() => {
    const urls = selectedFiles.map((f) => {
      const url = URL.createObjectURL(f)
      objectUrlsRef.current.push(url)
      return url
    })
    setPreviewUrls(urls)
  }, [selectedFiles])

  useEffect(() => {
    if (!isEdit || !id) return

    async function loadData() {
      try {
        const kb = await keyboardDb.getById(id)
        if (kb) {
          setBrand(kb.brand)
          setModel(kb.model)
          setLayout(kb.layout)
          setStatus(kb.status)
          setPurchaseDate(formatDate(kb.purchaseDate))
          setPrice(kb.price)
          setNotes(kb.notes)
        }

        const sw = await switchDb.getCurrent(id)
        if (sw) {
          setSwitchBrand(sw.brand)
          setSwitchType(sw.type)
          setStabilizerModel(sw.stabilizerModel)
          setOriginalSwitch({ brand: sw.brand, type: sw.type, stabilizerModel: sw.stabilizerModel })
        }

        const kc = await keycapDb.getCurrent(id)
        if (kc) {
          setKeycapMaterial(kc.material)
          setKeycapProfile(kc.profile)
          setKeycapColorway(kc.colorway)
          setOriginalKeycap({ material: kc.material, profile: kc.profile, colorway: kc.colorway })
        }

        const photos = await photoDb.getByKeyboard(id)
        setExistingPhotos(photos)
        const urlMap = new Map<string, string>()
        for (const p of photos) {
          const blob = new Blob([p.data], { type: p.mimeType })
          const url = URL.createObjectURL(blob)
          objectUrlsRef.current.push(url)
          urlMap.set(p.id, url)
        }
        setExistingPhotoUrls(urlMap)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [id, isEdit])

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files
    if (!files) return
    setSelectedFiles((prev) => [...prev, ...Array.from(files)])
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  function removeFile(index: number) {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index))
  }

  async function handleDeleteExistingPhoto(photoId: string) {
    await deletePhotoAction(photoId)
    setExistingPhotos((prev) => prev.filter((p) => p.id !== photoId))
    setExistingPhotoUrls((prev) => {
      const newMap = new Map(prev)
      newMap.delete(photoId)
      return newMap
    })
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!brand.trim() || !model.trim()) return

    setSubmitting(true)
    try {
      if (isEdit && id) {
        await updateKeyboard(id, { brand, model, layout, status, purchaseDate, price, notes })

        const switchChanged =
          switchBrand !== originalSwitch.brand ||
          switchType !== originalSwitch.type ||
          stabilizerModel !== originalSwitch.stabilizerModel
        if (switchChanged) {
          await changeSwitch(id, { brand: switchBrand, type: switchType, stabilizerModel }, '', new Date().toISOString())
        }

        const keycapChanged =
          keycapMaterial !== originalKeycap.material ||
          keycapProfile !== originalKeycap.profile ||
          keycapColorway !== originalKeycap.colorway
        if (keycapChanged) {
          await changeKeycap(id, { material: keycapMaterial, profile: keycapProfile, colorway: keycapColorway }, '', new Date().toISOString())
        }

        for (const file of selectedFiles) {
          await addPhoto(id, file)
        }
      } else {
        await addKeyboard(
          { brand, model, layout, status, purchaseDate, price, notes },
          { brand: switchBrand, type: switchType, stabilizerModel },
          { material: keycapMaterial, profile: keycapProfile, colorway: keycapColorway },
          selectedFiles
        )
      }
      navigate('/keyboards')
    } catch (err) {
      console.error(err)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-2 border-[#c9a96e] border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="font-display text-2xl font-bold text-[#c9a96e] mb-6">
        {isEdit ? '编辑键盘' : '添加键盘'}
      </h1>

      <form onSubmit={handleSubmit}>
        <div className={sectionClass}>
          <h2 className="font-display text-lg font-bold text-[#c9a96e] mb-4">基本信息</h2>
          <div className="space-y-4">
            <div>
              <label className="text-sm text-[#8a8a9a] mb-1 block">品牌 *</label>
              <input className={inputClass} value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="输入品牌" required />
            </div>
            <div>
              <label className="text-sm text-[#8a8a9a] mb-1 block">型号 *</label>
              <input className={inputClass} value={model} onChange={(e) => setModel(e.target.value)} placeholder="输入型号" required />
            </div>
            <div>
              <label className="text-sm text-[#8a8a9a] mb-1 block">配列</label>
              <select className={inputClass} value={layout} onChange={(e) => setLayout(e.target.value as LayoutOption)}>
                {layoutOptions.map((opt) => (
                  <option key={opt} value={opt} className="bg-[#0f0f1e] text-[#f0e6d3]">
                    {LayoutLabel[opt]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-sm text-[#8a8a9a] mb-1 block">状态</label>
              <select className={inputClass} value={status} onChange={(e) => setStatus(e.target.value as KeyboardStatus)}>
                {statusOptions.map((opt) => (
                  <option key={opt} value={opt} className="bg-[#0f0f1e] text-[#f0e6d3]">
                    {StatusLabel[opt]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-sm text-[#8a8a9a] mb-1 block">购买日期</label>
              <input type="date" className={inputClass} value={purchaseDate} onChange={(e) => setPurchaseDate(e.target.value)} />
            </div>
            <div>
              <label className="text-sm text-[#8a8a9a] mb-1 block">价格</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8a8a9a]">¥</span>
                <input
                  type="number"
                  className={inputClass + ' pl-7'}
                  value={price}
                  onChange={(e) => setPrice(Number(e.target.value) || 0)}
                  placeholder="0"
                />
              </div>
            </div>
            <div>
              <label className="text-sm text-[#8a8a9a] mb-1 block">备注</label>
              <textarea
                className={inputClass + ' resize-none h-24'}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="添加备注..."
              />
            </div>
          </div>
        </div>

        <div className={sectionClass}>
          <h2 className="font-display text-lg font-bold text-[#c9a96e] mb-4">轴体信息</h2>
          <div className="space-y-4">
            <div>
              <label className="text-sm text-[#8a8a9a] mb-1 block">品牌</label>
              <input className={inputClass} value={switchBrand} onChange={(e) => setSwitchBrand(e.target.value)} placeholder="输入轴体品牌" />
            </div>
            <div>
              <label className="text-sm text-[#8a8a9a] mb-1 block">类型</label>
              <input className={inputClass} value={switchType} onChange={(e) => setSwitchType(e.target.value)} placeholder="如 线性轴/段落轴/提前段落轴" />
            </div>
            <div>
              <label className="text-sm text-[#8a8a9a] mb-1 block">卫星轴型号</label>
              <input className={inputClass} value={stabilizerModel} onChange={(e) => setStabilizerModel(e.target.value)} placeholder="输入卫星轴型号" />
            </div>
          </div>
        </div>

        <div className={sectionClass}>
          <h2 className="font-display text-lg font-bold text-[#c9a96e] mb-4">键帽信息</h2>
          <div className="space-y-4">
            <div>
              <label className="text-sm text-[#8a8a9a] mb-1 block">材质</label>
              <input className={inputClass} value={keycapMaterial} onChange={(e) => setKeycapMaterial(e.target.value)} placeholder="如 PBT/ABS" />
            </div>
            <div>
              <label className="text-sm text-[#8a8a9a] mb-1 block">高度</label>
              <input className={inputClass} value={keycapProfile} onChange={(e) => setKeycapProfile(e.target.value)} placeholder="如 Cherry/SA/OEM/DSA" />
            </div>
            <div>
              <label className="text-sm text-[#8a8a9a] mb-1 block">配色</label>
              <input className={inputClass} value={keycapColorway} onChange={(e) => setKeycapColorway(e.target.value)} placeholder="输入配色名称" />
            </div>
          </div>
        </div>

        <div className={sectionClass}>
          <h2 className="font-display text-lg font-bold text-[#c9a96e] mb-4">照片上传</h2>
          <div className="space-y-4">
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={handleFileChange}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-2 bg-[#0f0f1e] border border-dashed border-[#c9a96e]/30 rounded-lg px-4 py-3 text-[#8a8a9a] hover:border-[#c9a96e] hover:text-[#c9a96e] transition"
              >
                <Upload size={18} />
                选择照片
              </button>
            </div>

            {previewUrls.length === 0 && (!isEdit || existingPhotos.length === 0) && (
              <div className="flex items-center justify-center py-6 text-[#8a8a9a]">
                <Image size={24} className="mr-2" />
                <span>暂无照片</span>
              </div>
            )}

            {previewUrls.length > 0 && (
              <div className="flex flex-wrap gap-3">
                {previewUrls.map((url, i) => (
                  <div key={i} className="relative group">
                    <img src={url} alt="" className="w-20 h-20 object-cover rounded-lg border border-[#c9a96e]/20" />
                    <button
                      type="button"
                      onClick={() => removeFile(i)}
                      className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {isEdit && existingPhotos.length > 0 && (
              <div>
                <p className="text-sm text-[#8a8a9a] mb-2">已有照片</p>
                <div className="flex flex-wrap gap-3">
                  {existingPhotos.map((p) => (
                    <div key={p.id} className="relative group">
                      <img
                        src={existingPhotoUrls.get(p.id)}
                        alt=""
                        className="w-20 h-20 object-cover rounded-lg border border-[#c9a96e]/20"
                      />
                      <button
                        type="button"
                        onClick={() => handleDeleteExistingPhoto(p.id)}
                        className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex gap-4 mb-8">
          <button
            type="submit"
            disabled={submitting}
            className="bg-[#c9a96e] text-[#1a1a2e] font-display font-bold px-6 py-2.5 rounded-lg hover:bg-[#d4b87e] transition disabled:opacity-50 flex items-center gap-2"
          >
            <Save size={18} />
            {submitting ? '保存中...' : '保存'}
          </button>
          <button
            type="button"
            onClick={() => navigate('/keyboards')}
            className="border border-[#c9a96e]/30 text-[#c9a96e] px-6 py-2.5 rounded-lg hover:bg-[#c9a96e]/10 transition"
          >
            取消
          </button>
        </div>
      </form>
    </div>
  )
}
