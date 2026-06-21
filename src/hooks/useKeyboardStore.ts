import { create } from 'zustand'
import type {
  Keyboard,
  SwitchInfo,
  KeycapInfo,
  KeyboardPhoto,
  TypingSound,
  ChangeRecord,
  KeyboardFormData,
  KeyboardStatus,
} from '../types'
import { keyboardDb, switchDb, keycapDb, photoDb, soundDb, changeRecordDb } from '../lib/db'
import { generateId } from '../lib/utils'

interface KeyboardStoreState {
  keyboards: Keyboard[]
  currentSwitches: Map<string, SwitchInfo>
  currentKeycaps: Map<string, KeycapInfo>
  loading: boolean
  error: string | null
}

interface KeyboardStoreActions {
  loadKeyboards: () => Promise<void>
  addKeyboard: (
    data: KeyboardFormData,
    switchData: { brand: string; type: string; stabilizerModel: string },
    keycapData: { material: string; profile: string; colorway: string },
    photos: File[]
  ) => Promise<Keyboard>
  updateKeyboard: (id: string, data: Partial<Keyboard>) => Promise<void>
  deleteKeyboard: (id: string) => Promise<void>
  changeSwitch: (
    keyboardId: string,
    newSwitch: { brand: string; type: string; stabilizerModel: string },
    feelNote: string,
    changeDate: string
  ) => Promise<void>
  changeKeycap: (
    keyboardId: string,
    newKeycap: { material: string; profile: string; colorway: string },
    feelNote: string,
    changeDate: string
  ) => Promise<void>
  updateKeyboardStatus: (id: string, status: KeyboardStatus) => Promise<void>
  addPhoto: (keyboardId: string, file: File) => Promise<void>
  deletePhoto: (photoId: string) => Promise<void>
  addSound: (
    keyboardId: string,
    switchId: string,
    keycapId: string,
    file: File,
    feelNote: string
  ) => Promise<TypingSound>
  deleteSound: (soundId: string) => Promise<void>
  getChangeRecords: (keyboardId: string) => Promise<ChangeRecord[]>
}

export const useKeyboardStore = create<KeyboardStoreState & KeyboardStoreActions>((set, get) => ({
  keyboards: [],
  currentSwitches: new Map<string, SwitchInfo>(),
  currentKeycaps: new Map<string, KeycapInfo>(),
  loading: false,
  error: null,

  loadKeyboards: async () => {
    set({ loading: true, error: null })
    try {
      const keyboards = await keyboardDb.getAll()
      const currentSwitches = new Map<string, SwitchInfo>()
      const currentKeycaps = new Map<string, KeycapInfo>()
      for (const kb of keyboards) {
        const sw = await switchDb.getCurrent(kb.id)
        if (sw) currentSwitches.set(kb.id, sw)
        const kc = await keycapDb.getCurrent(kb.id)
        if (kc) currentKeycaps.set(kb.id, kc)
      }
      set({ keyboards, currentSwitches, currentKeycaps, loading: false })
    } catch (e) {
      set({ error: (e as Error).message, loading: false })
    }
  },

  addKeyboard: async (data, switchData, keycapData, photos) => {
    set({ loading: true, error: null })
    try {
      const now = new Date().toISOString()
      const keyboardId = generateId()
      const keyboard: Keyboard = {
        id: keyboardId,
        ...data,
        createdAt: now,
        updatedAt: now,
      }
      await keyboardDb.add(keyboard)

      const switchId = generateId()
      const switchInfo: SwitchInfo = {
        id: switchId,
        keyboardId,
        brand: switchData.brand,
        type: switchData.type,
        stabilizerModel: switchData.stabilizerModel,
        isCurrent: true,
        installedDate: now,
      }
      await switchDb.add(switchInfo)

      const keycapId = generateId()
      const keycapInfo: KeycapInfo = {
        id: keycapId,
        keyboardId,
        material: keycapData.material,
        profile: keycapData.profile,
        colorway: keycapData.colorway,
        isCurrent: true,
        installedDate: now,
      }
      await keycapDb.add(keycapInfo)

      for (const file of photos) {
        const arrayBuffer = await file.arrayBuffer()
        const photo: KeyboardPhoto = {
          id: generateId(),
          keyboardId,
          data: arrayBuffer,
          mimeType: file.type,
          uploadedAt: now,
        }
        await photoDb.add(photo)
      }

      const { keyboards, currentSwitches, currentKeycaps } = get()
      set({
        keyboards: [...keyboards, keyboard],
        currentSwitches: new Map(currentSwitches).set(keyboardId, switchInfo),
        currentKeycaps: new Map(currentKeycaps).set(keyboardId, keycapInfo),
        loading: false,
      })
      return keyboard
    } catch (e) {
      set({ error: (e as Error).message, loading: false })
      throw e
    }
  },

  updateKeyboard: async (id, data) => {
    set({ error: null })
    try {
      const existing = await keyboardDb.getById(id)
      if (!existing) throw new Error('Keyboard not found')
      const updated: Keyboard = {
        ...existing,
        ...data,
        updatedAt: new Date().toISOString(),
      }
      await keyboardDb.update(updated)
      const { keyboards } = get()
      set({
        keyboards: keyboards.map((kb) => (kb.id === id ? updated : kb)),
      })
    } catch (e) {
      set({ error: (e as Error).message })
      throw e
    }
  },

  deleteKeyboard: async (id) => {
    set({ error: null })
    try {
      const switches = await switchDb.getByKeyboard(id)
      for (const sw of switches) await switchDb.remove(sw.id)
      const keycaps = await keycapDb.getByKeyboard(id)
      for (const kc of keycaps) await keycapDb.remove(kc.id)
      const photos = await photoDb.getByKeyboard(id)
      for (const ph of photos) await photoDb.remove(ph.id)
      const sounds = await soundDb.getByKeyboard(id)
      for (const sd of sounds) await soundDb.remove(sd.id)
      const records = await changeRecordDb.getByKeyboard(id)
      for (const rec of records) await changeRecordDb.remove(rec.id)
      await keyboardDb.remove(id)

      const { keyboards, currentSwitches, currentKeycaps } = get()
      const newSwitches = new Map(currentSwitches)
      newSwitches.delete(id)
      const newKeycaps = new Map(currentKeycaps)
      newKeycaps.delete(id)
      set({
        keyboards: keyboards.filter((kb) => kb.id !== id),
        currentSwitches: newSwitches,
        currentKeycaps: newKeycaps,
      })
    } catch (e) {
      set({ error: (e as Error).message })
      throw e
    }
  },

  changeSwitch: async (keyboardId, newSwitch, feelNote, changeDate) => {
    set({ error: null })
    try {
      const oldSwitch = await switchDb.getCurrent(keyboardId)
      if (oldSwitch) {
        oldSwitch.isCurrent = false
        await switchDb.update(oldSwitch)
      }

      const now = new Date().toISOString()
      const switchId = generateId()
      const switchInfo: SwitchInfo = {
        id: switchId,
        keyboardId,
        brand: newSwitch.brand,
        type: newSwitch.type,
        stabilizerModel: newSwitch.stabilizerModel,
        isCurrent: true,
        installedDate: changeDate,
      }
      await switchDb.add(switchInfo)

      const record: ChangeRecord = {
        id: generateId(),
        keyboardId,
        changeType: 'switch',
        beforeSnapshot: oldSwitch ? JSON.stringify(oldSwitch) : '',
        afterSnapshot: JSON.stringify(newSwitch),
        feelNote,
        changeDate,
        createdAt: now,
      }
      await changeRecordDb.add(record)

      const { currentSwitches } = get()
      const newMap = new Map(currentSwitches)
      newMap.set(keyboardId, switchInfo)
      set({ currentSwitches: newMap })
    } catch (e) {
      set({ error: (e as Error).message })
      throw e
    }
  },

  changeKeycap: async (keyboardId, newKeycap, feelNote, changeDate) => {
    set({ error: null })
    try {
      const oldKeycap = await keycapDb.getCurrent(keyboardId)
      if (oldKeycap) {
        oldKeycap.isCurrent = false
        await keycapDb.update(oldKeycap)
      }

      const now = new Date().toISOString()
      const keycapId = generateId()
      const keycapInfo: KeycapInfo = {
        id: keycapId,
        keyboardId,
        material: newKeycap.material,
        profile: newKeycap.profile,
        colorway: newKeycap.colorway,
        isCurrent: true,
        installedDate: changeDate,
      }
      await keycapDb.add(keycapInfo)

      const record: ChangeRecord = {
        id: generateId(),
        keyboardId,
        changeType: 'keycap',
        beforeSnapshot: oldKeycap ? JSON.stringify(oldKeycap) : '',
        afterSnapshot: JSON.stringify(newKeycap),
        feelNote,
        changeDate,
        createdAt: now,
      }
      await changeRecordDb.add(record)

      const { currentKeycaps } = get()
      const newMap = new Map(currentKeycaps)
      newMap.set(keyboardId, keycapInfo)
      set({ currentKeycaps: newMap })
    } catch (e) {
      set({ error: (e as Error).message })
      throw e
    }
  },

  updateKeyboardStatus: async (id, status) => {
    set({ error: null })
    try {
      const existing = await keyboardDb.getById(id)
      if (!existing) throw new Error('Keyboard not found')
      const updated: Keyboard = {
        ...existing,
        status,
        updatedAt: new Date().toISOString(),
      }
      await keyboardDb.update(updated)
      const { keyboards } = get()
      set({
        keyboards: keyboards.map((kb) => (kb.id === id ? updated : kb)),
      })
    } catch (e) {
      set({ error: (e as Error).message })
      throw e
    }
  },

  addPhoto: async (keyboardId, file) => {
    set({ error: null })
    try {
      const arrayBuffer = await file.arrayBuffer()
      const photo: KeyboardPhoto = {
        id: generateId(),
        keyboardId,
        data: arrayBuffer,
        mimeType: file.type,
        uploadedAt: new Date().toISOString(),
      }
      await photoDb.add(photo)
    } catch (e) {
      set({ error: (e as Error).message })
      throw e
    }
  },

  deletePhoto: async (photoId) => {
    set({ error: null })
    try {
      await photoDb.remove(photoId)
    } catch (e) {
      set({ error: (e as Error).message })
      throw e
    }
  },

  addSound: async (keyboardId, switchId, keycapId, file, feelNote) => {
    set({ error: null })
    try {
      const arrayBuffer = await file.arrayBuffer()
      const sound: TypingSound = {
        id: generateId(),
        keyboardId,
        switchId,
        keycapId,
        audioData: arrayBuffer,
        audioMimeType: file.type,
        feelNote,
        duration: 0,
        recordedAt: new Date().toISOString(),
      }
      await soundDb.add(sound)
      return sound
    } catch (e) {
      set({ error: (e as Error).message })
      throw e
    }
  },

  deleteSound: async (soundId) => {
    set({ error: null })
    try {
      await soundDb.remove(soundId)
    } catch (e) {
      set({ error: (e as Error).message })
      throw e
    }
  },

  getChangeRecords: async (keyboardId) => {
    return changeRecordDb.getByKeyboard(keyboardId)
  },
}))
