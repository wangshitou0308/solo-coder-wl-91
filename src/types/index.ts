export type LayoutOption = 'Full' | 'TKL' | '75%' | '65%' | '60%' | '40%' | 'Numpad' | 'Other'

export type KeyboardStatus = 'in_use' | 'stored' | 'sold' | 'pending_repair'

export interface Keyboard {
  id: string
  brand: string
  model: string
  layout: LayoutOption
  status: KeyboardStatus
  purchaseDate: string
  price: number
  notes: string
  createdAt: string
  updatedAt: string
}

export interface SwitchInfo {
  id: string
  keyboardId: string
  brand: string
  type: string
  stabilizerModel: string
  isCurrent: boolean
  installedDate: string
}

export interface KeycapInfo {
  id: string
  keyboardId: string
  material: string
  profile: string
  colorway: string
  isCurrent: boolean
  installedDate: string
}

export interface KeyboardPhoto {
  id: string
  keyboardId: string
  data: ArrayBuffer
  mimeType: string
  uploadedAt: string
}

export interface TypingSound {
  id: string
  keyboardId: string
  switchId: string
  keycapId: string
  audioData: ArrayBuffer
  audioMimeType: string
  feelNote: string
  duration: number
  recordedAt: string
}

export interface ChangeRecord {
  id: string
  keyboardId: string
  changeType: 'switch' | 'keycap'
  beforeSnapshot: string
  afterSnapshot: string
  feelNote: string
  changeDate: string
  createdAt: string
}

export interface KeyboardFormData {
  brand: string
  model: string
  layout: LayoutOption
  status: KeyboardStatus
  purchaseDate: string
  price: number
  notes: string
}

export interface ChangeRecordFormData {
  keyboardId: string
  changeType: 'switch' | 'keycap'
  beforeSnapshot: string
  afterSnapshot: string
  feelNote: string
  changeDate: string
}

export const StatusLabel: Record<KeyboardStatus, string> = {
  in_use: '使用中',
  stored: '收藏中',
  sold: '已出售',
  pending_repair: '待维修',
}

export const LayoutLabel: Record<LayoutOption, string> = {
  Full: '全尺寸',
  TKL: 'TKL',
  '75%': '75%',
  '65%': '65%',
  '60%': '60%',
  '40%': '40%',
  Numpad: '数字键盘',
  Other: '其他',
}
