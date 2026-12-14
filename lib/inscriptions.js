export const STATUTS_INSCRIPTION = [
  "Inscription envoyée",
  "Paiement validé",
  "Annulée",
];

// 🧾 Désinscription : la famille envoie une demande, l'association la valide ou la refuse.
// L'inscription garde son statut tant que la demande n'est pas validée ; la demande puis
// la trace d'annulation (quand, par qui, pourquoi) sont notées dans ses réponses.
export const CLE_DEMANDE = "Demande de désinscription";
export const CLE_ANNULATION = "Annulation";

export const estActive = (inscription) => inscription?.statut !== "Annulée";
export const demandeEnAttente = (inscription) => estActive(inscription) && Boolean(inscription?.reponsesFormulaire?.[CLE_DEMANDE]);

const maintenant = () => new Date().toLocaleString("fr-FR", { timeZone: "Europe/Paris", dateStyle: "short", timeStyle: "short" });

export function ajouterDemande(reponses, motif = "") {
  const raison = String(motif || "").trim().slice(0, 500);
  return { ...(reponses || {}), [CLE_DEMANDE]: `Le ${maintenant()} par la famille${raison ? ` — Motif : ${raison}` : ""}` };
}

export function retirerCle(reponses, cle) {
  const reste = { ...(reponses || {}) };
  delete reste[cle];
  return reste;
}

export function ajouterTraceAnnulation(reponses) {
  const demande = reponses?.[CLE_DEMANDE];
  return {
    ...retirerCle(reponses, CLE_DEMANDE),
    [CLE_ANNULATION]: `Le ${maintenant()} par l'association${demande ? ` — Demandée : ${demande}` : ""}`,
  };
}
