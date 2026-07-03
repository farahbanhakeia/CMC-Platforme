import { useEffect, useMemo, useState } from "react";
import api from "../api/axios";

export default function Formateurs() {
  const [data, setData] = useState([]);
  const [modules, setModules] = useState([]);
  const [groupes, setGroupes] = useState([]);
  const [departements, setDepartements] = useState([]);

  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState(null);

  const [originalModules, setOriginalModules] = useState([]);
  const [selectedGroupModules, setSelectedGroupModules] = useState([]);

  // ================= ADMIN / DEPARTEMENT
  // Lazy init: calculé une seule fois, pas de useMemo à préserver par le compilateur
  const [user] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user")) || {};
    } catch {
      return {};
    }
  });

  const isAdmin = user?.role === "admin";

  // "" = Tous les départements (uniquement pour admin)
  const [selectedDepartement, setSelectedDepartement] = useState("");

  const [form, setForm] = useState({
    matricule: "",
    nom_formateur: "",
    prenom_formateur: "",
    type_contrat: "",
    polyvalent: false,
    nbr_houre: "",
    modules: [],
    groupes: []
  });

  // ================= HEADERS HELPER
  const getHeaders = (depId = selectedDepartement) => {
    if (isAdmin && depId) {
      return { headers: { "x-departement-id": depId } };
    }
    return {};
  };

  // ================= LOAD DATA
  const loadFormateurs = async (depId = selectedDepartement) => {
    try {
      setLoading(true);
      const res = await api.get("/formateurs", getHeaders(depId));
      setData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // ================= INITIAL LOAD (mount only)
  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        setLoading(true);

        const requests = [
          api.get("/formateurs", getHeaders("")),
          api.get("/modules"),
          api.get("/groupes")
        ];

        if (isAdmin) {
          requests.push(api.get("/departements"));
        }

        const results = await Promise.all(requests);

        if (!mounted) return;

        setData(results[0].data);
        setModules(results[1].data);
        setGroupes(results[2].data);

        if (isAdmin) {
          setDepartements(results[3].data);
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ================= CHANGEMENT DE DÉPARTEMENT
  // Déclenché directement par l'événement (pas par un effet qui observe le state),
  // ce qui évite le setState en cascade dans un useEffect.
  const handleDepartementChange = (e) => {
    const depId = e.target.value;
    setSelectedDepartement(depId);
    loadFormateurs(depId);
  };

  // ================= RESET
  const resetForm = () => {
    setForm({
      matricule: "",
      nom_formateur: "",
      prenom_formateur: "",
      type_contrat: "",
      polyvalent: false,
      nbr_houre: "",
      modules: [],
      groupes: []
    });

    setEditingId(null);
    setOriginalModules([]);
    setSelectedGroupModules([]);
  };

  // ================= VALIDATION
  const validate = () => {
    if (!form.matricule.trim()) return "Matricule requis";
    if (!form.nom_formateur.trim()) return "Nom requis";
    if (!form.prenom_formateur.trim()) return "Prénom requis";
    if (!form.type_contrat.trim()) return "Type de contrat requis";
    if (!form.nbr_houre) return "Nombre d'heures requis";
    if (form.modules.length === 0) return "Sélectionne au moins un module";
    if (form.groupes.length === 0) return "Sélectionne un groupe";
    return null;
  };

  // ================= GROUP SELECT
  const handleSelectGroup = (groupId) => {
    const group = groupes.find(g => g._id === groupId);
    if (!group) return;

    const groupModules =
      group.modules?.map(m => m.module_id || m._id) || [];

    setSelectedGroupModules(groupModules);

    setForm(prev => ({
      ...prev,
      groupes: [groupId],
      modules: groupModules
    }));
  };

  // ================= SUBMIT
  const handleSubmit = async () => {
    const error = validate();
    if (error) return alert(error);

    try {
      const payload = {
        ...form,

        modules: form.modules.map(id => {
          const m = modules.find(x => x._id === id);
          return {
            module_id: id,
            module_nom: m?.nom || "",
            module_abbr: m?.abbreviation || ""
          };
        }),

        groupes: form.groupes.map(id => {
          const g = groupes.find(x => x._id === id);
          return {
            groupe_id: id,
            groupe_nom: g?.nom_groupe || ""
          };
        })
      };

      if (editingId) {
        const res = await api.put(
          `/formateurs/${editingId}`,
          payload,
          getHeaders()
        );
        setData(prev => prev.map(f => f._id === editingId ? res.data : f));
      } else {
        const res = await api.post("/formateurs", payload, getHeaders());
        setData(prev => [res.data, ...prev]);
      }

      resetForm();
    } catch (err) {
      console.error(err);
    }
  };

  // ================= DELETE
  const handleDelete = async (id) => {
    if (!window.confirm("Supprimer ce formateur ?")) return;

    try {
      await api.delete(`/formateurs/${id}`, getHeaders());
      setData(prev => prev.filter(f => f._id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  // ================= EDIT (🔥 FIX TOTAL)
  const handleEdit = (f) => {

    // 1. modules
    const modIds = (f.modules || [])
      .map(m => m.module_id || m._id)
      .filter(Boolean);

    // 2. groupe
    const groupId =
      f.groupes?.[0]?.groupe_id || f.groupes?.[0]?._id;

    setOriginalModules(modIds);
    setSelectedGroupModules(modIds);

    setForm({
      matricule: f.matricule || "",
      nom_formateur: f.nom_formateur || "",
      prenom_formateur: f.prenom_formateur || "",
      type_contrat: f.type_contrat || "",
      polyvalent: f.polyvalent || false,
      nbr_houre: f.nbr_houre || "",
      modules: modIds,
      groupes: f.groupes?.map(g => g.groupe_id || g._id) || []
    });

    setEditingId(f._id);

    // 🔥 IMPORTANT: après state clean
    if (groupId) {
      setTimeout(() => {
        handleSelectGroup(groupId);
      }, 0);
    }
  };

  // ================= TOGGLE MODULE
  const toggleModule = (id) => {
    setForm(prev => ({
      ...prev,
      modules: prev.modules.includes(id)
        ? prev.modules.filter(m => m !== id)
        : [...prev.modules, id]
    }));
  };

  // ================= FILTER
  const filteredData = useMemo(() => {
    return data.filter(f =>
      `${f.nom_formateur} ${f.prenom_formateur} ${f.matricule}`
        .toLowerCase()
        .includes(search.toLowerCase())
    );
  }, [data, search]);

  // ================= MODULES FILTER
  const modulesToDisplay = selectedGroupModules.length
    ? modules.filter(m => selectedGroupModules.includes(m._id))
    : modules;

  return (
    <div className="container mt-4">

      <h3>👨‍🏫 Formateurs</h3>

      {/* SÉLECTEUR DE DÉPARTEMENT (admin uniquement) */}
      {isAdmin && (
        <select
          className="form-select mb-3"
          value={selectedDepartement}
          onChange={handleDepartementChange}
        >
          <option value="">Tous les départements</option>
          {departements.map(d => (
            <option key={d._id} value={d._id}>
              {d.nom}
            </option>
          ))}
        </select>
      )}

      <input
        className="form-control mb-3"
        placeholder="Rechercher..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {/* FORM */}
      <div className="card p-3 mb-4">

        <div className="row g-2">

          <input className="form-control col"
            placeholder="Matricule"
            value={form.matricule}
            onChange={(e) => setForm({ ...form, matricule: e.target.value })}
          />

          <input className="form-control col"
            placeholder="Nom"
            value={form.nom_formateur}
            onChange={(e) => setForm({ ...form, nom_formateur: e.target.value })}
          />

          <input className="form-control col"
            placeholder="Prénom"
            value={form.prenom_formateur}
            onChange={(e) => setForm({ ...form, prenom_formateur: e.target.value })}
          />

          <input className="form-control col"
            placeholder="Contrat"
            value={form.type_contrat}
            onChange={(e) => setForm({ ...form, type_contrat: e.target.value })}
          />

          <input className="form-control col"
            type="number"
            placeholder="Heures"
            value={form.nbr_houre}
            onChange={(e) => setForm({ ...form, nbr_houre: e.target.value })}
          />

          <button
            className={`btn col ${editingId ? "btn-warning" : "btn-primary"}`}
            onClick={handleSubmit}
          >
            {editingId ? "Modifier" : "Ajouter"}
          </button>

          {editingId && (
            <button className="btn btn-secondary col" onClick={resetForm}>
              Annuler
            </button>
          )}
        </div>

        {/* GROUPES */}
        <div className="mt-3">
          <h6>Groupes</h6>
          <div className="d-flex flex-wrap gap-2">

            {groupes.map(g => (
              <span
                key={g._id}
                onClick={() => handleSelectGroup(g._id)}
                className={`badge ${
                  form.groupes.includes(g._id)
                    ? "bg-success"
                    : "bg-light text-dark"
                }`}
                style={{ cursor: "pointer" }}
              >
                {g.nom_groupe}
              </span>
            ))}

          </div>
        </div>

        {/* MODULES */}
        <div className="mt-3">
          <h6>Modules (selon groupe)</h6>
          <div className="d-flex flex-wrap gap-2">

            {modulesToDisplay.map(m => {
              const isSelected = form.modules.includes(m._id);
              const isOriginal = originalModules.includes(m._id);

              let color = "bg-light text-dark";

              if (isSelected && isOriginal) color = "bg-secondary text-white";
              else if (isSelected) color = "bg-primary text-white";

              return (
                <span
                  key={m._id}
                  onClick={() => toggleModule(m._id)}
                  className={`badge ${color}`}
                  style={{ cursor: "pointer" }}
                >
                  {m.nom} ({m.abbreviation})
                </span>
              );
            })}

          </div>
        </div>

      </div>

      {/* LIST */}
      {loading ? (
        <p>⏳ Chargement...</p>
      ) : (
        filteredData.map(f => (
          <div key={f._id} className="card p-3 mb-2">

            <strong>
              {f.matricule} - {f.nom_formateur} {f.prenom_formateur}
            </strong>

            {isAdmin && (
              <div className="mt-1">
                🏢 Département:{" "}
                <span className="badge bg-dark">
                  {f.departement?.nom || "—"}
                </span>
              </div>
            )}

            <div className="mt-2">
              📦 Modules:{" "}
              {(f.modules || []).map((m, i) => (
                <span key={i} className="badge bg-primary me-1">
                  {m.module_nom}
                </span>
              ))}
            </div>

            <div className="mt-2">
              👥 Groupes:{" "}
              {(f.groupes || []).map((g, i) => (
                <span key={i} className="badge bg-success me-1">
                  {g.groupe_nom}
                </span>
              ))}
            </div>

            <div className="mt-2 d-flex gap-2">
              <button className="btn btn-warning btn-sm" onClick={() => handleEdit(f)}>
                Edit
              </button>

              <button className="btn btn-danger btn-sm" onClick={() => handleDelete(f._id)}>
                Delete
              </button>
            </div>

          </div>
        ))
      )}

    </div>
  );
}
