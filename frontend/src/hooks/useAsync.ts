import { useState, useEffect, useCallback } from "react"

export function useAsync<T>(asyncFn: () => Promise<T>, deps: any[] = []) { const [data, setData] = useState<T | null>(null); const [loading, setLoading] = useState(true); const [error, setError] = useState<string | null>(null)
  const execute = useCallback(async () => { setLoading(true); setError(null); try { const result = await asyncFn(); setData(result) } catch (e) { setError(e instanceof Error ? e.message : "An error occurred") } finally { setLoading(false) } }, deps)
  useEffect(() => { execute() }, [execute]); return { data, loading, error, refetch: execute } }
