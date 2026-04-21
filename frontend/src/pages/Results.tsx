import { useState, useEffect, useRef } from 'react'
import { useParams, Link } from 'react-router-dom'
import StemCard from '../components/StemCard'
import JobStatus from '../components/JobStatus'

interface JobResponse {
  job_id: string
  status: string
  stems: Record<string, string>
}

const STEMS = [
  { key: 'vocals', label: 'Vocals', icon: '🎤', color: 'purple' },
  { key: 'drums', label: 'Drums', icon: '🥁', color: 'orange' },
  { key: 'bass', label: 'Bass', icon: '🎸', color: 'blue' },
  { key: 'other', label: 'Other', icon: '🎹', color: 'green' },
] as const

export default function Results() {
  const { jobId } = useParams<{ jobId: string }>()
  const [job, setJob] = useState<JobResponse | null>(null)
  const [error, setError] = useState('')
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const poll = async () => {
    try {
      const res = await fetch(`/api/jobs/${jobId}`)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data: JobResponse = await res.json()
      setJob(data)
      if (data.status === 'finished' || data.status === 'failed') {
        if (intervalRef.current) clearInterval(intervalRef.current)
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to fetch job status')
    }
  }

  useEffect(() => {
    poll()
    intervalRef.current = setInterval(poll, 3000)
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [jobId])

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center gap-4 mb-10">
        <Link to="/" className="text-gray-400 hover:text-white transition-colors text-sm">
          ← Back
        </Link>
        <div>
          <h1 className="text-3xl font-bold">Stem Isolation</h1>
          <p className="text-gray-500 text-sm font-mono mt-0.5">{jobId}</p>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-900/40 border border-red-700 rounded-xl text-red-300">
          {error}
        </div>
      )}

      <JobStatus status={job?.status ?? 'queued'} />

      {job?.status === 'finished' && (
        <div className="mt-10">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold">Your Stems</h2>
            <a
              href={`/api/jobs/${jobId}/stems/all.zip`}
              className="flex items-center gap-2 bg-gray-800 hover:bg-gray-700 text-sm px-4 py-2 rounded-lg transition-colors"
            >
              <span>⬇</span> Download All (ZIP)
            </a>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {STEMS.map(stem => (
              <StemCard
                key={stem.key}
                stemKey={stem.key}
                label={stem.label}
                icon={stem.icon}
                color={stem.color}
                jobId={jobId!}
                available={!!(job.stems?.[`${stem.key}_key`])}
              />
            ))}
          </div>
        </div>
      )}

      {job?.status === 'failed' && (
        <div className="mt-8 p-6 bg-red-950/40 border border-red-800 rounded-2xl text-center">
          <div className="text-4xl mb-3">⚠️</div>
          <div className="font-semibold text-red-300 mb-2">Processing Failed</div>
          <div className="text-gray-400 text-sm">
            {job.stems?.error ?? 'An error occurred while processing your audio.'}
          </div>
          <Link
            to="/"
            className="inline-block mt-4 bg-gray-800 hover:bg-gray-700 px-4 py-2 rounded-lg text-sm transition-colors"
          >
            Try Again
          </Link>
        </div>
      )}
    </div>
  )
}
