import { useEffect, useState } from "react";
import api from "../api/axios";
import { useNavigate } from "react-router-dom";

export default function Users() {
  const [users, setUsers] = useState([]);
  const navigate = useNavigate();

  const loadUsers = async () => {
    try {
      const res = await api.get("/users");
      setUsers(res.data);
    } catch (err) {
      console.log(err);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const remove = async (id) => {
    if (!window.confirm("Supprimer cet utilisateur ?")) return;

    await api.delete(`/users/${id}`);
    loadUsers();
  };

  const edit = (user) => {
    const nom = prompt("Nom", user.nom);
    const email = prompt("Email", user.email);
    const role = prompt("Role (user/admin)", user.role);

    api.put(`/users/${user._id}`, {
      nom,
      email,
      role,
      departement: user.departement?._id
    }).then(loadUsers);
  };

  return (
    <div className="container mt-4">

      {/* HEADER */}
      <div className="d-flex justify-content-between mb-3">
        <h2>Gestion des utilisateurs</h2>

        <button
          className="btn btn-success"
          onClick={() => navigate("/register")}
        >
          + Nouveau utilisateur
        </button>
      </div>

      {/* TABLE */}
      <table className="table table-bordered">
        <thead>
          <tr>
            <th>Nom</th>
            <th>Email</th>
            <th>Role</th>
            <th>Département</th>
            <th>Actions</th>
          </tr>
        </thead>

        <tbody>
          {users.map((u) => (
            <tr key={u._id}>
              <td>{u.nom}</td>
              <td>{u.email}</td>
              <td>{u.role}</td>
              <td>{u.departement?.nom || "—"}</td>

              <td className="d-flex gap-2">
                <button
                  className="btn btn-warning btn-sm"
                  onClick={() => edit(u)}
                >
                  Modifier
                </button>

                <button
                  className="btn btn-danger btn-sm"
                  onClick={() => remove(u._id)}
                >
                  Supprimer
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

    </div>
  );
}