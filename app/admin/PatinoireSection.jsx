"use client";
import { useState, useEffect, useMemo } from "react";
import { Search, Trash2, Download, Loader, Snowflake, Users, ExternalLink, Hourglass, CheckCircle2 } from "lucide-react";
import { listerInscriptionsPatinoire, supprimerInscriptionPatinoire, confirmerInscriptionPatinoire } from "@/app/actions/patinoire";
import { PATINOIRE_CAPACITE } from "@/lib/patinoire";

const C = {
  yellow: "#FFC801",
  teal: "#114C5A",
  arctic: "#F1F6F4",
  white: "#ffffff",
  gray: "#8aaa",
  lightGray: "#e2e8f0",
};

const th = { textAlign: "left", padding: "12px 16px", fontSize: 11, textTransform: "uppercase", letterSpacing: 1, color: C.gray, fontWeight: 700 };
const td = { padding: "12px 16px", fontSize: 14, borderTop: `1px solid ${C.arctic}`, color: C.teal };
const btnGhost = { background: C.arctic, color: C.teal, border: "none", padding: "10px 18px", borderRadius: 10, fontWeight: 700, fontSize: 13, cursor: "pointer", display: "flex", alignItems: "center", gap: 8, textDecoration: "none" };

const descriptionParticipant = (p) =>
  `${p.prenom} ${p.nom} (${p.role === "accompagnant" ? "accompagnant" : "invité"}${p.email ? `, ${p.email}` : ""})`;

const formatDate = (iso) => new Date(iso).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" });

export default function PatinoireSection() {
  const [inscriptions, setInscriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [erreur, setErreur] = useState("");
  const [recherche, setRecherche] = useState("");
  const [vue, setVue] = useState("inscriptions"); // inscriptions | personnes | attente

  useEffect(() => {
    let annule = false;
    listerInscriptionsPatinoire().then((res) => {
      if (annule) return;
      if (res?.success) setInscriptions(res.inscriptions);
      else setErreur(res?.error || "Impossible de charger les inscriptions.");
      setLoading(false);
    });
    return () => { annule = true; };
  }, []);

  const confirmees = useMemo(() => inscriptions.filter((i) => !i.listeAttente), [inscriptions]);
  // Liste d'attente : la plus ancienne en premier (ordre d'arrivée)
  const attente = useMemo(() => inscriptions.filter((i) => i.listeAttente).reverse(), [inscriptions]);
  const totalPatineurs = useMemo(() => confirmees.reduce((n, i) => n + i.patineurs, 0), [confirmees]);
  const personnesAttente = useMemo(() => attente.reduce((n, i) => n + i.patineurs, 0), [attente]);

  const filtrees = useMemo(() => {
    const q = recherche.trim().toLowerCase();
    const base = vue === "attente" ? attente : confirmees;
    if (!q) return base;
    return base.filter((i) => `${i.prenom} ${i.nom} ${i.email || ""}`.toLowerCase().includes(q));
  }, [confirmees, attente, vue, recherche]);

  // Vue « Personnes » : une ligne par personne attendue (l'inscrit(e) + ses invités / accompagnants)
  const personnes = useMemo(() => {
    const q = recherche.trim().toLowerCase();
    const lignes = [];
    confirmees.forEach((i) => {
      const parts = Array.isArray(i.participants) ? i.participants : [];
      const memeNom = (p) => p.prenom.trim().toLowerCase() === i.prenom.trim().toLowerCase() && p.nom.trim().toLowerCase() === i.nom.trim().toLowerCase();
      if (!parts.some(memeNom)) lignes.push({ cle: `${i.id}-inscrit`, nom: i.nom, prenom: i.prenom, role: "Inscrit(e)", email: i.email, inscritPar: null, createdAt: i.createdAt });
      parts.forEach((p, k) => lignes.push({
        cle: `${i.id}-${k}`, nom: p.nom, prenom: p.prenom, role: p.role === "accompagnant" ? "Accompagnant" : "Invité",
        email: p.email || null, inscritPar: `${i.prenom} ${i.nom}`, createdAt: i.createdAt,
      }));
    });
    return q ? lignes.filter((l) => `${l.prenom} ${l.nom} ${l.email || ""} ${l.inscritPar || ""}`.toLowerCase().includes(q)) : lignes;
  }, [confirmees, recherche]);

  const confirmer = async (i) => {
    const total = totalPatineurs + i.patineurs;
    const depassement = total > PATINOIRE_CAPACITE ? `\n\n⚠️ La liste principale passera à ${total} personnes pour ${PATINOIRE_CAPACITE} places.` : "";
    if (!window.confirm(`Confirmer la place de ${i.prenom} ${i.nom} (${i.patineurs} personne${i.patineurs > 1 ? "s" : ""}) ?${i.email ? " Un email de confirmation lui sera envoyé." : ""}${depassement}`)) return;
    const res = await confirmerInscriptionPatinoire(i.id);
    if (res?.success) setInscriptions((liste) => liste.map((x) => (x.id === i.id ? { ...x, listeAttente: false } : x)));
    else window.alert(res?.error || "Erreur lors de la confirmation");
  };

  const supprimer = async (i) => {
    if (!window.confirm(`Supprimer l'inscription de ${i.prenom} ${i.nom} ?`)) return;
    const res = await supprimerInscriptionPatinoire(i.id);
    if (res?.success) setInscriptions((liste) => liste.filter((x) => x.id !== i.id));
    else window.alert(res?.error || "Erreur lors de la suppression");
  };

  const exporterCSV = () => {
    const echap = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lignes = vue === "personnes"
      ? [["Nom", "Prénom", "Rôle", "Email", "Inscrit par", "Inscrit le"].map(echap).join(";")]
      : [["Nom", "Prénom", "Email", "Personnes", "Invités / accompagnants", "Inscrit le"].map(echap).join(";")];
    if (vue === "personnes") personnes.forEach((l) => lignes.push([l.nom, l.prenom, l.role, l.email, l.inscritPar, formatDate(l.createdAt)].map(echap).join(";")));
    else filtrees.forEach((i) => lignes.push([i.nom, i.prenom, i.email, i.patineurs, (i.participants || []).map(descriptionParticipant).join(" | "), formatDate(i.createdAt)].map(echap).join(";")));
    const blob = new Blob(["﻿" + lignes.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = vue === "personnes" ? "personnes-soiree-patinoire.csv" : vue === "attente" ? "liste-attente-soiree-patinoire.csv" : "inscrits-soiree-patinoire.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 24, marginBottom: 24 }}>
        {[
          { label: `Personnes au total (sur ${PATINOIRE_CAPACITE})`, valeur: totalPatineurs, Icon: Snowflake },
          { label: "Inscriptions", valeur: confirmees.length, Icon: Users },
          { label: `Liste d'attente (${personnesAttente} pers.)`, valeur: attente.length, Icon: Hourglass },
        ].map(({ label, valeur, Icon }) => (
          <div key={label} style={{ background: C.white, borderRadius: 24, padding: "24px 28px", display: "flex", alignItems: "center", gap: 18 }}>
            <div style={{ width: 52, height: 52, borderRadius: 16, background: C.yellow + "30", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Icon size={24} style={{ color: C.teal }} />
            </div>
            <div>
              <p style={{ margin: 0, fontSize: 30, fontWeight: 900, color: C.teal, lineHeight: 1 }}>{valeur}</p>
              <p style={{ margin: "4px 0 0", fontSize: 12, fontWeight: 700, color: C.gray }}>{label}</p>
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center", marginBottom: 16 }}>
        <div style={{ position: "relative", flex: "1 1 260px", maxWidth: 380 }}>
          <Search size={16} color={C.gray} style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)" }} />
          <input
            type="search" value={recherche} onChange={(e) => setRecherche(e.target.value)} placeholder="Rechercher un inscrit…"
            style={{ width: "100%", boxSizing: "border-box", padding: "10px 14px 10px 40px", borderRadius: 999, border: `1px solid ${C.lightGray}`, background: C.white, fontSize: 13, color: C.teal, outline: "none", fontFamily: "inherit" }}
          />
        </div>
        <div style={{ display: "flex", gap: 6, background: C.white, borderRadius: 999, padding: 4 }}>
          {[["inscriptions", "Inscriptions"], ["personnes", "Toutes les personnes"], ["attente", `Liste d'attente (${attente.length})`]].map(([id, texte]) => (
            <button key={id} onClick={() => setVue(id)}
              style={{ border: "none", borderRadius: 999, padding: "8px 16px", fontSize: 12, fontWeight: 800, cursor: "pointer", background: vue === id ? C.yellow : "transparent", color: C.teal }}>
              {texte}
            </button>
          ))}
        </div>
        <div style={{ display: "flex", gap: 12, marginLeft: "auto" }}>
          <a href="/patinoire" target="_blank" rel="noreferrer" style={btnGhost}><ExternalLink size={15} />Voir la page</a>
          <button onClick={exporterCSV} disabled={inscriptions.length === 0} style={{ ...btnGhost, opacity: inscriptions.length === 0 ? 0.5 : 1 }}>
            <Download size={15} />Exporter en CSV
          </button>
        </div>
      </div>

      {erreur && <div style={{ background: "#fef2f2", color: "#991b1b", padding: "12px 16px", borderRadius: 12, fontSize: 13, fontWeight: 600, marginBottom: 16 }}>{erreur}</div>}

      {vue === "personnes" ? (
        <div style={{ background: C.white, borderRadius: 24, overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 640 }}>
            <thead>
              <tr><th style={th}>Nom</th><th style={th}>Prénom</th><th style={th}>Rôle</th><th style={th}>Email</th><th style={th}>Inscrit par</th></tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={5} style={{ ...td, textAlign: "center", color: C.gray }}><Loader size={16} style={{ verticalAlign: "middle" }} /> Chargement…</td></tr>}
              {!loading && personnes.length === 0 && <tr><td colSpan={5} style={{ ...td, textAlign: "center", color: C.gray }}>Aucune personne pour le moment.</td></tr>}
              {personnes.map((l) => (
                <tr key={l.cle}>
                  <td style={{ ...td, fontWeight: 800 }}>{l.nom}</td>
                  <td style={td}>{l.prenom}</td>
                  <td style={td}>{l.role}</td>
                  <td style={td}>{l.email || "—"}</td>
                  <td style={td}>{l.inscritPar || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
      <div style={{ background: C.white, borderRadius: 24, overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 760 }}>
          <thead>
            <tr><th style={th}>Nom</th><th style={th}>Prénom</th><th style={th}>Email</th><th style={th}>Personnes</th><th style={th}>Invités / accompagnants</th><th style={th}>Inscrit le</th><th style={th} /></tr>
          </thead>
          <tbody>
            {loading && (
              <tr><td colSpan={7} style={{ ...td, textAlign: "center", color: C.gray }}><Loader size={16} style={{ verticalAlign: "middle" }} /> Chargement…</td></tr>
            )}
            {!loading && filtrees.length === 0 && (
              <tr><td colSpan={7} style={{ ...td, textAlign: "center", color: C.gray }}>{recherche.trim() ? "Aucun résultat." : vue === "attente" ? "Personne en liste d'attente." : "Aucune inscription pour le moment."}</td></tr>
            )}
            {filtrees.map((i) => (
              <tr key={i.id}>
                <td style={{ ...td, fontWeight: 800 }}>{i.nom}</td>
                <td style={td}>{i.prenom}</td>
                <td style={td}>{i.email || "—"}</td>
                <td style={{ ...td, fontWeight: 800 }}>{i.patineurs}</td>
                <td style={{ ...td, fontSize: 12, lineHeight: 1.6 }}>
                  {(i.participants || []).length === 0 ? "—" : i.participants.map((p, k) => <div key={k}>{descriptionParticipant(p)}</div>)}
                </td>
                <td style={td}>{formatDate(i.createdAt)}</td>
                <td style={{ ...td, textAlign: "right", whiteSpace: "nowrap" }}>
                  {i.listeAttente && (
                    <button onClick={() => confirmer(i)} aria-label={`Confirmer la place de ${i.prenom} ${i.nom}`} title="Lui attribuer une place"
                      style={{ background: "transparent", border: "none", cursor: "pointer", color: "#16a34a", padding: 6 }}>
                      <CheckCircle2 size={16} />
                    </button>
                  )}
                  <button onClick={() => supprimer(i)} aria-label={`Supprimer ${i.prenom} ${i.nom}`} title="Supprimer"
                    style={{ background: "transparent", border: "none", cursor: "pointer", color: "#ef4444", padding: 6 }}>
                    <Trash2 size={16} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      )}
    </div>
  );
}
