import { createContext, useContext, type ReactNode } from 'react'
import type { DietaryProfile } from '../types'
import { usePersistentState } from './usePersistentState'
import { validFilters } from './storageValidation'

export type SortOrder = 'recommended' | 'price-ascending' | 'price-descending' | 'name'

export type ShoppingFilters = DietaryProfile & { sort: SortOrder }

export const defaultFilters: ShoppingFilters = {
  preference: 'none',
  avoidIngredients: [],
  minProteinG: null,
  maxCarbsG: null,
  sort: 'recommended',
}

type FiltersContextValue = {
  filters: ShoppingFilters
  setFilters: (filters: ShoppingFilters) => void
}

const FiltersContext = createContext<FiltersContextValue | null>(null)

export function FiltersProvider({ children }: { children: ReactNode }) {
  const [filters, setFilters, ready] = usePersistentState<ShoppingFilters>('@nourishcart/filters/v1', defaultFilters, validFilters)

  if (!ready) return null
  return <FiltersContext.Provider value={{ filters, setFilters }}>{children}</FiltersContext.Provider>
}

export function useFilters(): FiltersContextValue {
  const context = useContext(FiltersContext)
  if (!context) throw new Error('useFilters must be used inside <FiltersProvider>')
  return context
}