// 📮 Adresse postale : saisie en trois cases (rue, code postal, ville) mais enregistrée
// dans une seule réponse "12 rue des Lilas, 94370 Sucy-en-Brie", pour que l'admin,
// le CSV et les PDF n'aient rien à changer.

// Reconnaît "Adresse postale (rue, code postal, ville)" sans attraper "Adresse Email"
export const estChampAdresse = (field) =>
  ["text", "textarea"].includes(field?.type) && /adresse postale|adresse.*code postal/i.test(field?.label || "");

export function decouperAdresse(valeur) {
  const texte = String(valeur || "").trim();
  const m = texte.match(/^(.*)\b(\d{5})\b(.*)$/s);
  if (!m) return { rue: texte, codePostal: "", ville: "" };
  const nettoyer = (s) => s.replace(/^[\s,–-]+|[\s,–-]+$/g, "");
  return { rue: nettoyer(m[1]), codePostal: m[2], ville: nettoyer(m[3]) };
}

export function composerAdresse({ rue, codePostal, ville }) {
  const fin = [codePostal, ville.trim()].filter(Boolean).join(" ");
  return [rue.trim(), fin].filter(Boolean).join(", ");
}

export const adresseComplete = (valeur) => {
  const { rue, codePostal, ville } = decouperAdresse(valeur);
  return Boolean(rue && codePostal && ville);
};
