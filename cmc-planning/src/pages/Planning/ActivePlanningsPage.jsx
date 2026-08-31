import { useEffect, useMemo, useState } from "react";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import { getActivePlannings } from "../../services/planningApi";
import PlanningCalendar from "./components/PlanningCalendar";

const idOf = (value) => String(value?._id || value?.id || value || "");
const hours = (value) => Number(value || 0).toLocaleString("fr-FR", { maximumFractionDigits: 2 });
const date = (value) => value ? new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "long", year: "numeric" }).format(new Date(value)) : "—";

export default function ActivePlanningsPage() {
  const [items, setItems] = useState([]);
  const [planningId, setPlanningId] = useState("");
  const [groupId, setGroupId] = useState("");
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getActivePlannings().then((data) => {
      const list = Array.isArray(data) ? data : [];
      setItems(list);
      setPlanningId(idOf(list[0]?.planning));
      setGroupId(idOf(list[0]?.groupes?.[0]));
    }).catch((err) => setError(err.response?.data?.message || "Impossible de charger les plannings actifs.")).finally(() => setLoading(false));
  }, []);

  const current = items.find((item) => idOf(item.planning) === planningId) || null;
  const sessions = useMemo(() => (current?.seances || []).filter((session) => idOf(session.groupe) === groupId), [current, groupId]);
  const progress = useMemo(() => (current?.progression || []).filter((item) => idOf(item.groupe) === groupId), [current, groupId]);
  const group = current?.groupes?.find((item) => idOf(item) === groupId);
  const events = sessions.map((session) => {
    const tracking = progress.find((item) => idOf(item.module) === idOf(session.module));
    return { id: session._id, title: `${session.module?.nom || "Module"} · ${session.salle?.numero || session.salle?.nom || "Salle"}`, start: `${new Date(session.date).toISOString().slice(0, 10)}T${session.start || session.heureDebut}`, end: `${new Date(session.date).toISOString().slice(0, 10)}T${session.end || session.heureFin}`, extendedProps: { ...session, moduleProgress: tracking ? { heuresPrevues: tracking.heuresPrevues, heuresRealisees: tracking.heuresRealisees, heuresRestantes: tracking.heuresRestantes, termine: tracking.termine, termineLe: tracking.termineLe } : null } };
  });
  const totals = progress.reduce((total, item) => ({ prevues: total.prevues + Number(item.heuresPrevues || 0), planifiees: total.planifiees + Number(item.heuresPlanifiees || 0), restantes: total.restantes + Number(item.heuresRestantes || 0) }), { prevues: 0, planifiees: 0, restantes: 0 });
  const exportPdf = async () => { const content = document.querySelector(".active-planning-print"); if (!content) return; const canvas = await html2canvas(content, { scale: 1.5 }); const pdf = new jsPDF("landscape"); pdf.text(`EMPLOI DU TEMPS — ${group?.nom_groupe || "Groupe"}`, 14, 14); pdf.addImage(canvas.toDataURL("image/png"), "PNG", 10, 20, 277, 160); pdf.save(`emploi-du-temps-${group?.nom_groupe || "groupe"}.pdf`); };

  if (loading) return <div className="container mt-4">Chargement des plannings actifs…</div>;
  if (error) return <div className="container mt-4 alert alert-danger">{error}</div>;
  if (!items.length) return <div className="container mt-4"><h1>Plannings actifs</h1><div className="alert alert-light border mt-3"><strong>Aucun planning actif</strong><br />Les plannings générés apparaîtront ici lorsqu'ils seront activés.</div></div>;

  return <div className="container mt-4 active-planning-print">
    <div className="d-flex flex-wrap justify-content-between gap-3 mb-4"><div><h1 className="h3">Plannings actifs</h1><p className="text-muted mb-0">Consultez les emplois du temps actuellement actifs pour chaque groupe.</p></div><span className="badge bg-success align-self-start">{items.length} actif(s)</span></div>
    <div className="row g-3 mb-4"><div className="col-md-6"><label className="form-label">Choisir un planning</label><select className="form-select" value={planningId} onChange={(event) => { const id = event.target.value; setPlanningId(id); const next = items.find((item) => idOf(item.planning) === id); setGroupId(idOf(next?.groupes?.[0])); }}>{items.map((item) => <option key={idOf(item.planning)} value={idOf(item.planning)}>{item.planning.nom} — {item.planning.departement?.nom || "Département"}</option>)}</select></div><div className="col-md-6"><label className="form-label">Choisir un groupe</label><select className="form-select" value={groupId} onChange={(event) => setGroupId(event.target.value)}>{(current?.groupes || []).map((item) => <option key={idOf(item)} value={idOf(item)}>{item.nom_groupe}{item.filiere?.nom ? ` — ${item.filiere.nom}` : ""}</option>)}</select></div></div>
    {group && <><section className="card border-0 shadow-sm mb-4"><div className="card-body"><h2 className="h5">Groupe : {group.nom_groupe}</h2><p className="text-muted mb-3">Planning actif · du {date(current.planning.dateDebut)} au {date(current.planning.dateFin)} · dernière modification {date(current.planning.updatedAt)}</p><div className="row text-center"><div className="col"><strong>{progress.length}</strong><br /><small>modules</small></div><div className="col"><strong>{hours(totals.prevues)} h</strong><br /><small>volume prévu</small></div><div className="col"><strong>{hours(totals.planifiees)} h</strong><br /><small>planifiées</small></div><div className="col"><strong>{hours(totals.restantes)} h</strong><br /><small>restantes</small></div></div></div></section><div className="d-flex gap-2 mb-3"><button className="btn btn-primary" onClick={exportPdf}>⬇ Télécharger l'emploi du temps (PDF)</button><button className="btn btn-outline-secondary" onClick={() => window.print()}>🖨 Imprimer</button></div><PlanningCalendar events={events} editable={false} onEventClick={(info) => setSelected(info.event.extendedProps)} initialDate={current.planning.dateDebut} />{!events.length && <div className="alert alert-light border mt-3">Aucune séance programmée pour ce groupe.</div>}<section className="card mt-4"><div className="card-body"><h2 className="h5">Avancement des modules</h2>{progress.map((item) => <div className="border-bottom py-2" key={idOf(item.module)}><strong>{item.module?.nom}</strong><span className="float-end badge bg-success">{item.termine ? "Terminé" : "En cours"}</span><div className="small text-muted">Prévu {hours(item.heuresPrevues)} h · Réalisé {hours(item.heuresRealisees)} h · Restant {hours(item.heuresRestantes)} h</div></div>)}</div></section></>}
    {selected && <div className="modal d-block" role="dialog"><div className="modal-dialog"><div className="modal-content"><div className="modal-header"><h2 className="h5">Détail de la séance</h2><button className="btn-close" onClick={() => setSelected(null)} /></div><div className="modal-body"><p><strong>Module :</strong> {selected.module?.nom}</p><p><strong>Formateur :</strong> {selected.formateur?.prenom_formateur} {selected.formateur?.nom_formateur}</p><p><strong>Salle :</strong> {selected.salle?.numero || selected.salle?.nom}</p><p><strong>Horaire :</strong> {selected.start || selected.heureDebut} — {selected.end || selected.heureFin}</p><p><strong>Statut :</strong> {selected.etat}</p></div></div></div></div>}
  </div>;
}
