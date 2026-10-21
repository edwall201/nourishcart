import { createContext, useContext, useState, type ReactNode } from 'react'
import { defaultNutrients } from '../data/nutrients'
import type { DietaryProfile } from '../types'

type ProfileContextValue = {
  profile: DietaryProfile
  saveProfile: (profile: DietaryProfile) => void
}

const ProfileContext = createContext<ProfileContextValue | null>(null)

// Frontend prototype state. A fresh app session starts with the onboarding defaults.
export function ProfileProvider({ children }: { children: ReactNode }) {
  const [profile, saveProfile] = useState<DietaryProfile>({
    preference: 'vegan', avoidIngredients: [], minProteinG: null, maxCarbsG: null,
    watchedNutrients: defaultNutrients, dailyTargets: {},
  })
  return <ProfileContext.Provider value={{ profile, saveProfile }}>{children}</ProfileContext.Provider>
}

export function useProfile() {
  const value = useContext(ProfileContext)
  if (!value) throw new Error('useProfile must be used inside ProfileProvider')
  return value
}
