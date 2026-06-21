import { openDB, type IDBPDatabase } from 'idb'
import type {
  Keyboard,
  SwitchInfo,
  KeycapInfo,
  KeyboardPhoto,
  TypingSound,
  ChangeRecord,
} from '../types'

const DB_NAME = 'keyboard-manager-db'
const DB_VERSION = 1

type StoreName = 'keyboards' | 'switches' | 'keycaps' | 'keyboardPhotos' | 'typingSounds' | 'changeRecords'

function generateId(): string {
  return Date.now().toString(36) + '-' + Math.random().toString(36).substring(2, 9)
}

function getDB(): Promise<IDBPDatabase> {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('keyboards')) {
        const store = db.createObjectStore('keyboards', { keyPath: 'id' })
        store.createIndex('status', 'status', { unique: false })
        store.createIndex('brand', 'brand', { unique: false })
      }

      if (!db.objectStoreNames.contains('switches')) {
        const store = db.createObjectStore('switches', { keyPath: 'id' })
        store.createIndex('keyboardId', 'keyboardId', { unique: false })
        store.createIndex('isCurrent', 'isCurrent', { unique: false })
      }

      if (!db.objectStoreNames.contains('keycaps')) {
        const store = db.createObjectStore('keycaps', { keyPath: 'id' })
        store.createIndex('keyboardId', 'keyboardId', { unique: false })
        store.createIndex('isCurrent', 'isCurrent', { unique: false })
      }

      if (!db.objectStoreNames.contains('keyboardPhotos')) {
        const store = db.createObjectStore('keyboardPhotos', { keyPath: 'id' })
        store.createIndex('keyboardId', 'keyboardId', { unique: false })
      }

      if (!db.objectStoreNames.contains('typingSounds')) {
        const store = db.createObjectStore('typingSounds', { keyPath: 'id' })
        store.createIndex('keyboardId', 'keyboardId', { unique: false })
        store.createIndex('switchId', 'switchId', { unique: false })
        store.createIndex('keycapId', 'keycapId', { unique: false })
      }

      if (!db.objectStoreNames.contains('changeRecords')) {
        const store = db.createObjectStore('changeRecords', { keyPath: 'id' })
        store.createIndex('keyboardId', 'keyboardId', { unique: false })
        store.createIndex('changeType', 'changeType', { unique: false })
      }
    },
  })
}

async function getAll<T>(storeName: StoreName): Promise<T[]> {
  const db = await getDB()
  return db.getAll(storeName)
}

async function getById<T>(storeName: StoreName, id: string): Promise<T | undefined> {
  const db = await getDB()
  return db.get(storeName, id)
}

async function add<T>(storeName: StoreName, item: T): Promise<string> {
  const db = await getDB()
  return db.add(storeName, item) as Promise<string>
}

async function update<T>(storeName: StoreName, item: T): Promise<string> {
  const db = await getDB()
  return db.put(storeName, item) as Promise<string>
}

async function remove(storeName: StoreName, id: string): Promise<void> {
  const db = await getDB()
  return db.delete(storeName, id)
}

export const keyboardDb = {
  getAll: () => getAll<Keyboard>('keyboards'),
  getById: (id: string) => getById<Keyboard>('keyboards', id),
  add: (keyboard: Keyboard) => add('keyboards', keyboard),
  update: (keyboard: Keyboard) => update('keyboards', keyboard),
  remove: (id: string) => remove('keyboards', id),
}

export const switchDb = {
  getAll: () => getAll<SwitchInfo>('switches'),
  getById: (id: string) => getById<SwitchInfo>('switches', id),
  add: (item: SwitchInfo) => add('switches', item),
  update: (item: SwitchInfo) => update('switches', item),
  remove: (id: string) => remove('switches', id),
  getByKeyboard: async (keyboardId: string): Promise<SwitchInfo[]> => {
    const db = await getDB()
    return db.getAllFromIndex('switches', 'keyboardId', keyboardId)
  },
  getCurrent: async (keyboardId: string): Promise<SwitchInfo | undefined> => {
    const all = await switchDb.getByKeyboard(keyboardId)
    return all.find((s) => s.isCurrent)
  },
}

export const keycapDb = {
  getAll: () => getAll<KeycapInfo>('keycaps'),
  getById: (id: string) => getById<KeycapInfo>('keycaps', id),
  add: (item: KeycapInfo) => add('keycaps', item),
  update: (item: KeycapInfo) => update('keycaps', item),
  remove: (id: string) => remove('keycaps', id),
  getByKeyboard: async (keyboardId: string): Promise<KeycapInfo[]> => {
    const db = await getDB()
    return db.getAllFromIndex('keycaps', 'keyboardId', keyboardId)
  },
  getCurrent: async (keyboardId: string): Promise<KeycapInfo | undefined> => {
    const all = await keycapDb.getByKeyboard(keyboardId)
    return all.find((k) => k.isCurrent)
  },
}

export const photoDb = {
  getAll: () => getAll<KeyboardPhoto>('keyboardPhotos'),
  getById: (id: string) => getById<KeyboardPhoto>('keyboardPhotos', id),
  add: (item: KeyboardPhoto) => add('keyboardPhotos', item),
  update: (item: KeyboardPhoto) => update('keyboardPhotos', item),
  remove: (id: string) => remove('keyboardPhotos', id),
  getByKeyboard: async (keyboardId: string): Promise<KeyboardPhoto[]> => {
    const db = await getDB()
    return db.getAllFromIndex('keyboardPhotos', 'keyboardId', keyboardId)
  },
}

export const soundDb = {
  getAll: () => getAll<TypingSound>('typingSounds'),
  getById: (id: string) => getById<TypingSound>('typingSounds', id),
  add: (item: TypingSound) => add('typingSounds', item),
  update: (item: TypingSound) => update('typingSounds', item),
  remove: (id: string) => remove('typingSounds', id),
  getByKeyboard: async (keyboardId: string): Promise<TypingSound[]> => {
    const db = await getDB()
    return db.getAllFromIndex('typingSounds', 'keyboardId', keyboardId)
  },
}

export const changeRecordDb = {
  getAll: () => getAll<ChangeRecord>('changeRecords'),
  getById: (id: string) => getById<ChangeRecord>('changeRecords', id),
  add: (item: ChangeRecord) => add('changeRecords', item),
  update: (item: ChangeRecord) => update('changeRecords', item),
  remove: (id: string) => remove('changeRecords', id),
  getByKeyboard: async (keyboardId: string): Promise<ChangeRecord[]> => {
    const db = await getDB()
    return db.getAllFromIndex('changeRecords', 'keyboardId', keyboardId)
  },
}

export { generateId, getDB }
