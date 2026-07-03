import { useState } from "react";
import axios from "axios";

export default function TestPlanning() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const generatePlanning = async () => {
    setLoading(true);
    setResult(null);

    try {
      const res = await axios.post(
        "http://localhost:5000/api/planning/generate",
        {
          slots: [
            ["Lundi", "08:30", "S1"],
            ["Lundi", "10:30", "S1"],
            ["Mardi", "08:30", "S2"]
          ],
          seances: [
            { id: 1, groupe: "G1", module: "M1", formateur: "F1" },
            { id: 2, groupe: "G1", module: "M2", formateur: "F2" }
          ]
        }
      );

      setResult(res.data);
    } catch (err) {
      console.log(err);
      setResult({ error: "Erreur API" });
    }

    setLoading(false);
  };

  return (
    <div style={{ padding: 20 }}>
      <h2>🧠 Test Planning Solver</h2>

      <button onClick={generatePlanning} disabled={loading}>
        {loading ? "Génération..." : "Générer planning"}
      </button>

      <pre style={{ marginTop: 20, background: "#eee", padding: 10 }}>
        {result ? JSON.stringify(result, null, 2) : "Aucun résultat"}
      </pre>
    </div>
  );
}