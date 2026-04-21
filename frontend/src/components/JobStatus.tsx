interface JobStatusProps {
  status: string
}

const STAGES = [
  { key: 'queued', label: 'Queued', icon: '⏳' },
  { key: 'started', label: 'Processing', icon: '⚙️' },
  { key: 'finished', label: 'Complete', icon: '✅' },
]

function getProgress(status: string): number {
  if (status === 'queued') return 8
  if (status === 'started') return 55
  if (status === 'finished') return 100
  if (status === 'failed') return 100
  return 0
}

function getStageIndex(status: string): number {
  if (status === 'queued') return 0
  if (status === 'started') return 1
  if (status === 'finished' || status === 'failed') return 2
  return 0
}

export default function JobStatus({ status }: JobStatusProps) {
  const progress = getProgress(status)
  const stageIdx = getStageIndex(status)
  const failed = status === 'failed'

  return (
    <div className="bg-gray-900 rounded-2xl p-6 border border-gray-800">
      <div className="flex items-center justify-between mb-4">
        <span className="font-semibold">
          {failed ? '❌ Failed' : status === 'finished' ? '✅ Done' : '⚙️ Processing...'}
        </span>
        <span className="text-sm text-gray-400 font-mono">{progress}%</span>
      </div>

      <div className="relative h-3 bg-gray-800 rounded-full overflow-hidden mb-6">
        <div
          className={`h-full rounded-full transition-all duration-700 ease-in-out ${
            failed
              ? 'bg-red-500'
              : 'bg-gradient-to-r from-purple-500 via-pink-500 to-purple-400'
          } ${status !== 'finished' && !failed ? 'animate-pulse' : ''}`}
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="flex justify-between relative">
        <div className="absolute top-3 left-0 right-0 h-0.5 bg-gray-800" />
        {STAGES.map((stage, i) => (
          <div key={stage.key} className="flex flex-col items-center gap-2 relative z-10">
            <div
              className={`w-7 h-7 rounded-full flex items-center justify-center text-xs transition-all ${
                i < stageIdx
                  ? 'bg-purple-600 text-white'
                  : i === stageIdx
                  ? failed
                    ? 'bg-red-600 text-white'
                    : 'bg-purple-500 text-white ring-2 ring-purple-300 ring-offset-2 ring-offset-gray-900'
                  : 'bg-gray-800 text-gray-600'
              }`}
            >
              {i < stageIdx ? '✓' : stage.icon}
            </div>
            <span
              className={`text-xs font-medium ${
                i <= stageIdx ? 'text-gray-300' : 'text-gray-600'
              }`}
            >
              {stage.label}
            </span>
          </div>
        ))}
      </div>

      {status === 'queued' && (
        <p className="text-gray-500 text-sm mt-5 text-center">
          Your job is queued. The worker will pick it up shortly...
        </p>
      )}
      {status === 'started' && (
        <p className="text-gray-500 text-sm mt-5 text-center">
          Separating stems — this may take a minute...
        </p>
      )}
    </div>
  )
}
