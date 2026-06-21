import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { StatusLabel, LayoutLabel, type KeyboardStatus, type LayoutOption } from "../types"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function generateId(): string {
  return Date.now().toString(36) + '-' + Math.random().toString(36).substring(2, 9)
}

export function formatDate(dateStr: string): string {
  const date = new Date(dateStr)
  if (isNaN(date.getTime())) return dateStr
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function formatPrice(price: number): string {
  return `¥${price.toFixed(2)}`
}

export function getStatusLabel(status: string): string {
  return StatusLabel[status as KeyboardStatus] ?? status
}

export function getLayoutLabel(layout: string): string {
  return LayoutLabel[layout as LayoutOption] ?? layout
}
