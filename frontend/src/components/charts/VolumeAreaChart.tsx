import { BarChart3 } from 'lucide-react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import { EmptyState } from '@/components/common'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui'

export interface TimeSeriesPoint {
  label: string
  primary: number
  secondary?: number
}

interface VolumeAreaChartProps {
  title: string
  description: string
  data: TimeSeriesPoint[]
  primaryLabel: string
  secondaryLabel?: string
  primaryColor?: string
  secondaryColor?: string
  emptyTitle?: string
  emptyDescription?: string
}

export function VolumeAreaChart({
  title,
  description,
  data,
  primaryLabel,
  secondaryLabel,
  primaryColor = '#3B82F6',
  secondaryColor = '#DC2626',
  emptyTitle = 'No series data available',
  emptyDescription = 'Real transaction or trend data will render once loaded from the API.',
}: VolumeAreaChartProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {data.length === 0 ? (
          <EmptyState
            icon={BarChart3}
            title={emptyTitle}
            description={emptyDescription}
            className="py-8"
          />
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={data}
                margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--border-default)"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-default)',
                    borderRadius: '0.5rem',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="primary"
                  name={primaryLabel}
                  stroke={primaryColor}
                  strokeWidth={2}
                  fill={primaryColor}
                  fillOpacity={0.12}
                />
                {secondaryLabel && (
                  <Area
                    type="monotone"
                    dataKey="secondary"
                    name={secondaryLabel}
                    stroke={secondaryColor}
                    strokeWidth={1.75}
                    fill={secondaryColor}
                    fillOpacity={0.1}
                  />
                )}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
