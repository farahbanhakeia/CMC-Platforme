import { Navigate } from "react-router-dom";

export default function AdminRoute({ children }) {
  const user = JSON.parse(localStorage.getItem("user"));

  // ❌ pas connecté
  if (!user) {
    return <Navigate to="/login" />;
  }

  // ❌ pas admin
  if (user.role !== "admin") {
    return <Navigate to="/Error" />;
  }

  // ✅ admin OK
  return children;
}