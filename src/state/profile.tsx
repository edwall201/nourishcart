import { createContext, useContext, type ReactNode } from 'react'
import { defaultNutrients } from '../data/nutrients'
import type { DietaryProfile } from '../types'
import { usePersistentState } from './usePersistentState'
import { validProfile } from './storageValidation'

type ProfileContextValue = {
  profile: DietaryProfile
  saveProfile: (profile: DietaryProfile) => void
}

const ProfileContext = createContext<ProfileContextValue | null>(null)

export function ProfileProvider({ children }: { children: ReactNode }) {
  const [profile, saveProfile, ready] = usePersistentState<DietaryProfile>('@nourishcart/profile/v1', {
    preference: 'vegan', avoidIngredients: [], minProteinG: null, maxCarbsG: null,
    watchedNutrients: defaultNutrients, dailyTargets: {},
  }, validProfile)
  if (!ready) return null
  return <ProfileContext.Provider value={{ profile, saveProfile }}>{children}</ProfileContext.Provider>
}

export function useProfile() {
  const value = useContext(ProfileContext)
  if (!value) throw new Error('useProfile must be used inside ProfileProvider')
  return value
}
