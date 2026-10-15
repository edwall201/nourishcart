import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Welcome from './pages/Welcome'
import Onboarding from './pages/Onboarding'
import Shop from './pages/Shop'
import Filters from './pages/Filters'
import ProductDetail from './pages/ProductDetail'
import Scan from './pages/Scan'
import ScanReview from './pages/ScanReview'

export default function App() {
  return (
    <BrowserRouter>
      <div className="mx-auto min-h-full max-w-[390px] bg-surface">
        <Routes>
          <Route path="/" element={<Welcome />} />
          <Route path="/onboarding" element={<Onboarding />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/filters" element={<Filters />} />
          <Route path="/product/:id" element={<ProductDetail />} />
          <Route path="/scan" element={<Scan />} />
          <Route path="/scan/review" element={<ScanReview />} />
        </Routes>
      </div>
    </BrowserRouter>
  )
}