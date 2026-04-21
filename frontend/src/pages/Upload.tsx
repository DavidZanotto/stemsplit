import { useState, useCallback, DragEvent, ChangeEvent } from 'react'
import { useNavigate } from 'react-router-dom'

const ACCEPTED = ['audio/mpeg', 'audio/wav', 'audio/flac', 'audio/x-wav', 'audio/x-flac']
const ACCEPTED_EXT = ['.mp3', '.wav', '.flac']

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export default function Upload() {
  const navigate = useNavigate()
  const [dragging, setDragging] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')

  const accept = useCallback((f: File) => {
    if (!ACCEPTED.includes(f.type) && !ACCEPTED_EXT.some(e => f.name.toLowerCase().endsWith(e))) {
      setError('Please upload an MP3, WAV, or FLAC file.')
      return
    }
    setError('')
    setFile(f)
  }, [])

  const onDrop = useCallback(
    (e: DragEvent<HTMLDivElement>) => {
      e.preventDefault()
      setDragging(false)
      const f = e.dataTransfer.files[0]
      if (f) accept(f)
    },
    [accept]
  )

  const onFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (f) accept(f)
  }

  const handleUpload = async () => {
    if (!file) return
    setUploading(true)
    setError('')
    try {
      const form = new FormData()
      form.append('file', file)
      const res = await fetch('/api/upload', { method: 'POST', body: form })
      if (!res.ok) throw new Error(await res.text())
      const { job_id } = await res.json()
      navigate(`/results/${job_id}`)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Upload failed')
      setUploading(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-10 text-center">
        <h1 className="text-4xl font-bold mb-3">Isolate Your Audio Stems</h1>
        <p className="text-gray-400 text-lg">
          Upload a song and extract vocals, drums, bass, and other instruments as separate tracks.
        </p>
      </div>

      <div
        onDragOver={e => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`relative border-2 border-dashed rounded-2xl p-16 text-center transition-all cursor-pointer ${
          dragging
            ? 'border-purple-400 bg-purple-950/30'
            : file
            ? 'border-green-500 bg-green-950/20'
            : 'border-gray-700 hover:border-gray-500 bg-gray-900/40'
        }`}
        onClick={() => document.getElementById('file-input')?.click()}
      >
        <input
          id="file-input"
          type="file"
          accept=".mp3,.wav,.flac,audio/*"
          className="hidden"
          onChange={onFileChange}
        />

        {file ? (
          <div className="space-y-3">
            <div className="text-5xl">🎵</div>
            <div className="font-semibold text-lg text-white">{file.name}</div>
            <div className="text-gray-400 text-sm">{formatBytes(file.size)}</div>
            <div className="text-green-400 text-sm">Ready to process</div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="text-6xl opacity-40">🎤</div>
            <div className="text-xl font-semibold text-gray-300">
              {dragging ? 'Drop it here!' : 'Drag & drop your audio file'}
            </div>
            <div className="text-gray-500 text-sm">or click to browse</div>
            <div className="text-gray-600 text-xs mt-2">MP3, WAV, FLAC supported</div>
          </div>
        )}
      </div>

      {error && (
        <div className="mt-4 p-3 bg-red-900/40 border border-red-700 rounded-lg text-red-300 text-sm">
          {error}
        </div>
      )}

      <button
        onClick={handleUpload}
        disabled={!file || uploading}
        className={`w-full mt-6 py-4 rounded-xl font-semibold text-lg transition-all ${
          !file || uploading
            ? 'bg-gray-800 text-gray-500 cursor-not-allowed'
            : 'bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white shadow-lg shadow-purple-900/40'
        }`}
      >
        {uploading ? (
          <span className="flex items-center justify-center gap-2">
            <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
            Uploading...
          </span>
        ) : (
          'Isolate Stems →'
        )}
      </button>

      <div className="mt-12 grid grid-cols-4 gap-4">
        {[
          { icon: '🎤', label: 'Vocals', desc: 'Clean vocal track' },
          { icon: '🥁', label: 'Drums', desc: 'Percussion only' },
          { icon: '🎸', label: 'Bass', desc: 'Bass frequencies' },
          { icon: '🎹', label: 'Other', desc: 'Remaining instruments' },
        ].map(s => (
          <div key={s.label} className="bg-gray-900 rounded-xl p-4 text-center border border-gray-800">
            <div className="text-3xl mb-2">{s.icon}</div>
            <div className="font-semibold text-sm">{s.label}</div>
            <div className="text-gray-500 text-xs mt-1">{s.desc}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
