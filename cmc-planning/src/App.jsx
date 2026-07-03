import { BrowserRouter } from "react-router-dom";
import AppRoutes from "./routes"; // car ton fichier s'appelle routes.jsx
export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}