"use client";
import { useState } from "react";
import { decouperAdresse, composerAdresse } from "@/lib/adresse";

// 📮 Trois cases obligatoires : rue, code postal, ville.
// `onChange` reçoit l'adresse recomposée en une seule chaîne.
export default function ChampAdresse({ valeur, onChange, inputClassName, inputStyle }) {
  const [parts, setParts] = useState(() => decouperAdresse(valeur));

  const changer = (cle, v) => {
    const suite = { ...parts, [cle]: v };
    setParts(suite);
    onChange(composerAdresse(suite));
  };

  const commun = (cle, libelle) => ({
    type: "text",
    required: true,
    value: parts[cle],
    onChange: (e) => changer(cle, e.target.value),
    placeholder: libelle,
    "aria-label": libelle,
    className: inputClassName,
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
      <input {...commun("rue", "Numéro et rue")} autoComplete="street-address" style={inputStyle} />
      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
        <input
          {...commun("codePostal", "Code postal")}
          onChange={(e) => changer("codePostal", e.target.value.replace(/\D/g, "").slice(0, 5))}
          inputMode="numeric"
          pattern="\d{5}"
          title="5 chiffres"
          autoComplete="postal-code"
          style={{ ...inputStyle, flex: "1 1 120px", minWidth: 0 }}
        />
        <input {...commun("ville", "Ville")} autoComplete="address-level2" style={{ ...inputStyle, flex: "3 1 180px", minWidth: 0 }} />
      </div>
    </div>
  );
}
