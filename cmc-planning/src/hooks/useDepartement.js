import { useContext } from "react";
import DepartementContext from "../context/DepartementContext";

export function useDepartement() {
  return useContext(DepartementContext);
}