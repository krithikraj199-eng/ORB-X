import { useCallback, useEffect, useState } from 'react'

import { fetchHealth } from '@/services/api'
import type { HealthResponse } from '@/types/property'

export function useHealth() {
  const [health, setHealth] = useState<HealthResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await fetchHealth()
      setHealth(data)
    } catch {
      setError('FastAPI backend unreachable')
      setHealth(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    fetchHealth()
      .then((data) => {
        if (!active) return
        setHealth(data)
        setError(null)
      })
      .catch(() => {
        if (!active) return
        setError('FastAPI backend unreachable')
        setHealth(null)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  return { health, loading, error, refresh }
}
