import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { DataProvider } from './data/store'
import { FilterProvider } from './filters'
import Layout from './Layout'
import Overview from './pages/Overview'
import Reset from './pages/Reset'
import Retention from './pages/Retention'
import Recruitment from './pages/Recruitment'
import Absence from './pages/Absence'
import Pay from './pages/Pay'
import Engagement from './pages/Engagement'
import Plan from './pages/Plan'
import Method from './pages/Method'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <DataProvider>
        <FilterProvider>
          <Routes>
            <Route element={<Layout />}>
              <Route path="/" element={<Overview />} />
              <Route path="/reset" element={<Reset />} />
              <Route path="/retention" element={<Retention />} />
              <Route path="/recruitment" element={<Recruitment />} />
              <Route path="/absence" element={<Absence />} />
              <Route path="/pay" element={<Pay />} />
              <Route path="/engagement" element={<Engagement />} />
              <Route path="/plan" element={<Plan />} />
              <Route path="/method" element={<Method />} />
            </Route>
          </Routes>
        </FilterProvider>
      </DataProvider>
    </BrowserRouter>
  </React.StrictMode>,
)
