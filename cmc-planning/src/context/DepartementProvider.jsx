import { useState } from "react";
import DepartementContext from "./DepartementContext";

export default function DepartementProvider({ children }) {
  const [departement, setDepartement] = useState(
    localStorage.getItem("departementId")
  );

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