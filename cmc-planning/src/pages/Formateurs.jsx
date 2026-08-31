import { useEffect, useMemo, useState } from "react";
import api from "../api/axios";

export default function Formateurs() {
  // =====================================================
  // DONNEES
  // =====================================================

  const [data, setData] = useState([]);
  const [allFormateurs, setAllFormateurs] = useState([]);
  const [modules, setModules] = useState([]);
  const [groupes, setGroupes] = useState([]);
  const [departements, setDepartements] = useState([]);

  // =====================================================
  // ETAT
  // =====================================================

  const [loading, setLoading] = useState(false);
  const [loadingDependencies, setLoadingDependencies] =
    useState(false);

  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState(null);

  const [selectedDepartement, setSelectedDepartement] =
    useState("");

  const [originalModules, setOriginalModules] =
    useState([]);

  // =====================================================
  // UTILISATEUR CONNECTE
  // =====================================================

  const [user] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem("user")
      ) || {};
    } catch {
      return {};
    }
  });

  const isAdmin = user?.role === "admin";

  // =====================================================
  // FORMULAIRE
  // =====================================================

  const [form, setForm] = useState({
    matricule: "",
    nom_formateur: "",
    prenom_formateur: "",
    type_contrat: "",
    nbr_houre: "",

    // Mutualisation
    polyvalent: false,
    departementsAccess: [],

    // Affectations pédagogiques
    groupes: [],
    modules: []
  });

  // =====================================================
  // HEADERS
  // =====================================================

  const getHeaders = (
    depId = selectedDepartement
  ) => {
    if (isAdmin && depId) {
      return {
        headers: {
          "x-departement-id": depId
        }
      };
    }

    return {};
  };

  // =====================================================
  // HELPERS
  // =====================================================

  const getId = (value) => {
    if (!value) return null;

    if (typeof value === "string") {
      return value;
    }

    if (value._id) {
      return value._id.toString();
    }

    return null;
  };

  const getDepartementId = (item) => {
    if (!item) return null;

    return (
      getId(item.departement) ||
      getId(item.departement_id) ||
      getId(item.department) ||
      null
    );
  };

  const getGroupModuleIds = (group) => {
  if (!group || !Array.isArray(group.modules)) {
    return [];
  }

  return group.modules
    .map((m) => {
      // MongoDB retourne directement ObjectId
      if (
        typeof m === "string"
      ) {
        return m;
      }

      if (
        m &&
        typeof m === "object"
      ) {
        // ObjectId MongoDB
        if (m.toString) {
          const value =
            m.toString();

          if (
            value !== "[object Object]"
          ) {
            return value;
          }
        }

        // Compatibilité si un jour
        // le backend retourne un objet
        return (
          getId(m.module_id) ||
          getId(m.module) ||
          getId(m._id) ||
          getId(m.id)
        );
      }

      return null;
    })
    .filter(Boolean);
};

  const getFormateurGroupIds = (formateur) =>
    (formateur?.groupes || [])
      .map((groupe) =>
        getId(
          groupe?.groupe_id ||
          groupe?._id ||
          groupe?.groupe
        )
      )
      .filter(Boolean);

  // =====================================================
  // CHARGER LES FORMATEURS
  // =====================================================

  const loadFormateurs = async (
    depId = selectedDepartement
  ) => {
    try {
      setLoading(true);

      const res = await api.get(
        "/formateurs",
        getHeaders(depId)
      );

      setData(
        Array.isArray(res.data)
          ? res.data
          : []
      );
    } catch (err) {
      console.error(
        "Erreur chargement formateurs :",
        err
      );
    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // CHARGER TOUS LES FORMATEURS
  //
  // Utilisé uniquement pour déterminer quels modules
  // sont déjà attribués.
  //
  // IMPORTANT :
  // pour un admin, on demande la liste globale.
  // =====================================================

  const loadAllFormateurs = async () => {
    if (!isAdmin) {
      return;
    }

    try {
      const res = await api.get(
        "/formateurs"
      );

      setAllFormateurs(
        Array.isArray(res.data)
          ? res.data
          : []
      );
    } catch (err) {
      console.error(
        "Erreur chargement global formateurs :",
        err
      );
    }
  };

  // =====================================================
  // CHARGEMENT INITIAL
  // =====================================================

  useEffect(() => {
    let mounted = true;

    const loadInitialData = async () => {
      try {
        setLoadingDependencies(true);

        const requests = [
          api.get(
            "/formateurs",
            getHeaders("")
          ),

          api.get("/modules"),

          api.get("/groupes")
        ];

        if (isAdmin) {
          requests.push(
            api.get("/departements")
          );

          requests.push(
            api.get("/formateurs")
          );
        }

        const results =
          await Promise.all(requests);

        if (!mounted) return;

        setData(
          Array.isArray(results[0].data)
            ? results[0].data
            : []
        );

        setModules(
          Array.isArray(results[1].data)
            ? results[1].data
            : []
        );

        setGroupes(
          Array.isArray(results[2].data)
            ? results[2].data
            : []
        );

        if (isAdmin) {
          setDepartements(
            Array.isArray(results[3].data)
              ? results[3].data
              : []
          );

          setAllFormateurs(
            Array.isArray(results[4].data)
              ? results[4].data
              : []
          );
        }
      } catch (err) {
        console.error(
          "Erreur chargement données :",
          err
        );
      } finally {
        if (mounted) {
          setLoadingDependencies(false);
        }
      }
    };

    loadInitialData();

    return () => {
      mounted = false;
    };

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // =====================================================
  // CHANGEMENT DEPARTEMENT PRINCIPAL
  //
  // Utilisé surtout pour les formateurs classiques.
  // =====================================================

  const handleDepartementChange = (e) => {
    const depId = e.target.value;

    setSelectedDepartement(depId);

    loadFormateurs(depId);
  };

  // =====================================================
  // RESET
  // =====================================================

  const resetForm = () => {
    setForm({
      matricule: "",
      nom_formateur: "",
      prenom_formateur: "",
      type_contrat: "",
      nbr_houre: "",

      polyvalent: false,
      departementsAccess: [],

      groupes: [],
      modules: []
    });

    setEditingId(null);
    setOriginalModules([]);
  };

  // =====================================================
  // DEPARTEMENTS ACCESSIBLES
  // =====================================================

  const toggleDepartementAccess = (
    departementId
  ) => {
    setForm((prev) => {
      const exists =
        prev.departementsAccess.includes(
          departementId
        );

      const newDepartments = exists
        ? prev.departementsAccess.filter(
            (id) =>
              id !== departementId
          )
        : [
            ...prev.departementsAccess,
            departementId
          ];

      /*
       * Lorsque les départements changent,
       * on recalcule les groupes et modules.
       *
       * Les sélections existantes qui ne sont plus
       * dans les départements autorisés seront
       * supprimées plus bas via les useMemo.
       */

      return {
        ...prev,
        departementsAccess:
          newDepartments
      };
    });
  };

  // =====================================================
  // GROUPES DISPONIBLES
  //
  // CAS 1 :
  // formateur mutualisé :
  //   groupes des départements sélectionnés.
  //
  // CAS 2 :
  // formateur classique :
  //   groupes du département sélectionné.
  //
  // CAS 3 :
  // utilisateur normal :
  //   groupes déjà retournés par le backend.
  // =====================================================

  const availableGroups = useMemo(() => {
    if (!groupes.length) {
      return [];
    }

    // ---------------------------------------------------
    // ADMIN + MUTUALISE
    // ---------------------------------------------------

    if (
      isAdmin &&
      form.polyvalent
    ) {
      const allowedDepartments =
        form.departementsAccess;

      if (
        allowedDepartments.length === 0
      ) {
        return [];
      }

      return groupes.filter((g) => {
        const depId =
          getDepartementId(g);

        return (
          depId &&
          allowedDepartments.includes(
            depId
          )
        );
      });
    }

    // ---------------------------------------------------
    // ADMIN + CLASSIQUE
    // ---------------------------------------------------

    if (
      isAdmin &&
      !form.polyvalent
    ) {
      if (!selectedDepartement) {
        return [];
      }

      return groupes.filter((g) => {
        const depId =
          getDepartementId(g);

        return (
          depId ===
          selectedDepartement
        );
      });
    }

    // ---------------------------------------------------
    // UTILISATEUR NORMAL
    //
    // Le backend doit déjà filtrer les groupes.
    // ---------------------------------------------------

    return groupes;
  }, [
    groupes,
    form.polyvalent,
    form.departementsAccess,
    selectedDepartement,
    isAdmin
  ]);

  // =====================================================
  // MODULES DES GROUPES SELECTIONNES
  //
  // On récupère uniquement les modules réellement
  // liés aux groupes sélectionnés.
  // =====================================================

  const modulesFromSelectedGroups =
    useMemo(() => {
      if (
        form.groupes.length === 0
      ) {
        return [];
      }

      const selectedGroups =
        availableGroups.filter(
          (g) =>
            form.groupes.includes(
              getId(g)
            )
        );

      const moduleIds = new Set();

      selectedGroups.forEach(
        (group) => {
          getGroupModuleIds(group)
            .forEach((moduleId) => {
              moduleIds.add(moduleId);
            });
        }
      );

      return modules.filter((module) =>
        moduleIds.has(
          getId(module)
        )
      );
    }, [
      form.groupes,
      availableGroups,
      modules
    ]);

  // =====================================================
  // MODULES DEJA AFFECTES
  //
  // IMPORTANT :
  //
  // Un module déjà affecté à un AUTRE formateur dans
  // l'un des groupes sélectionnés ne doit pas être proposé.
  //
  // Pour une modification :
  // les modules du formateur actuel restent disponibles.
  // =====================================================

  const assignedModuleIds =
    useMemo(() => {
      const ids = new Set();

      const source =
        isAdmin
          ? allFormateurs
          : data;

      source.forEach(
        (formateur) => {
          const formateurId =
            getId(formateur);

          /*
           * En modification, on ignore le formateur
           * que nous sommes en train de modifier.
           */
          if (
            editingId &&
            formateurId ===
              editingId
          ) {
            return;
          }

          /*
           * Les anciennes données enregistrent les groupes
           * et les modules dans deux tableaux distincts. Il
           * ne faut donc pas bloquer un module d'APL4 parce
           * qu'il est utilisé par un formateur d'APL1.
           */
          const sharesSelectedGroup =
            getFormateurGroupIds(formateur)
              .some((groupId) =>
                form.groupes.includes(groupId)
              );

          if (!sharesSelectedGroup) {
            return;
          }

          (
            formateur.modules ||
            []
          ).forEach((module) => {
            const moduleId =
              getId(
                module?.module_id ||
                module?._id ||
                module?.module
              );

            if (moduleId) {
              ids.add(moduleId);
            }
          });
        }
      );

      return ids;
    }, [
      allFormateurs,
      data,
      editingId,
      isAdmin,
      form.groupes
    ]);

  // =====================================================
  // MODULES DISPONIBLES POUR LE FORMULAIRE
  //
  // REGLE :
  //
  // modules des groupes sélectionnés
  // +
  // modules non encore affectés
  //
  // +
  // modules déjà affectés au formateur actuel
  // lorsqu'on modifie.
  // =====================================================

  const availableModules =
    useMemo(() => {
      return modulesFromSelectedGroups.filter(
        (module) => {
          const moduleId =
            getId(module);

          if (!moduleId) {
            return false;
          }

          /*
           * Module déjà utilisé par un autre formateur :
           * on le cache.
           */
          if (
            assignedModuleIds.has(
              moduleId
            )
          ) {
            return false;
          }

          return true;
        }
      );
    }, [
      modulesFromSelectedGroups,
      assignedModuleIds
    ]);

  // =====================================================
  // SELECTION GROUPE
  //
  // On autorise plusieurs groupes.
  //
  // Chaque groupe peut appartenir à un département
  // différent si le formateur est mutualisé.
  // =====================================================

  const toggleGroup = (groupId) => {
    setForm((prev) => {
      const exists =
        prev.groupes.includes(
          groupId
        );

      const newGroups = exists
        ? prev.groupes.filter(
            (id) =>
              id !== groupId
          )
        : [
            ...prev.groupes,
            groupId
          ];

      return {
        ...prev,
        groupes: newGroups
      };
    });
  };

  // =====================================================
  // SELECTION MODULE
  // =====================================================

  const toggleModule = (
    moduleId
  ) => {
    setForm((prev) => {
      const exists =
        prev.modules.includes(
          moduleId
        );

      return {
        ...prev,

        modules: exists
          ? prev.modules.filter(
              (id) =>
                id !== moduleId
            )
          : [
              ...prev.modules,
              moduleId
            ]
      };
    });
  };

  // =====================================================
  // NETTOYAGE AUTOMATIQUE
  //
  // Lorsque l'utilisateur retire un département,
  // les groupes correspondants doivent disparaître.
  //
  // Ensuite les modules correspondants disparaissent
  // également.
  // =====================================================

  useEffect(() => {
    setForm((prev) => {
      const validGroupIds =
        new Set(
          availableGroups.map(
            (g) =>
              getId(g)
          )
        );

      const cleanedGroups =
        prev.groupes.filter(
          (id) =>
            validGroupIds.has(id)
        );

      if (
        cleanedGroups.length !==
        prev.groupes.length
      ) {
        return {
          ...prev,
          groupes:
            cleanedGroups
        };
      }

      return prev;
    });
  }, [availableGroups]);

  // =====================================================
  // NETTOYAGE MODULES
  //
  // Dès qu'un groupe est retiré,
  // les modules qui ne correspondent plus aux groupes
  // disparaissent de la sélection.
  // =====================================================

  useEffect(() => {
    setForm((prev) => {
      const validModuleIds =
        new Set(
          availableModules.map(
            (m) =>
              getId(m)
          )
        );

      /*
       * On conserve néanmoins les modules originaux
       * du formateur lorsqu'on est en modification.
       */
      const validOriginalIds =
        new Set(
          originalModules
        );

      const cleanedModules =
        prev.modules.filter(
          (id) =>
            validModuleIds.has(id) ||
            validOriginalIds.has(id)
        );

      if (
        cleanedModules.length !==
        prev.modules.length
      ) {
        return {
          ...prev,
          modules:
            cleanedModules
        };
      }

      return prev;
    });
  }, [
    availableModules,
    originalModules
  ]);

  // =====================================================
  // VALIDATION
  // =====================================================

  const validate = () => {
    if (
      !form.matricule.trim()
    ) {
      return "Matricule requis.";
    }

    if (
      !form.nom_formateur.trim()
    ) {
      return "Nom requis.";
    }

    if (
      !form.prenom_formateur.trim()
    ) {
      return "Prénom requis.";
    }

    if (
      !form.type_contrat.trim()
    ) {
      return "Type de contrat requis.";
    }

    if (!form.nbr_houre) {
      return "Nombre d'heures requis.";
    }

    // ---------------------------------------------------
    // MUTUALISE
    // ---------------------------------------------------

    if (
      isAdmin &&
      form.polyvalent
    ) {
      if (
        form.departementsAccess
          .length === 0
      ) {
        return (
          "Sélectionnez au moins un département accessible."
        );
      }

      if (
        form.groupes.length === 0
      ) {
        return (
          "Sélectionnez au moins un groupe."
        );
      }

      if (
        form.modules.length === 0
      ) {
        return (
          "Aucun module disponible n'a été sélectionné."
        );
      }
    }

    // ---------------------------------------------------
    // ADMIN CLASSIQUE
    // ---------------------------------------------------

    if (
      isAdmin &&
      !form.polyvalent
    ) {
      if (
        !selectedDepartement
      ) {
        return (
          "Sélectionnez un département."
        );
      }

      if (
        form.groupes.length === 0
      ) {
        return (
          "Sélectionnez au moins un groupe."
        );
      }

      if (
        form.modules.length === 0
      ) {
        return (
          "Sélectionnez au moins un module."
        );
      }
    }

    // ---------------------------------------------------
    // UTILISATEUR NORMAL
    // ---------------------------------------------------

    if (
      !isAdmin &&
      form.groupes.length === 0
    ) {
      return (
        "Sélectionnez au moins un groupe."
      );
    }

    if (
      form.modules.length === 0
    ) {
      return (
        "Sélectionnez au moins un module."
      );
    }

    return null;
  };

  // =====================================================
  // SUBMIT
  // =====================================================

  const handleSubmit = async () => {
    const error =
      validate();

    if (error) {
      alert(error);
      return;
    }

    try {
      setLoading(true);

      // -------------------------------------------------
      // MODULES
      // -------------------------------------------------

      const modulesPayload =
        form.modules.map(
          (id) => {
            const module =
              modules.find(
                (m) =>
                  getId(m) === id
              );

            return {
              module_id: id,

              module_nom:
                module?.nom ||
                "",

              module_abbr:
                module?.abbreviation ||
                ""
            };
          }
        );

      // -------------------------------------------------
      // GROUPES
      // -------------------------------------------------

      const groupesPayload =
        form.groupes.map(
          (id) => {
            const group =
              groupes.find(
                (g) =>
                  getId(g) === id
              );

            return {
              groupe_id: id,

              groupe_nom:
                group?.nom_groupe ||
                ""
            };
          }
        );

      // -------------------------------------------------
      // PAYLOAD
      // -------------------------------------------------

      const payload = {
        matricule:
          form.matricule.trim(),

        nom_formateur:
          form.nom_formateur.trim(),

        prenom_formateur:
          form.prenom_formateur.trim(),

        type_contrat:
          form.type_contrat.trim(),

        nbr_houre:
          form.nbr_houre,

        modules:
          modulesPayload,

        groupes:
          groupesPayload
      };

      /*
       * Ces deux champs sont réservés à l'administrateur.
       * Leur absence est importante lors de la modification
       * par un utilisateur normal : le backend les refuse même
       * s'ils valent false ou [].
       */
      if (isAdmin) {
        payload.polyvalent = !!form.polyvalent;
        payload.departementsAccess = form.polyvalent
          ? form.departementsAccess
          : [];
      }

      // -------------------------------------------------
      // FORMATEUR CLASSIQUE ADMIN
      //
      // Le département principal reste celui sélectionné.
      // -------------------------------------------------

      if (
        isAdmin &&
        !form.polyvalent &&
        selectedDepartement
      ) {
        payload.departement =
          selectedDepartement;
      }

      // -------------------------------------------------
      // UTILISATEUR NORMAL
      //
      // Le backend doit déterminer le département
      // depuis req.user.
      //
      // On ne lui donne pas la possibilité de choisir.
      // -------------------------------------------------

      // -------------------------------------------------
      // UPDATE
      // -------------------------------------------------

      if (editingId) {
        const res =
          await api.put(
            `/formateurs/${editingId}`,
            payload,
            getHeaders()
          );

        setData((prev) =>
          prev.map((f) =>
            getId(f) === editingId
              ? res.data
              : f
          )
        );

        /*
         * Mettre à jour également la liste globale
         * utilisée pour les modules.
         */
        setAllFormateurs((prev) =>
          prev.map((f) =>
            getId(f) === editingId
              ? res.data
              : f
          )
        );
      }

      // -------------------------------------------------
      // CREATE
      // -------------------------------------------------

      else {
        const res =
          await api.post(
            "/formateurs",
            payload,
            getHeaders()
          );

        setData((prev) => [
          res.data,
          ...prev
        ]);

        setAllFormateurs((prev) => [
          res.data,
          ...prev
        ]);
      }

      resetForm();

      /*
       * Recharger pour garder une vue parfaitement
       * synchronisée avec la base.
       */
      await loadFormateurs(
        selectedDepartement
      );

      if (isAdmin) {
        await loadAllFormateurs();
      }
    } catch (err) {
      console.error(
        "Erreur sauvegarde formateur :",
        err
      );

      alert(
        err.response?.data?.message ||
        "Erreur lors de l'enregistrement du formateur."
      );
    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // DELETE
  // =====================================================

  const handleDelete = async (
    id
  ) => {
    if (
      !window.confirm(
        "Supprimer ce formateur ?"
      )
    ) {
      return;
    }

    try {
      setLoading(true);

      await api.delete(
        `/formateurs/${id}`,
        getHeaders()
      );

      setData((prev) =>
        prev.filter(
          (f) =>
            getId(f) !== id
        )
      );

      setAllFormateurs((prev) =>
        prev.filter(
          (f) =>
            getId(f) !== id
        )
      );
    } catch (err) {
      console.error(err);

      alert(
        err.response?.data?.message ||
        "Erreur lors de la suppression."
      );
    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // EDIT
  // =====================================================

  const handleEdit = (f) => {
    const modIds =
      (f.modules || [])
        .map(
          (m) =>
            getId(
              m?.module_id ||
              m?._id ||
              m?.module
            )
        )
        .filter(Boolean);

    const groupIds =
      (f.groupes || [])
        .map(
          (g) =>
            getId(
              g?.groupe_id ||
              g?._id ||
              g?.groupe
            )
        )
        .filter(Boolean);

    const accessIds =
      (f.departementsAccess || [])
        .map(
          (d) =>
            getId(d)
        )
        .filter(Boolean);

    setOriginalModules(
      modIds
    );

    setForm({
      matricule:
        f.matricule || "",

      nom_formateur:
        f.nom_formateur || "",

      prenom_formateur:
        f.prenom_formateur || "",

      type_contrat:
        f.type_contrat || "",

      nbr_houre:
        f.nbr_houre || "",

      polyvalent:
        isAdmin
          ? !!f.polyvalent
          : false,

      departementsAccess:
        isAdmin
          ? accessIds
          : [],

      groupes:
        groupIds,

      modules:
        modIds
    });

    setEditingId(
      getId(f)
    );

    // ---------------------------------------------------
    // DEPARTEMENT PRINCIPAL
    // ---------------------------------------------------

    if (
      isAdmin &&
      f.departement
    ) {
      const depId =
        getId(
          f.departement
        );

      setSelectedDepartement(
        depId || ""
      );
    }
  };

  // =====================================================
  // RECHERCHE
  // =====================================================

  const filteredData =
    useMemo(() => {
      const value =
        search
          .trim()
          .toLowerCase();

      if (!value) {
        return data;
      }

      return data.filter(
        (f) =>
          `${f.nom_formateur || ""} ${
            f.prenom_formateur || ""
          } ${
            f.matricule || ""
          }`
            .toLowerCase()
            .includes(value)
      );
    }, [
      data,
      search
    ]);

  // =====================================================
  // MODULES SELECTIONNES
  // =====================================================

  const selectedModules =
    useMemo(() => {
      return modules.filter(
        (m) =>
          form.modules.includes(
            getId(m)
          )
      );
    }, [
      modules,
      form.modules
    ]);

  // =====================================================
  // RENDER
  // =====================================================

  return (
    <div className="formateurs-page container mt-4">

      {/* =================================================
          HEADER
      ================================================= */}

      <div className="d-flex justify-content-between align-items-center mb-3">

        <div>
          <h3 className="formateurs-title mb-1">
            Formateurs
          </h3>

          <small className="text-muted">
            Gestion des formateurs et des affectations
            pédagogiques
          </small>
        </div>

      </div>


      {/* =================================================
          FILTRE DEPARTEMENT ADMIN
      ================================================= */}

      {isAdmin && (
        <div className="formateur-card mb-3">

          <label className="form-label fw-semibold">
            Département de gestion
          </label>

          <select
            className="form-select formateurs-select"
            value={
              selectedDepartement
            }
            onChange={
              handleDepartementChange
            }
          >

            <option value="">
              Tous les départements
            </option>

            {departements.map(
              (d) => (
                <option
                  key={d._id}
                  value={d._id}
                >
                  {d.nom}
                </option>
              )
            )}

          </select>

        </div>
      )}


      {/* =================================================
          RECHERCHE
      ================================================= */}

      <input
        className="form-control formateurs-search mb-3"
        placeholder="Rechercher un formateur..."
        value={search}
        onChange={(e) =>
          setSearch(
            e.target.value
          )
        }
      />


      {/* =================================================
          FORMULAIRE
      ================================================= */}

      <div className="formateur-card formateur-form mb-4">

        {/* =================================================
            INFORMATIONS GENERALES
        ================================================= */}

        <div className="mb-4">

          <h5 className="mb-3">
            Informations générales
          </h5>

          <div className="row g-3">

            <div className="col-md-4">
              <label className="form-label">
                Matricule
              </label>

              <input
                className="form-control"
                placeholder="Ex : F001"
                value={
                  form.matricule
                }
                onChange={(e) =>
                  setForm({
                    ...form,
                    matricule:
                      e.target.value
                  })
                }
              />
            </div>


            <div className="col-md-4">
              <label className="form-label">
                Nom
              </label>

              <input
                className="form-control"
                placeholder="Nom"
                value={
                  form.nom_formateur
                }
                onChange={(e) =>
                  setForm({
                    ...form,
                    nom_formateur:
                      e.target.value
                  })
                }
              />
            </div>


            <div className="col-md-4">
              <label className="form-label">
                Prénom
              </label>

              <input
                className="form-control"
                placeholder="Prénom"
                value={
                  form.prenom_formateur
                }
                onChange={(e) =>
                  setForm({
                    ...form,
                    prenom_formateur:
                      e.target.value
                  })
                }
              />
            </div>


            <div className="col-md-6">
              <label className="form-label">
                Type de contrat
              </label>

              <input
                className="form-control"
                placeholder="Ex : Contractuel"
                value={
                  form.type_contrat
                }
                onChange={(e) =>
                  setForm({
                    ...form,
                    type_contrat:
                      e.target.value
                  })
                }
              />
            </div>


            <div className="col-md-6">
              <label className="form-label">
                Nombre d'heures
              </label>

              <input
                className="form-control"
                type="number"
                min="0"
                placeholder="Ex : 120"
                value={
                  form.nbr_houre
                }
                onChange={(e) =>
                  setForm({
                    ...form,
                    nbr_houre:
                      e.target.value
                  })
                }
              />
            </div>

          </div>

        </div>


        {/* =================================================
            TYPE FORMATEUR
            ADMIN UNIQUEMENT
        ================================================= */}

        {isAdmin && (
          <div className="mb-4">

            <div className="border rounded p-3">

              <h5 className="mb-3">
                Type de formateur
              </h5>

              <div className="form-check">

                <input
                  id="formateur-mutualise"
                  className="form-check-input"
                  type="checkbox"
                  checked={
                    form.polyvalent
                  }
                  onChange={(e) => {
                    const checked =
                      e.target.checked;

                    setForm((prev) => ({
                      ...prev,

                      polyvalent:
                        checked,

                      /*
                       * Si on revient à classique,
                       * les départements mutualisés
                       * sont supprimés.
                       */
                      departementsAccess:
                        checked
                          ? prev.departementsAccess
                          : []
                    }));
                  }}
                />

                <label
                  className="form-check-label fw-semibold"
                  htmlFor="formateur-mutualise"
                >
                  Formateur mutualisé /
                  polyvalent
                </label>

              </div>

              <small className="text-muted d-block mt-1">
                Un formateur mutualisé peut être
                utilisé par plusieurs départements.
              </small>

            </div>

          </div>
        )}


        {/* =================================================
            DEPARTEMENTS ACCESSIBLES
            ADMIN + MUTUALISE
        ================================================= */}

        {isAdmin &&
          form.polyvalent && (
            <div className="mb-4">

              <div className="border rounded p-3">

                <h5 className="mb-2">
                  1. Départements accessibles
                </h5>

                <p className="text-muted mb-3">
                  Sélectionnez les départements
                  dans lesquels le formateur
                  pourra intervenir.
                </p>

                <div className="d-flex flex-wrap gap-2">

                  {departements.map(
                    (d) => {
                      const selected =
                        form.departementsAccess.includes(
                          getId(d)
                        );

                      return (
                        <button
                          key={d._id}
                          type="button"
                          className={`chip ${
                            selected
                              ? "chip-active"
                              : ""
                          }`}
                          onClick={() =>
                            toggleDepartementAccess(
                              getId(d)
                            )
                          }
                        >
                          {selected
                            ? "✓ "
                            : ""}
                          {d.nom}
                        </button>
                      );
                    }
                  )}

                </div>

                {form.departementsAccess
                  .length === 0 && (
                  <div className="text-danger mt-3">
                    Aucun département sélectionné.
                  </div>
                )}

              </div>

            </div>
          )}


        {/* =================================================
            GROUPES
        ================================================= */}

        <div className="mb-4">

          <div className="border rounded p-3">

            <h5 className="mb-2">
              {isAdmin &&
              form.polyvalent
                ? "2. Groupes concernés"
                : "Groupes concernés"}
            </h5>

            <p className="text-muted mb-3">

              {isAdmin &&
              form.polyvalent
                ? "Les groupes affichés correspondent uniquement aux départements sélectionnés."
                : "Sélectionnez les groupes du département concerné."}

            </p>


            {availableGroups.length ===
            0 ? (
              <div className="alert alert-light border mb-0">
                {isAdmin &&
                form.polyvalent
                  ? "Sélectionnez d'abord au moins un département."
                  : "Aucun groupe disponible."}
              </div>
            ) : (
              <div className="d-flex flex-wrap gap-2">

                {availableGroups.map(
                  (g) => {

                    const groupId =
                      getId(g);

                    const selected =
                      form.groupes.includes(
                        groupId
                      );

                    const depId =
                      getDepartementId(
                        g
                      );

                    const dep =
                      departements.find(
                        (d) =>
                          getId(d) ===
                          depId
                      );

                    return (
                      <button
                        key={groupId}
                        type="button"
                        className={`chip ${
                          selected
                            ? "chip-active"
                            : ""
                        }`}
                        onClick={() =>
                          toggleGroup(
                            groupId
                          )
                        }
                      >

                        {selected
                          ? "✓ "
                          : ""}

                        {g.nom_groupe}

                        {isAdmin &&
                          form.polyvalent &&
                          dep && (
                            <small className="ms-1 opacity-75">
                              ({dep.nom})
                            </small>
                          )}

                      </button>
                    );
                  }
                )}

              </div>
            )}

          </div>

        </div>


        {/* =================================================
            MODULES DISPONIBLES
        ================================================= */}

        <div className="mb-4">

          <div className="border rounded p-3">

            <div className="d-flex justify-content-between align-items-center">

              <div>

                <h5 className="mb-1">
                  {isAdmin &&
                  form.polyvalent
                    ? "3. Modules disponibles"
                    : "Modules disponibles"}
                </h5>

                <p className="text-muted mb-0">
                  Seuls les modules appartenant
                  aux groupes sélectionnés et
                  encore disponibles sont affichés.
                </p>

              </div>

              <span className="badge bg-light text-dark">
                {availableModules.length} disponible(s)
              </span>

            </div>


            <div className="mt-3">

              {form.groupes.length ===
              0 ? (

                <div className="alert alert-light border">
                  Sélectionnez d'abord un ou
                  plusieurs groupes.
                </div>

              ) : availableModules.length ===
                0 ? (

                <div className="alert alert-warning">
                  Aucun module disponible pour
                  les groupes sélectionnés.
                  <br />

                  <small>
                    Les modules déjà affectés
                    à d'autres formateurs ne sont
                    pas proposés.
                  </small>
                </div>

              ) : (

                <div className="d-flex flex-wrap gap-2">

                  {availableModules.map(
                    (m) => {

                      const moduleId =
                        getId(m);

                      const selected =
                        form.modules.includes(
                          moduleId
                        );

                      const original =
                        originalModules.includes(
                          moduleId
                        );

                      let className =
                        "chip";

                      if (selected) {
                        className +=
                          " chip-active";
                      }

                      if (
                        original
                      ) {
                        className +=
                          " chip-existing";
                      }

                      return (
                        <button
                          key={
                            moduleId
                          }
                          type="button"
                          className={
                            className
                          }
                          onClick={() =>
                            toggleModule(
                              moduleId
                            )
                          }
                        >

                          {selected
                            ? "✓ "
                            : ""}

                          {m.nom}

                          {m.abbreviation && (
                            <small className="ms-1">
                              ({m.abbreviation})
                            </small>
                          )}

                        </button>
                      );
                    }
                  )}

                </div>
              )}

            </div>


            {/* =================================================
                MODULES SELECTIONNES
            ================================================= */}

            {selectedModules.length >
              0 && (
              <div className="mt-3">

                <small className="text-muted">
                  Modules sélectionnés :
                </small>

                <div className="mt-2">

                  {selectedModules.map(
                    (m) => (
                      <span
                        key={m._id}
                        className="chip chip-module me-1"
                      >
                        {m.nom}
                      </span>
                    )
                  )}

                </div>

              </div>
            )}

          </div>

        </div>


        {/* =================================================
            RESUME MUTUALISE
        ================================================= */}

        {isAdmin &&
          form.polyvalent && (
            <div className="alert alert-info">

              <strong>
                Configuration du formateur
              </strong>

              <div className="mt-2">

                <div>
                  Départements :
                  {" "}
                  {form.departementsAccess.length}
                </div>

                <div>
                  Groupes :
                  {" "}
                  {form.groupes.length}
                </div>

                <div>
                  Modules disponibles :
                  {" "}
                  {availableModules.length}
                </div>

                <div>
                  Modules sélectionnés :
                  {" "}
                  {form.modules.length}
                </div>

              </div>

            </div>
          )}


        {/* =================================================
            BOUTONS
        ================================================= */}

        <div className="mt-4 d-flex gap-2">

          <button
            type="button"
            disabled={
              loading ||
              loadingDependencies
            }
            className={`btn-formateur ${
              editingId
                ? "btn-formateur-warning"
                : "btn-formateur-primary"
            }`}
            onClick={
              handleSubmit
            }
          >

            {loading
              ? "Enregistrement..."
              : editingId
              ? "Modifier le formateur"
              : "Ajouter le formateur"}

          </button>


          {editingId && (
            <button
              type="button"
              className="btn-formateur btn-formateur-secondary"
              onClick={
                resetForm
              }
              disabled={loading}
            >
              Annuler
            </button>
          )}

        </div>

      </div>


      {/* =================================================
          LISTE DES FORMATEURS
      ================================================= */}

      <div className="mb-3">

        <h5>
          Liste des formateurs
        </h5>

        <small className="text-muted">
          {filteredData.length} formateur(s)
        </small>

      </div>


      {loading ? (

        <p className="formateurs-loading">
          Chargement...
        </p>

      ) : filteredData.length ===
        0 ? (

        <div className="alert alert-light border">
          Aucun formateur trouvé.
        </div>

      ) : (

        filteredData.map(
          (f) => (

            <div
              key={f._id}
              className="formateur-card formateur-item mb-3"
            >

              {/* =================================================
                  IDENTITE
              ================================================= */}

              <div className="d-flex justify-content-between align-items-start">

                <div>

                  <strong className="formateur-name">

                    {f.matricule}
                    {" - "}
                    {f.nom_formateur}
                    {" "}
                    {f.prenom_formateur}

                  </strong>

                  <div className="text-muted mt-1">
                    {f.type_contrat ||
                      "Contrat non renseigné"}
                  </div>

                </div>


                <span
                  className={`chip ${
                    f.polyvalent
                      ? "chip-active"
                      : "chip-neutral"
                  }`}
                >

                  {f.polyvalent
                    ? "Mutualisé / polyvalent"
                    : "Classique"}

                </span>

              </div>


              {/* =================================================
                  DEPARTEMENT PRINCIPAL
              ================================================= */}

              {isAdmin && (
                <div className="mt-3 formateur-meta">

                  <strong>
                    Département principal :
                  </strong>

                  <span className="chip chip-neutral ms-1">

                    {f.departement?.nom ||
                      "—"}

                  </span>

                </div>
              )}


              {/* =================================================
                  DEPARTEMENTS ACCESSIBLES
              ================================================= */}

              {isAdmin &&
                f.polyvalent && (
                  <div className="mt-3 formateur-meta">

                    <strong>
                      Départements accessibles :
                    </strong>

                    <div className="mt-2">

                      {(
                        f.departementsAccess ||
                        []
                      ).map(
                        (d, index) => (
                          <span
                            key={
                              d._id ||
                              index
                            }
                            className="chip chip-active me-1 mb-1"
                          >
                            {d.nom ||
                              d}
                          </span>
                        )
                      )}

                    </div>

                  </div>
                )}


              {/* =================================================
                  GROUPES
              ================================================= */}

              <div className="mt-3 formateur-meta">

                <strong>
                  Groupes :
                </strong>

                <div className="mt-2">

                  {(f.groupes || [])
                    .map(
                      (g, index) => (
                        <span
                          key={index}
                          className="chip chip-active me-1 mb-1"
                        >
                          {g.groupe_nom ||
                            g.nom_groupe ||
                            g.nom ||
                            "Groupe"}
                        </span>
                      )
                    )}

                </div>

              </div>


              {/* =================================================
                  MODULES
              ================================================= */}

              <div className="mt-3 formateur-meta">

                <strong>
                  Modules :
                </strong>

                <div className="mt-2">

                  {(f.modules || [])
                    .map(
                      (m, index) => (
                        <span
                          key={index}
                          className="chip chip-module me-1 mb-1"
                        >
                          {m.module_nom ||
                            m.nom ||
                            "Module"}
                        </span>
                      )
                    )}

                </div>

              </div>


              {/* =================================================
                  HEURES
              ================================================= */}

              <div className="mt-3 formateur-meta">

                <strong>
                  Heures :
                </strong>

                {" "}

                {f.nbr_houre ||
                  "—"}

              </div>


              {/* =================================================
                  ACTIONS
              ================================================= */}

              <div className="mt-3 d-flex gap-2">

                <button
                  type="button"
                  className="btn-formateur btn-formateur-warning btn-formateur-sm"
                  onClick={() =>
                    handleEdit(f)
                  }
                >
                  Modifier
                </button>


                <button
                  type="button"
                  className="btn-formateur btn-formateur-danger btn-formateur-sm"
                  onClick={() =>
                    handleDelete(
                      getId(f)
                    )
                  }
                >
                  Supprimer
                </button>

              </div>

            </div>

          )
        )
      )}

    </div>
  );
}
