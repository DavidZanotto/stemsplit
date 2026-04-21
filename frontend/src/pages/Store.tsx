import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

interface Song {
  id: string
  title: string
  artist: string
  cover: string
  genre: string
}

export default function Store() {
  const navigate = useNavigate()
  const [songs, setSongs] = useState<Song[]>([])
  const [loading, setLoading] = useState(true)
  const [importing, setImporting] = useState<string | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    fetch('/api/store/search')
      .then(r => r.json())
      .then(d => { setSongs(d); setLoading(false) })
      .catch(() => { setError('Failed to load store'); setLoading(false) })
  }, [])

  const importSong = async (song: Song) => {
    setImporting(song.id)
    setError('')
    try {
      const res = await fetch('/api/jobs/from-store', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ song_url: '', title: song.title, artist: song.artist }),
      })
      if (!res.ok) throw new Error(await res.text())
      const { job_id } = await res.json()
      navigate(`/results/${job_id}`)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Import failed')
      setImporting(null)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="text-center space-y-4">
          <svg className="animate-spin h-10 w-10 mx-auto text-purple-400" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
          </svg>
          <p className="text-gray-400">Loading store...</p>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-2">Music Store</h1>
        <p className="text-gray-400">
          Browse our catalog and isolate stems from any track instantly.
        </p>
      </div>

      {error && (
        <div className="mb-6 p-3 bg-red-900/40 border border-red-700 rounded-lg text-red-300 text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
        {songs.map(song => (
          <div
            key={song.id}
            className="group bg-gray-900 rounded-2xl overflow-hidden border border-gray-800 hover:border-purple-700 transition-all hover:shadow-xl hover:shadow-purple-900/20"
          >
            <div className="relative overflow-hidden">
              <img
                src={song.cover}
                alt={song.title}
                className="w-full aspect-square object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-center pb-4">
                <button
                  onClick={() => importSong(song)}
                  disabled={importing === song.id}
                  className="bg-purple-600 hover:bg-purple-500 text-white px-4 py-2 rounded-lg text-sm font-semibold transition-colors disabled:opacity-50"
                >
                  {importing === song.id ? (
                    <span className="flex items-center gap-2">
                      <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                      </svg>
                      Importing...
                    </span>
                  ) : (
                    'Isolate Stems'
                  )}
                </button>
              </div>
            </div>
            <div className="p-4">
              <div className="font-semibold text-sm truncate">{song.title}</div>
              <div className="text-gray-400 text-xs truncate mt-0.5">{song.artist}</div>
              <div className="mt-2">
                <span className="text-xs bg-gray-800 text-gray-400 px-2 py-0.5 rounded-full">
                  {song.genre}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
