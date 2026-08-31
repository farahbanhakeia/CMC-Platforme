import { useState } from "react";
import DepartementContext from "./DepartementContext";

export default function DepartementProvider({ children }) {
  const [departement, setDepartement] = useState(() => {
    try {
      const user = JSON.parse(localStorage.getItem("user") || "{}");
      // Un responsable reste toujours dans le département de son compte.
      if (user.role !== "admin" && user.departement) {
        return user.departement._id || user.departement;
      }
    } catch {
      // Le choix mémorisé reste disponible pour un administrateur.
    }

    return localStorage.getItem("departementId");
  });

  const changeDepartement = (id) => {
    setDepartement(id);
    localStorage.setItem("departementId", id);
  };

  return (
    <DepartementContext.Provider value={{ departement, changeDepartement }}>
      {children}
    </DepartementContext.Provider>
  );
}
