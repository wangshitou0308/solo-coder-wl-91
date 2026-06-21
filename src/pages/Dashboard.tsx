import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Keyboard, CircleCheck, Wallet, Cpu, Plus } from 'lucide-react'
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'
import { useKeyboardStore } from '@/hooks/useKeyboardStore'
import { switchDb } from '@/lib/db'
import { formatPrice } from '@/lib/utils'
import type { SwitchInfo } from '@/types'

const PIE_COLORS = ['#c9a96e', '#b8463b', '#4ade80', '#60a5fa', '#f59e0b', '#a78bfa', '#fb7185']

const DARK_TOOLTIP_STYLE: React.CSSProperties = {
  backgroundColor: '#0f1629',
  border: '1px solid #c9a96e33',
  borderRadius: 8,
  color: '#f0e6d3',
}

function getLast12Months(): string[] {
  const months: string[] = []
  const now = new Date()
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, '0')
    months.push(`${y}-${m}`)
  }
  return months
}

function getMonthKey(dateStr: string): string {
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return ''
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  return `${y}-${m}`
}

const renderPieLabel = ({ name, count }: { name: string; count: number }) => {
  return `${name} (${count})`
}

export default function Dashboard() {
  const { keyboards, loadKeyboards } = useKeyboardStore()
  const [switches, setSwitches] = useState<SwitchInfo[]>([])

  useEffect(() => {
    loadKeyboards()
    switchDb.getAll().then(setSwitches)
  }, [loadKeyboards])

  const totalCount = keyboards.length
  const inUseCount = keyboards.filter((kb) => kb.status === 'in_use').length
  const totalPrice = keyboards.reduce((sum, kb) => sum + kb.price, 0)
  const uniqueSwitchBrands = new Set(switches.map((s) => s.brand)).size

  const switchDistribution = (() => {
    const brandMap = new Map<string, number>()
    for (const sw of switches) {
      brandMap.set(sw.brand, (brandMap.get(sw.brand) || 0) + 1)
    }
    return Array.from(brandMap.entries()).map(([name, value]) => ({ name, value }))
  })()

  const last12Months = getLast12Months()

  const monthlyAdditions = (() => {
    const monthMap = new Map<string, number>()
    for (const m of last12Months) monthMap.set(m, 0)
    for (const kb of keyboards) {
      const mk = getMonthKey(kb.purchaseDate)
      if (mk && monthMap.has(mk)) {
        monthMap.set(mk, (monthMap.get(mk) || 0) + 1)
      }
    }
    return last12Months.map((m) => ({ month: m, count: monthMap.get(m) || 0 }))
  })()

  const cumulativeInvestment = (() => {
    const sorted = [...keyboards]
      .filter((kb) => kb.purchaseDate)
      .sort((a, b) => a.purchaseDate.localeCompare(b.purchaseDate))
    const monthTotals = new Map<string, number>()
    for (const kb of sorted) {
      const mk = getMonthKey(kb.purchaseDate)
      if (mk) monthTotals.set(mk, (monthTotals.get(mk) || 0) + kb.price)
    }
    let running = 0
    const result: { month: string; total: number }[] = []
    for (const m of last12Months) {
      running += monthTotals.get(m) || 0
      result.push({ month: m, total: Math.round(running * 100) / 100 })
    }
    return result
  })()

  if (totalCount === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
        <Keyboard className="w-16 h-16 text-[#c9a96e] mb-4" />
        <h2 className="font-display text-2xl font-bold text-[#f0e6d3] mb-2">
          欢迎使用键盘管理
        </h2>
        <p className="text-[#8a8a9a] mb-6">还没有键盘数据，添加你的第一把键盘吧</p>
        <Link
          to="/keyboards/new"
          className="inline-flex items-center gap-2 bg-[#c9a96e] text-[#0f1629] px-6 py-3 rounded-lg font-bold hover:bg-[#d4b87a] transition-colors"
        >
          <Plus className="w-5 h-5" />
          添加键盘
        </Link>
      </div>
    )
  }

  return (
    <div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-[#16213e] rounded-xl p-5 border border-[#c9a96e]/10">
          <div className="flex items-center gap-3 mb-2">
            <Keyboard className="w-5 h-5 text-[#c9a96e]" />
            <span className="text-[#8a8a9a]">键盘总数</span>
          </div>
          <div className="font-display text-3xl font-bold text-[#c9a96e]">{totalCount}</div>
        </div>
        <div className="bg-[#16213e] rounded-xl p-5 border border-[#c9a96e]/10">
          <div className="flex items-center gap-3 mb-2">
            <CircleCheck className="w-5 h-5 text-[#4ade80]" />
            <span className="text-[#8a8a9a]">使用中</span>
          </div>
          <div className="font-display text-3xl font-bold text-[#4ade80]">{inUseCount}</div>
        </div>
        <div className="bg-[#16213e] rounded-xl p-5 border border-[#c9a96e]/10">
          <div className="flex items-center gap-3 mb-2">
            <Wallet className="w-5 h-5 text-[#c9a96e]" />
            <span className="text-[#8a8a9a]">累计投入</span>
          </div>
          <div className="font-display text-3xl font-bold text-[#c9a96e]">
            {formatPrice(totalPrice)}
          </div>
        </div>
        <div className="bg-[#16213e] rounded-xl p-5 border border-[#c9a96e]/10">
          <div className="flex items-center gap-3 mb-2">
            <Cpu className="w-5 h-5 text-[#60a5fa]" />
            <span className="text-[#8a8a9a]">轴体种类</span>
          </div>
          <div className="font-display text-3xl font-bold text-[#60a5fa]">{uniqueSwitchBrands}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div className="bg-[#16213e] rounded-xl p-5 border border-[#c9a96e]/10">
          <h3 className="font-display text-lg font-bold text-[#c9a96e] mb-4">轴体分布</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={switchDistribution}
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  dataKey="value"
                  label={({ name, value }) => renderPieLabel({ name, count: value })}
                  labelLine={{ stroke: '#8a8a9a' }}
                >
                  {switchDistribution.map((_, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={PIE_COLORS[index % PIE_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={DARK_TOOLTIP_STYLE}
                  itemStyle={{ color: '#f0e6d3' }}
                />
                <Legend
                  wrapperStyle={{ color: '#f0e6d3', fontSize: 12 }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-[#16213e] rounded-xl p-5 border border-[#c9a96e]/10">
          <h3 className="font-display text-lg font-bold text-[#c9a96e] mb-4">月度新增收藏</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyAdditions}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2a2a4a" />
                <XAxis dataKey="month" tick={{ fill: '#8a8a9a', fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fill: '#8a8a9a' }} />
                <Tooltip contentStyle={DARK_TOOLTIP_STYLE} itemStyle={{ color: '#f0e6d3' }} />
                <Bar dataKey="count" fill="#c9a96e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="bg-[#16213e] rounded-xl p-5 border border-[#c9a96e]/10">
        <h3 className="font-display text-lg font-bold text-[#c9a96e] mb-4">累计投入趋势</h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={cumulativeInvestment}>
              <defs>
                <linearGradient id="copperGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#c9a96e33" />
                  <stop offset="100%" stopColor="#c9a96e05" />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a2a4a" />
              <XAxis dataKey="month" tick={{ fill: '#8a8a9a', fontSize: 11 }} />
              <YAxis
                tick={{ fill: '#8a8a9a' }}
                tickFormatter={(v) => `¥${v}`}
              />
              <Tooltip
                contentStyle={DARK_TOOLTIP_STYLE}
                itemStyle={{ color: '#f0e6d3' }}
                formatter={(value: number) => [formatPrice(value), '累计投入']}
              />
              <Area
                type="monotone"
                dataKey="total"
                stroke="#c9a96e"
                fill="url(#copperGradient)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}
