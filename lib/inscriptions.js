export const STATUTS_INSCRIPTION = [
  "Inscription envoyée",
  "Paiement validé",
  "Annulée",
];

// 🧾 Trace d'une désinscription : on garde l'inscription (statut "Annulée") et on note
// dans ses réponses quand, par qui et pourquoi.
export const CLE_ANNULATION = "Annulation";

export const estActive = (inscription) => inscription?.statut !== "Annulée";

export function ajouterTraceAnnulation(reponses, auteur, motif = "") {
  const quand = new Date().toLocaleString("fr-FR", { timeZone: "Europe/Paris", dateStyle: "short", timeStyle: "short" });
  const raison = String(motif || "").trim().slice(0, 500);
  return { ...(reponses || {}), [CLE_ANNULATION]: `Le ${quand} par ${auteur}${raison ? ` — Motif : ${raison}` : ""}` };
}

export function retirerTraceAnnulation(reponses) {
  const reste = { ...(reponses || {}) };
  delete reste[CLE_ANNULATION];
  return reste;
}
