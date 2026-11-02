import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Product } from '../types'
import importedCatalog from '../../catalog/imported-products.json'
import { supabase } from '../lib/supabase'

// Supabase holds the app-owned fields (name, category, price, diet, image).
// Nutrition still comes from the reviewed import file, same as the old src/data/products.ts.

type ProductRow = {
  id: string
  name: string
  category: string
  price: number | string
  image_url: string | null
  diet: string[] | null
}

type ProductsState = {
  products: Product[]
  loading: boolean
  error: string | null
  getProduct: (id: string) => Product | undefined
  reload: () => Promise<void>
}

const ProductsContext = createContext<ProductsState | null>(null)

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

function toProduct(row: ProductRow): Product | null {
  const record = importedCatalog.items.find((item) => item.product?.id === row.id)
  if (!record || record.status !== 'needs-review' || record.product.nutrition?.servingSize !== '100 g') {
    console.warn(`No reviewed nutrition record for ${row.id}; skipping it.`)
    return null
  }
  return {
    ...record.product,
    id: row.id,
    name: capitalize(row.name),
    category: row.category,
    price: Number(row.price),
    imageUrl: row.image_url ?? record.product.imageUrl,
    diet: row.diet ?? [],
    ingredients: [row.name],
    allergenNote: 'Generic single-ingredient food, not a verified package label. Check preparation and allergens before use.',
    source: 'spoonacular',
    priceSource: 'demo',
  } as Product
}

export function ProductsProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    const { data, error: queryError } = await supabase
      .from('products')
      .select('id, name, category, price, image_url, diet')
      .neq('category', 'Uncategorized') // unreviewed foods stay hidden until they get a category
      .order('name')

    if (queryError) {
      setError(queryError.message)
    } else {
      setProducts((data ?? []).map(toProduct).filter((p): p is Product => p !== null))
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const value = useMemo<ProductsState>(() => ({
    products,
    loading,
    error,
    reload: load,
    getProduct: (id: string) => products.find((product) => product.id === id),
  }), [products, loading, error, load])

  return <ProductsContext.Provider value={value}>{children}</ProductsContext.Provider>
}

export function useProducts() {
  const context = useContext(ProductsContext)
  if (!context) throw new Error('useProducts must be used inside <ProductsProvider>.')
  return context
}
