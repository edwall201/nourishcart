import AsyncStorage from '@react-native-async-storage/async-storage'
import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { decodeStored } from './storageValidation'

export function usePersistentState<T>(key: string, initialValue: T, validate: (value: unknown) => value is T):
  [T, Dispatch<SetStateAction<T>>, boolean] {
  const [value, setValue] = useState(initialValue)
  const [ready, setReady] = useState(false)
  const writable = useRef(false)
  const initial = useRef(initialValue)
  const writes = useRef<Promise<void>>(Promise.resolve())

  useEffect(() => {
    let active = true
    AsyncStorage.getItem(key).then((raw) => {
      if (!active) return
      setValue(decodeStored(raw, validate, initial.current))
      writable.current = true
      setReady(true)
    }).catch(() => {
      if (!active) return
      console.warn('Local state could not be loaded. This session will not overwrite saved data.')
      setReady(true)
    })
    return () => { active = false }
  }, [key, validate])

  useEffect(() => {
    if (!ready || !writable.current) return
    writes.current = writes.current.then(() => AsyncStorage.setItem(key, JSON.stringify(value))).catch(() => {
      console.warn('Local state could not be saved. Recent changes may not survive a restart.')
    })
  }, [key, ready, value])

  return [value, setValue, ready]
}