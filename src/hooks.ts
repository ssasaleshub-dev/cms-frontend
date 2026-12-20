import { useCallback, useEffect, useState } from 'react'
import { api, ApiError } from './api'

/** Loads a path, and loads it again when the path changes or reload is called. */
export function useLoad<T>(path: string) {
  const [data, setData] = useState<T>()
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    api<T>(path, { signal: controller.signal })
      .then((result) => {
        setData(result)
        setError('')
      })
      .catch((e: unknown) => {
        if (!controller.signal.aborted) setError(e instanceof Error ? e.message : 'Something went wrong')
      })
    return () => controller.abort()
  }, [path, version])

  const reload = useCallback(() => setVersion((v) => v + 1), [])
  return { data, error, reload }
}

export function useDebounced<T>(value: T, delay = 250) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return debounced
}

/** Runs a save, tracking progress and errors. Resolves to true when it worked. */
export function useSubmit() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [fields, setFields] = useState<Record<string, string>>({})

  const submit = useCallback(async (action: () => Promise<unknown>) => {
    setBusy(true)
    setError('')
    setFields({})
    try {
      await action()
      return true
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
      if (e instanceof ApiError) setFields(e.fields)
      return false
    } finally {
      setBusy(false)
    }
  }, [])

  return { busy, error, fields, submit }
}
