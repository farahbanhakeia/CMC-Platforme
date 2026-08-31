import { Routes, Route } from "react-router-dom";

// PAGES
import Home from "./pages/Home";
import Error from "./pages/Error";
import Login from "./pages/Login";
import Register from "./pages/Register";

import Dashboard from "./pages/Dashboard";
import Profile from "./pages/Profile";
import Users from "./pages/Users";
import SelectDepartement from "./pages/SelectDepartement";


// CORE
import Formateurs from "./pages/Formateurs";
import Salles from "./pages/Salles";
import Groupes from "./pages/Groupes";
import Modules from "./pages/Modules";
import Affectations from "./pages/Affectations";
import Filieres from "./pages/Filieres";
import Seances from "./pages/Seances";
import Reservations from "./pages/Reservations";
import Disponibilites from "./pages/Disponibilites";
import DisponibiliteSalles from "./pages/DisponibiliteSalles";


// PLANNING
import PlanningPage from "./pages/Planning/PlanningPage";
import PlanningArchivesPage from "./pages/Planning/PlanningArchivesPage";
import ActivePlanningsPage from "./pages/Planning/ActivePlanningsPage";


// GUARDS
import ProtectedRoute from "./routes/ProtectedRoute";
import AdminRoute from "./routes/AdminRoute";


// LAYOUT
import Layout from "./components/Layout";



export default function AppRoutes() {


return (

<Routes>


{/* ================= PUBLIC ================= */}

<Route path="/" element={<Home />} />

<Route path="/login" element={<Login />} />

<Route path="/register" element={<Register />} />





{/* ================= PROTECTED ================= */}


<Route

element={

<ProtectedRoute>

<Layout />

</ProtectedRoute>

}

>


<Route 
path="/dashboard" 
element={<Dashboard />} 
/>


<Route 
path="/profile" 
element={<Profile />} 
/>





{/* PLANNING */}

<Route

path="/planning"

element={

<PlanningPage/>

}

/>



<Route

path="/planning/archives"

element={

<PlanningArchivesPage/>

}

/>

<Route path="/plannings-actifs" element={<ActivePlanningsPage/>} />





{/* CORE */}


<Route path="/formateurs" element={<Formateurs />} />

<Route path="/salles" element={<Salles />} />

<Route path="/groupes" element={<Groupes />} />

<Route path="/modules" element={<Modules />} />

<Route path="/affectations" element={<Affectations />} />

<Route path="/filieres" element={<Filieres />} />

<Route path="/seances" element={<Seances />} />

<Route path="/reservations" element={<Reservations />} />

<Route path="/disponibilites" element={<Disponibilites />} />

<Route path="/disponibilites-salles" element={<DisponibiliteSalles />} />





{/* ADMIN */}


<Route

path="/users"

element={

<AdminRoute>

<Users />

</AdminRoute>

}

/>



<Route

path="/departement"

element={

<AdminRoute>

<SelectDepartement />

</AdminRoute>

}

/>



</Route>





{/* ERROR */}

<Route

path="*"

element={<Error />}

/>



</Routes>

);

}
