import { useState } from 'react';
import {
  Bar, BarChart, CartesianGrid, LabelList, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis
} from 'recharts';
import PageHeader from '../components/layout/PageHeader';
import Spinner from '../components/ui/Spinner';
import ErrorState from '../components/ui/ErrorState';
import Tabs from '../components/ui/Tabs';
import EmptyState from '../components/ui/EmptyState';
import ChartCard, { AXIS_TEXT, ChartTooltip, DataTable, GRID, SERIES, SURFACE, axisProps } from '../components/ui/ChartCard';
import { useAsync } from '../hooks/useAsync';
import { analyticsService } from '../services/analyticsService';
import { formatNumber } from '../utils/format';

const shortDate = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const truncate = (s, n = 22) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

// Category labels on horizontal bar charts: one line, truncated, full text in a <title> on hover
function CategoryTick({ x, y, payload, max = 28, mono = false }) {
  return (
    <text x={x - 8} y={y} dy={4} textAnchor="end" fill={AXIS_TEXT} fontSize={mono ? 11 : 12}
      fontFamily={mono ? 'JetBrains Mono, monospace' : undefined}>
      <title>{payload.value}</title>
      {truncate(payload.value, max)}
    </text>
  );
}

function StatTile({ label, value }) {
  return (
    <div className="panel px-5 py-4">
      <p className="text-sm text-paper-muted">{label}</p>
      <p className="mt-1 font-display text-3xl font-bold tabular-nums">{formatNumber(value)}</p>
    </div>
  );
}

export default function AnalyticsPage() {
  const [scope, setScope] = useState('community');
  const [days, setDays] = useState(30);
  const { data, loading, error, reload } = useAsync(() => analyticsService.overview(scope, days), [scope, days]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <PageHeader title="Analytics">
        How people use Soul-Mate: which games get downloaded, which engine modules developers reach for, and how far readers get through the tutorials.
      </PageHeader>

      {/* Filters live in one row above every chart */}
      <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="flex items-center gap-2 text-sm text-paper-muted">
          Module usage from
          <Tabs value={scope} onChange={setScope} tabs={[{ value: 'community', label: 'Community games' }, { value: 'all', label: 'All games' }]} />
        </div>
        <div className="flex items-center gap-2 text-sm text-paper-muted">
          Downloads over
          <Tabs value={String(days)} onChange={(v) => setDays(Number(v))} tabs={[{ value: '14', label: '14 days' }, { value: '30', label: '30 days' }, { value: '90', label: '90 days' }]} />
        </div>
      </div>

      {loading && !data && <Spinner />}
      {error && <div className="mt-8"><ErrorState error={error} onRetry={reload} /></div>}
      {data && (
        <div className={`mt-6 space-y-6 transition-opacity ${loading ? 'opacity-60' : ''}`}>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
            <StatTile label="Downloads" value={data.totals.downloads} />
            <StatTile label="Games" value={data.totals.games} />
            <StatTile label="Community games" value={data.totals.communityGames} />
            <StatTile label="Tutorials" value={data.totals.tutorials} />
            <StatTile label="Tutorials finished" value={data.totals.completions} />
            <StatTile label="Developers" value={data.totals.developers} />
          </div>

          <ChartCard
            title="Downloads per day"
            subtitle={`Last ${days} days, by platform`}
            legend={[{ label: 'Windows', color: SERIES.a }, { label: 'Linux', color: SERIES.b }]}
            table={<DataTable columns={[
              { key: 'date', label: 'Date' },
              { key: 'windows', label: 'Windows', numeric: true },
              { key: 'linux', label: 'Linux', numeric: true }
            ]} rows={[...data.downloadsOverTime].reverse()} />}
          >
            <div className="h-64">
              <ResponsiveContainer>
                <LineChart data={data.downloadsOverTime} margin={{ top: 8, right: 16, bottom: 0, left: -16 }}>
                  <CartesianGrid stroke={GRID} vertical={false} />
                  <XAxis dataKey="date" {...axisProps} tickFormatter={shortDate} minTickGap={32} />
                  <YAxis {...axisProps} axisLine={false} allowDecimals={false} />
                  <Tooltip content={<ChartTooltip labelFormatter={shortDate} />} cursor={{ stroke: AXIS_TEXT, strokeWidth: 1 }} />
                  <Line isAnimationActive={false} type="linear" dataKey="windows" name="Windows" stroke={SERIES.a} strokeWidth={2} dot={false}
                    activeDot={{ r: 5, stroke: SURFACE, strokeWidth: 2 }} strokeLinecap="round" />
                  <Line isAnimationActive={false} type="linear" dataKey="linux" name="Linux" stroke={SERIES.b} strokeWidth={2} dot={false}
                    activeDot={{ r: 5, stroke: SURFACE, strokeWidth: 2 }} strokeLinecap="round" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>

          <div className="grid gap-6 lg:grid-cols-2">
            <ChartCard
              title="Most downloaded games"
              subtitle="All time, by platform"
              legend={[{ label: 'Windows', color: SERIES.a }, { label: 'Linux', color: SERIES.b }]}
              table={<DataTable columns={[
                { key: 'title', label: 'Game' },
                { key: 'windows', label: 'Windows', numeric: true },
                { key: 'linux', label: 'Linux', numeric: true },
                { key: 'downloads', label: 'Total', numeric: true }
              ]} rows={data.topDownloads} />}
            >
              <div style={{ height: Math.max(160, data.topDownloads.length * 40) }}>
                <ResponsiveContainer>
                  <BarChart data={data.topDownloads} layout="vertical" margin={{ top: 0, right: 40, bottom: 0, left: 0 }}>
                    <CartesianGrid stroke={GRID} horizontal={false} />
                    <XAxis type="number" {...axisProps} allowDecimals={false} />
                    <YAxis type="category" dataKey="title" {...axisProps} axisLine={false} width={120} interval={0} tick={<CategoryTick max={16} />} />
                    <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
                    <Bar isAnimationActive={false} dataKey="windows" name="Windows" stackId="d" fill={SERIES.a} barSize={20} stroke={SURFACE} strokeWidth={2} />
                    <Bar isAnimationActive={false} dataKey="linux" name="Linux" stackId="d" fill={SERIES.b} barSize={20} stroke={SURFACE} strokeWidth={2} radius={[0, 4, 4, 0]}>
                      <LabelList dataKey="downloads" position="right" fill={AXIS_TEXT} fontSize={12} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard
              title="Engine modules used"
              subtitle={scope === 'community' ? 'Number of community games that use each module' : 'Number of games (official and community) that use each module'}
              table={<DataTable columns={[
                { key: 'module', label: 'Module' },
                { key: 'category', label: 'Category' },
                { key: 'games', label: 'Games', numeric: true }
              ]} rows={data.moduleUsage} />}
            >
              {data.moduleUsage.every((m) => m.games === 0) ? (
                <EmptyState title={scope === 'community' ? 'No community games yet' : 'No games yet'}
                  action={scope === 'community' && <button className="btn-secondary" onClick={() => setScope('all')}>Show all games instead</button>}>
                  This chart fills in as developers publish games.
                </EmptyState>
              ) : (
              <div style={{ height: Math.max(160, data.moduleUsage.length * 26) }}>
                <ResponsiveContainer>
                  <BarChart data={data.moduleUsage} layout="vertical" margin={{ top: 0, right: 32, bottom: 0, left: 0 }}>
                    <CartesianGrid stroke={GRID} horizontal={false} />
                    <XAxis type="number" {...axisProps} allowDecimals={false} />
                    <YAxis type="category" dataKey="module" {...axisProps} axisLine={false} width={120} interval={0} tick={<CategoryTick mono />} />
                    <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
                    <Bar isAnimationActive={false} dataKey="games" name="Games" fill={SERIES.a} barSize={14} radius={[0, 4, 4, 0]}>
                      <LabelList dataKey="games" position="right" fill={AXIS_TEXT} fontSize={11} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              )}
            </ChartCard>
          </div>

          <ChartCard
            title="Tutorial views and completions"
            subtitle="Signed-in readers press Mark as complete on the last step"
            legend={[{ label: 'Views', color: SERIES.a }, { label: 'Completions', color: SERIES.b }]}
            table={<DataTable columns={[
              { key: 'title', label: 'Tutorial' },
              { key: 'difficulty', label: 'Level', format: (v) => v[0].toUpperCase() + v.slice(1) },
              { key: 'views', label: 'Views', numeric: true },
              { key: 'completions', label: 'Completions', numeric: true },
              { key: 'bookmarks', label: 'Bookmarks', numeric: true },
              { key: 'completionRate', label: 'Completion rate', numeric: true, format: (v) => `${v}%` }
            ]} rows={data.tutorialStats} />}
          >
            <div style={{ height: Math.max(200, data.tutorialStats.length * 52) }}>
              <ResponsiveContainer>
                <BarChart data={data.tutorialStats} layout="vertical" margin={{ top: 0, right: 40, bottom: 0, left: 0 }} barGap={2}>
                  <CartesianGrid stroke={GRID} horizontal={false} />
                  <XAxis type="number" {...axisProps} allowDecimals={false} />
                  <YAxis type="category" dataKey="title" {...axisProps} axisLine={false} width={250} interval={0} tick={<CategoryTick max={36} />} />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
                  <Bar isAnimationActive={false} dataKey="views" name="Views" fill={SERIES.a} barSize={12} radius={[0, 4, 4, 0]} />
                  <Bar isAnimationActive={false} dataKey="completions" name="Completions" fill={SERIES.b} barSize={12} radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
        </div>
      )}
    </div>
  );
}