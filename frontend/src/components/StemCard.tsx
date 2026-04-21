interface StemCardProps {
  stemKey: string
  label: string
  icon: string
  color: string
  jobId: string
  available: boolean
}

const COLOR_MAP: Record<string, string> = {
  purple: 'from-purple-900/60 to-purple-800/30 border-purple-700/50',
  orange: 'from-orange-900/60 to-orange-800/30 border-orange-700/50',
  blue: 'from-blue-900/60 to-blue-800/30 border-blue-700/50',
  green: 'from-green-900/60 to-green-800/30 border-green-700/50',
}

const BAR_COLOR_MAP: Record<string, string> = {
  purple: '#a855f7',
  orange: '#f97316',
  blue: '#3b82f6',
  green: '#22c55e',
}

const WAVEFORM_HEIGHTS = [
  [18, 42, 28, 55, 72, 60, 35, 48, 80, 65, 40, 70, 50, 30, 58, 76, 45, 62, 38, 52],
  [35, 60, 80, 45, 30, 70, 55, 40, 65, 25, 75, 50, 38, 68, 42, 58, 72, 33, 62, 48],
  [22, 55, 40, 68, 35, 75, 28, 60, 45, 80, 38, 52, 65, 30, 70, 48, 58, 42, 32, 62],
  [60, 35, 72, 48, 25, 65, 80, 42, 55, 30, 70, 38, 62, 50, 45, 75, 28, 58, 40, 68],
]

const STEM_INDEX: Record<string, number> = { vocals: 0, drums: 1, bass: 2, other: 3 }

function Waveform({ color, stemKey }: { color: string; stemKey: string }) {
  const bars = WAVEFORM_HEIGHTS[STEM_INDEX[stemKey] ?? 0]
  const fill = BAR_COLOR_MAP[color] ?? '#a855f7'
  return (
    <svg viewBox="0 0 210 80" className="w-full h-14" aria-hidden>
      {bars.map((h, i) => (
        <rect
          key={i}
          x={i * 10 + 2}
          y={(80 - h) / 2}
          width="7"
          height={h}
          rx="3"
          fill={fill}
          opacity={0.6 + (i % 3) * 0.13}
        />
      ))}
    </svg>
  )
}

export default function StemCard({ stemKey, label, icon, color, jobId, available }: StemCardProps) {
  const downloadUrl = `/api/jobs/${jobId}/stems/${stemKey}.wav`
  const gradient = COLOR_MAP[color] ?? COLOR_MAP.purple

  return (
    <div
      className={`bg-gradient-to-br ${gradient} border rounded-2xl p-5 flex flex-col gap-4 transition-all hover:scale-[1.01]`}
    >
      <div className="flex items-center gap-3">
        <span className="text-3xl">{icon}</span>
        <div>
          <div className="font-bold text-lg">{label}</div>
          <div className="text-xs text-gray-400">
            {available ? 'Stem ready' : 'Processing...'}
          </div>
        </div>
      </div>

      <Waveform color={color} stemKey={stemKey} />

      <a
        href={available ? downloadUrl : undefined}
        download={`${stemKey}.wav`}
        className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all ${
          available
            ? 'bg-white/10 hover:bg-white/20 text-white cursor-pointer'
            : 'bg-gray-800/40 text-gray-500 cursor-not-allowed pointer-events-none'
        }`}
        onClick={e => !available && e.preventDefault()}
      >
        <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
          <path
            fillRule="evenodd"
            d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z"
            clipRule="evenodd"
          />
        </svg>
        Download WAV
      </a>
    </div>
  )
}
