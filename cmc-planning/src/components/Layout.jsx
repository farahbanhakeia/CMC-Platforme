import Sidebar from "./Sidebar";
import Navbar from "./Navbar";
import { Outlet } from "react-router-dom";

export default function Layout() {
  const token = localStorage.getItem("token");

  if (!token) {
    return <Outlet />;
  }

  return (
    <div className="d-flex min-vh-100 bg-light">

      {/* SIDEBAR */}
      <Sidebar />

      {/* MAIN AREA */}
      <div className="flex-grow-1 d-flex flex-column">

        {/* NAVBAR */}
        <Navbar />

        {/* CONTENT */}
        <main className="flex-grow-1 p-4">
          <div className="container-fluid">
            <Outlet />
          </div>
        </main>

      </div>
    </div>
  );
}