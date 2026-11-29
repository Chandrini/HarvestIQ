import { BrowserRouter, Routes, Route } from "react-router-dom";
import Market from "./pages/Market";
import Dashboard from "./pages/Dashboard";
import Chat from "./pages/Chat";
import Weather from "./pages/Weather";
import DiseaseDetection from "./pages/DiseaseDetection";


function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/chat" element={<Chat />} />
        <Route path="/wether" element={<Weather />} />
  <Route path="/disease" element={<DiseaseDetection />} />
       
        <Route path="/market" element={<Market />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;