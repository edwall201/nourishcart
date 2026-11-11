import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Product } from '../types'
import { toProduct } from '../lib/catalog'
import { supabase } from '../lib/supabase'

// Supabase holds the app-owned fields (name, category, price, diet, image).
// Nutrition still comes from the reviewed import file, same as the old src/data/products.ts.

type ProductsState = {
  products: Product[]
  loading: boolean
  error: string | null
  getProduct: (id: string) => Product | undefined
  reload: () => Promise<void>
}

const ProductsContext = createContext<ProductsState | null>(null)

export function ProductsProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(() => {
    return Promise.resolve(supabase
      .from('products')
      .select('id, name, category, price, image_url, diet')
      .neq('category', 'Uncategorized') // unreviewed foods stay hidden until they get a category
      .order('name'))
      .then(({ data, error: queryError }) => {
        if (queryError) {
          setError(queryError.message)
        } else {
          setProducts((data ?? []).map(toProduct).filter((p): p is Product => p !== null))
        }
      })
      .catch(() => {
        setError('Unable to load catalog foods. Check your connection and try again.')
      })
      .finally(() => setLoading(false))
  }, [])

  const reload = useCallback(async () => {
    setLoading(true)
    setError(null)
    await load()
  }, [load])

  useEffect(() => {
    load()
  }, [load])

  const value = useMemo<ProductsState>(() => ({
    products,
    loading,
    error,
    reload,
    getProduct: (id: string) => products.find((product) => product.id === id),
  }), [products, loading, error, reload])

  return <ProductsContext.Provider value={value}>{children}</ProductsContext.Provider>
}

export function useProducts() {
  const context = useContext(ProductsContext)
  if (!context) throw new Error('useProducts must be used inside <ProductsProvider>.')
  return context
}
