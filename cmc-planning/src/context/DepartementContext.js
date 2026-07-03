import { createContext, useContext } from "react";

const DepartementContext = createContext(null);

export const useDepartement = () => {
  return useContext(DepartementContext);
};

export default DepartementContext;