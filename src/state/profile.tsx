import { createContext, useContext, useState, type ReactNode } from 'react'
import { defaultNutrients } from '../data/nutrients'
import type { DietaryProfile } from '../types'

type ProfileContextValue = {
  profile: DietaryProfile
  saveProfile: (profile: DietaryProfile) => void
}

const ProfileContext = createContext<ProfileContextValue | null>(null)

export function ProfileProvider({ children }: { children: ReactNode }) {
  // Dietary settings belong to this app session; never restore a saved profile.
  const [profile, saveProfile] = useState<DietaryProfile>({
    preference: 'none', avoidIngredients: [], minProteinG: null, maxCarbsG: null,
    watchedNutrients: defaultNutrients, dailyTargets: {},
  })
  return <ProfileContext.Provider value={{ profile, saveProfile }}>{children}</ProfileContext.Provider>
}

export function useProfile() {
  const value = useContext(ProfileContext)
  if (!value) throw new Error('useProfile must be used inside ProfileProvider')
  return value
}
