import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import Shell from "./components/ui/Shell";
import Dashboard from "./pages/Dashboard";
import Assistant from "./pages/Assistant";
import DiseaseDetection from "./pages/DiseaseDetection";
import Market from "./pages/Market";
import Weather from "./pages/Weather";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/wether" element={<Navigate to="/weather" replace />} />
        <Route element={<Shell />}>
          <Route path="/" element={<Assistant />} />
          <Route path="/today" element={<Dashboard />} />
          <Route path="/market" element={<Market />} />
          <Route path="/disease" element={<DiseaseDetection />} />
          <Route path="/weather" element={<Weather />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
