import { BrowserRouter as Router, Routes, Route } from "react-router-dom"
import Layout from "@/components/Layout"
import Dashboard from "@/pages/Dashboard"
import KeyboardList from "@/pages/KeyboardList"
import KeyboardForm from "@/pages/KeyboardForm"
import KeyboardDetail from "@/pages/KeyboardDetail"
import SoundLibrary from "@/pages/SoundLibrary"
import ChangeRecords from "@/pages/ChangeRecords"

export default function App() {
  return (
    <Router>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/keyboards" element={<KeyboardList />} />
          <Route path="/keyboards/new" element={<KeyboardForm />} />
          <Route path="/keyboards/:id/edit" element={<KeyboardForm />} />
          <Route path="/keyboards/:id" element={<KeyboardDetail />} />
          <Route path="/sound-library" element={<SoundLibrary />} />
          <Route path="/change-records" element={<ChangeRecords />} />
        </Route>
      </Routes>
    </Router>
  )
}
