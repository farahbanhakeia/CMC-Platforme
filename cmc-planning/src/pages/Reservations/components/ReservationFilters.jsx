export default function ReservationFilters({
  filters,
  onChange,
  onReset,
  groupes,
  formateurs,
  salles,
}) {
  const handleChange = (field, value) => {
    onChange({ ...filters, [field]: value });
  };

  const hasActiveFilters = Object.values(filters).some((v) => v && v !== "all");

  return (
    <section className="reservation-filters" aria-label="Filtres du planning">
      <div className="reservation-filters-grid">
        <label>
          Groupe
          <select value={filters.groupe} onChange={(e) => handleChange("groupe", e.target.value)}>
            <option value="">Tous les groupes</option>
            {groupes.map((g) => (
              <option key={g._id} value={g._id}>
                {g.nom_groupe}
              </option>
            ))}
          </select>
        </label>

        <label>
          Formateur
          <select value={filters.formateur} onChange={(e) => handleChange("formateur", e.target.value)}>
            <option value="">Tous les formateurs</option>
            {formateurs.map((f) => (
              <option key={f._id} value={f._id}>
                {f.prenom_formateur} {f.nom_formateur}
              </option>
            ))}
          </select>
        </label>

        <label>
          Salle
          <select value={filters.salle} onChange={(e) => handleChange("salle", e.target.value)}>
            <option value="">Toutes les salles</option>
            {salles.map((s) => (
              <option key={s._id} value={s._id}>
                {s.nom}
              </option>
            ))}
          </select>
        </label>

      </div>

      {hasActiveFilters && (
        <button type="button" className="reservation-filters-reset" onClick={onReset}>
          Réinitialiser les filtres
        </button>
      )}
    </section>
  );
}
