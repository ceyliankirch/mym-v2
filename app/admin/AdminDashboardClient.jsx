// app/admin/AdminDashboardClient.jsx
"use client";
import { useState, useRef, useEffect, useMemo } from "react";
import { 
  LayoutDashboard, Map, Users, FileText, Settings, 
  Menu, Tent, Euro, CheckCircle2, Clock, X, ChevronDown, 
  UploadCloud, Image as ImageIcon, Mail, Phone, Calendar, Search, Download,
  LayoutGrid, List, CalendarDays,
  ClipboardList, ExternalLink, Edit, Trash2,
  MapPin, Filter, Link as LinkIcon,
  Leaf, Snowflake, Flower, Sun,
  Eye, EyeOff, Star, Plus, ArrowUp, ArrowDown, Type, AlignLeft, AlignCenter, AlignRight, CheckSquare, Copy, Crop,
  Bold, Italic, Underline, ListOrdered, Archive, AlertTriangle, BarChart3,
  Baby, Cake, Ruler, Footprints, Weight, QrCode, User, BedDouble, BedSingle, Repeat
} from "lucide-react";

import AdminLayout from "./AdminLayout";
import NewsletterSection from "./NewsletterSection";
import PatinoireSection from "./PatinoireSection";
import NewsletterModeles from "./NewsletterModeles";
import QrCodeCard from "@/components/QrCodeCard";
import StatistiquesSection from "./StatistiquesSection";
import SejourSelect from "./SejourSelect";
import PagePleine from "./PagePleine";
import SignatureMailCard from "./SignatureMailCard";
import { CATALOGUE_DOCUMENTS } from "@/lib/documents";

// ⚡ IMPORTS SEJOURS
import { creerSejour, modifierSejour, supprimerSejour, toggleStatut, toggleEnAvant, dupliquerSejour, genererFormulaireTotemiaPdf, enregistrerPlanChambres } from "../actions/sejours";
// ⚡ IMPORTS ANIMATEURS
import { creerAnimateur, modifierAnimateur, supprimerAnimateur } from "../actions/animateurs";
// ⚡ IMPORTS DOCUMENTS
import { validerDocument, rejeterDocument } from "../actions/documents";
// ⚡ IMPORTS INSCRIPTIONS
import { changerStatutInscription, supprimerInscription, supprimerEnfantAdmin, renvoyerEmailInscription, demanderReinfoInscription, refuserDesinscription, modifierEnfant, modifierReponsesInscription, creerInscriptionAdmin, reattribuerParticipantInscription, changerSejourInscription } from "../actions/inscriptions";
import { STATUTS_INSCRIPTION, estActive, demandeEnAttente, CLE_ANNULATION, CLE_DEMANDE } from "@/lib/inscriptions";
// ⚡ IMPORTS PARAMÈTRES (IBAN de l'association pour le paiement par virement)
import { modifierParametres } from "../actions/parametres";
import { genererCodeReduction, toggleCodeReduction, supprimerCodeReduction } from "../actions/codesReduction";
// ⚡ IMPORTS GALERIE
import { creerAlbum, modifierAlbum, supprimerAlbum, supprimerPhoto, togglePhotoEnAvant } from "../actions/galerie";

/* ── CONSTANTES GLOBALES ── */
const C = {
  yellow:  "#FFC801",
  saffron: "#FF9932",
  teal:    "#114C5A",
  lilac:   "#EFDEF9",
  arctic:  "#F1F6F4",
  white:   "#ffffff",
  gray:    "#8aaa",
  lightGray: "#e2e8f0"
};

const MENU = [
  { id: "dashboard", label: "Vue d'ensemble", icon: LayoutDashboard, group: "Principal" },
  { id: "sejours", label: "Séjours", icon: Map, group: "Principal" },
  { id: "inscriptions", label: "Inscriptions", icon: FileText, group: "Principal" },
  { id: "statistiques", label: "Statistiques", icon: BarChart3, group: "Principal" },
  { id: "galerie", label: "Galerie Photos", icon: ImageIcon, group: "Contenu & communication" },
  { id: "newsletter", label: "Liste de diffusion", icon: Mail, group: "Contenu & communication" },
  { id: "modeles-newsletter", label: "Modèles newsletter", icon: FileText, group: "Contenu & communication" },
  { id: "patinoire", label: "Soirée patinoire", icon: Snowflake, group: "Contenu & communication" },
  { id: "settings", label: "Paramètres (Équipe)", icon: Settings, group: "Réglages" },
];

// Sous-titre affiché sous le titre de chaque page de l'admin
const SOUS_TITRES = {
  dashboard: "Un coup d'œil sur l'activité de l'association.",
  sejours: "Créez, publiez et suivez vos séjours et sorties.",
  inscriptions: "Toutes les inscriptions, avec leur statut et l'adresse des familles.",
  galerie: "Albums et photos affichés sur le site.",
  newsletter: "Les contacts qui reçoivent vos newsletters.",
  "modeles-newsletter": "Les modèles de mails prêts à envoyer.",
  patinoire: "Les inscrits à la soirée patinoire du 11 décembre.",
  statistiques: "Fréquentation, origine des familles et chiffres clés.",
  settings: "Coordonnées, paiement, codes de réduction et équipe d'encadrants.",
};

const STATUT_INSCRIPTION_COLORS = {
  "Inscription envoyée": { bg: "#e0f2fe", color: "#075985" },
  "Paiement validé": { bg: "#d1fae5", color: "#065f46" },
  "Annulée": { bg: "#fee2e2", color: "#991b1b" },
};

/* Menu déroulant personnalisé pour changer le statut d'une inscription.
   S'ouvre juste sous le bouton (position fixe → jamais rogné par un overflow parent). */
// ✋ Demande envoyée par une famille : à valider (annulation) ou refuser
function DemandeDesinscription({ ins, onChangerStatut }) {
  const [enCours, setEnCours] = useState(false);
  const nom = `${ins.enfant?.prenom || ""} ${ins.enfant?.nom || ""}`.trim();

  const valider = () => {
    if (!window.confirm(`Valider la désinscription de ${nom} ? L'inscription passe en « Annulée » et la famille reçoit un email.`)) return;
    onChangerStatut(ins.id, "Annulée");
  };

  const refuser = async () => {
    if (!window.confirm(`Refuser la désinscription de ${nom} ? L'inscription est maintenue et la famille reçoit un email.`)) return;
    setEnCours(true);
    const res = await refuserDesinscription(ins.id);
    setEnCours(false);
    if (res?.error) alert(res.error);
  };

  const bouton = { border: "none", padding: "8px 14px", borderRadius: "8px", fontSize: "12px", fontWeight: 800, cursor: enCours ? "wait" : "pointer" };

  return (
    <div onClick={(e) => e.stopPropagation()} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", flexWrap: "wrap", background: "#fff7ed", padding: "10px 14px", borderRadius: "10px" }}>
      <p style={{ fontSize: "12px", color: "#9a3412", fontWeight: 700, margin: 0 }}>Désinscription demandée : {ins.reponsesFormulaire?.[CLE_DEMANDE]}</p>
      <div style={{ display: "flex", gap: "8px" }}>
        <button disabled={enCours} onClick={valider} style={{ ...bouton, background: "#991b1b", color: "#fff" }}>Valider</button>
        <button disabled={enCours} onClick={refuser} style={{ ...bouton, background: "#fff", color: "#9a3412" }}>Refuser</button>
      </div>
    </div>
  );
}

function StatutDropdown({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState(null);
  const btnRef = useRef(null);
  const cfg = STATUT_INSCRIPTION_COLORS[value] || STATUT_INSCRIPTION_COLORS["Inscription envoyée"];

  useEffect(() => {
    if (!open) return;
    const place = () => {
      const r = btnRef.current?.getBoundingClientRect();
      if (r) setCoords({ top: r.bottom + 6, left: r.left, width: r.width });
    };
    place();
    const fermer = () => setOpen(false);
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("scroll", fermer, true);
    window.addEventListener("resize", fermer);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("scroll", fermer, true);
      window.removeEventListener("resize", fermer);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div style={{ position: "relative", display: "inline-block" }}>
      <button
        ref={btnRef}
        type="button"
        onClick={(e) => { e.stopPropagation(); setOpen((o) => !o); }}
        style={{
          display: "inline-flex", alignItems: "center", gap: "6px",
          background: cfg.bg, color: cfg.color,
          padding: "6px 10px 6px 12px", borderRadius: "8px",
          fontSize: "12px", fontWeight: 700, border: "none", cursor: "pointer",
          outline: "none", whiteSpace: "nowrap",
        }}
      >
        {value}
        <ChevronDown size={13} style={{ transform: open ? "rotate(180deg)" : "none", transition: "transform .15s" }} />
      </button>
      {open && coords && (
        <>
          <div
            onClick={(e) => { e.stopPropagation(); setOpen(false); }}
            style={{ position: "fixed", inset: 0, zIndex: 10090 }}
          />
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              position: "fixed", top: coords.top, left: coords.left, minWidth: Math.max(coords.width, 190),
              zIndex: 10091, background: C.white, borderRadius: "12px", padding: "5px",
              boxShadow: "0 14px 40px rgba(17,76,90,0.20)", border: `1px solid ${C.lightGray}`,
            }}
          >
            {STATUTS_INSCRIPTION.map((opt) => {
              const oc = STATUT_INSCRIPTION_COLORS[opt] || {};
              const actif = opt === value;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={(e) => { e.stopPropagation(); setOpen(false); if (opt !== value) onChange(opt); }}
                  onMouseEnter={(e) => { if (!actif) e.currentTarget.style.background = C.arctic; }}
                  onMouseLeave={(e) => { if (!actif) e.currentTarget.style.background = "transparent"; }}
                  style={{
                    display: "flex", alignItems: "center", gap: "8px", width: "100%",
                    padding: "9px 10px", borderRadius: "8px", border: "none", textAlign: "left",
                    cursor: "pointer", fontSize: "13px", fontWeight: 700,
                    background: actif ? (oc.bg || C.arctic) : "transparent",
                    color: oc.color || C.teal,
                  }}
                >
                  <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: oc.color || C.gray, flexShrink: 0 }} />
                  <span style={{ flex: 1 }}>{opt}</span>
                  {actif && <CheckCircle2 size={14} />}
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

// Palette pour colorer chaque séjour (assignée dans l'ordre des séjours)
const SEJOUR_PALETTE = [
  "#114C5A", "#FF9932", "#7C3AED", "#0EA5E9", "#10B981",
  "#EF4444", "#EC4899", "#6366F1", "#14B8A6", "#F59E0B",
  "#8B5CF6", "#22C55E",
];

/* ── UTILS ── */
const formatDateForInput = (dateString) => {
  if (!dateString) return "";
  return new Date(dateString).toISOString().split('T')[0];
};

const calculerAge = (dateNaissance) => {
  if (!dateNaissance) return null;
  const naissance = new Date(dateNaissance);
  if (Number.isNaN(naissance.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - naissance.getFullYear();
  const m = now.getMonth() - naissance.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < naissance.getDate())) age--;
  return age;
};

// 📄 Export CSV des inscrits d'un séjour (pour les directeurs — ouvrable sur téléphone)
function exporterInscritsCSV(sejour, inscrits) {
  const slug = (sejour.titre || "sejour").toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "sejour";

  // Colonnes du formulaire : on part du formSchema du séjour (tous les champs, dans
  // l'ordre, même ceux que personne n'a remplis) puis on ajoute les réponses hors
  // schéma présentes chez les inscrits (ex : "Tarif choisi", champ retiré depuis…).
  let schema = [];
  try { schema = sejour.formSchema ? JSON.parse(sejour.formSchema) : []; } catch (e) { schema = []; }
  const repLabels = [];
  const vus = new Set();
  (Array.isArray(schema) ? schema : []).forEach((f) => {
    if (!f || f.type === "section" || f.type === "info" || !f.label) return;
    if (vus.has(f.label)) return;
    vus.add(f.label);
    repLabels.push(f.label);
  });
  inscrits.forEach((i) => {
    const rep = i.reponsesFormulaire && typeof i.reponsesFormulaire === "object" ? i.reponsesFormulaire : {};
    Object.keys(rep).forEach((k) => {
      if (vus.has(k)) return;
      vus.add(k);
      repLabels.push(k);
    });
  });

  // Une colonne par document requis du séjour, avec son statut par inscrit.
  const docTypes = Array.isArray(sejour.documentsRequis) ? sejour.documentsRequis : [];
  const statutDocLisible = { VALIDE: "Validé", EN_COURS: "En cours", MANQUANT: "Manquant" };

  const headers = [
    "Séjour", "Prénom", "Nom", "Date de naissance", "Âge", "Sexe", "Taille (cm)", "Poids (kg)", "Pointure",
    "Allergies", "Infos complémentaires",
    "Statut inscription", "Montant payé (€)", "Inscrit le",
    "Responsable / titulaire", "Email", "Téléphone",
    ...repLabels,
    "Documents manquants",
    ...docTypes.map((t) => `Doc : ${t}`),
  ];

  const rows = inscrits.map((ins) => {
    const e = ins.enfant || {};
    const c = ins.client || {};
    const age = e.dateNaissance ? calculerAge(e.dateNaissance) : null;
    const docs = e.documents || [];
    const docsManq = docs.filter((d) => d.statut === "MANQUANT").map((d) => d.type).join(" ; ");
    const rep = ins.reponsesFormulaire && typeof ins.reponsesFormulaire === "object" ? ins.reponsesFormulaire : {};
    return [
      sejour.titre || "",
      e.prenom || "", e.nom || "",
      e.dateNaissance ? new Date(e.dateNaissance).toLocaleDateString("fr-FR") : "",
      age == null ? "" : age,
      e.sexe === "M" ? "Garçon" : e.sexe === "F" ? "Fille" : "",
      e.taille ?? "", e.poids ?? "", e.pointure ?? "",
      e.allergies || "", e.informationsComplementaires || "",
      ins.statut || "",
      ins.montantPaye ?? 0,
      ins.createdAt ? new Date(ins.createdAt).toLocaleDateString("fr-FR") : "",
      `${c.prenom || ""} ${c.nom || ""}`.trim(), c.email || "", c.telephone || "",
      ...repLabels.map((l) => {
        const v = rep[l];
        return v === true ? "Oui" : v === false ? "Non" : (v ?? "");
      }),
      docsManq,
      ...docTypes.map((t) => {
        const d = docs.find((x) => x.type === t);
        return d ? (statutDocLisible[d.statut] || d.statut) : "Manquant";
      }),
    ];
  });

  const esc = (v) => {
    const s = String(v ?? "").replace(/\r?\n/g, " ");
    return /[";]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(esc).join(";")).join("\r\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `inscrits-${slug}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// Réponses au formulaire d'inscription, réordonnées et regroupées par section
// d'après le formSchema du séjour (le stockage n'est qu'un objet { libellé: valeur }).
function construireReponsesFiche(ins) {
  const rep = ins?.reponsesFormulaire;
  if (!rep || typeof rep !== "object" || Object.keys(rep).length === 0) return [];

  let schema = [];
  try { schema = ins?.sejour?.formSchema ? JSON.parse(ins.sejour.formSchema) : []; } catch (e) { schema = []; }

  const utilises = new Set();
  const items = [];
  schema.forEach((f) => {
    if (f.type === "section") { items.push({ type: "section", id: f.id, label: f.label }); return; }
    if (f.type === "info") return;
    const v = rep[f.label];
    if (v === undefined || v === null || v === "") return;
    utilises.add(f.label);
    items.push({ type: "field", id: f.id, label: f.label, value: v });
  });
  // Réponses hors schéma (ex: "Tarif choisi", ou champ retiré depuis)
  Object.entries(rep).forEach(([k, v]) => {
    if (utilises.has(k) || v === "" || v === null || v === undefined) return;
    items.push({ type: "field", id: `x-${k}`, label: k, value: v });
  });

  // On retire les titres de section qui n'ont aucune réponse en dessous
  const nettoye = items.filter((item, i) => {
    if (item.type !== "field") {
      const suite = items.slice(i + 1);
      const finSection = suite.findIndex((x) => x.type === "section");
      const entre = finSection === -1 ? suite : suite.slice(0, finSection);
      return entre.some((x) => x.type === "field");
    }
    return true;
  });

  return nettoye.some((x) => x.type === "field") ? nettoye : [];
}

// 📍 Retrouve l'adresse du représentant dans les réponses au formulaire d'inscription
// (le libellé du champ est libre : "Adresse", "Code postal", "Ville"…). On ignore les
// adresses email. Renvoie une chaîne prête à afficher, ou "".
function trouverAdresseInscription(ins) {
  const rep = ins?.reponsesFormulaire;
  if (!rep || typeof rep !== "object") return "";
  const parts = [];
  Object.entries(rep).forEach(([k, v]) => {
    if (typeof v !== "string" || !v.trim()) return;
    if (/mail|courriel/i.test(k)) return;
    if (/adresse|code\s*postal|\bcp\b|ville|commune/i.test(k)) parts.push(v.trim());
  });
  return parts.join(", ");
}

// 🛏️ Déduit le type de chambre (simple/double), le binôme déclaré et le statut "liste
// d'attente" d'une inscription, à partir des réponses au formulaire d'inscription.
function deriveChambreInfo(ins) {
  const rep = ins?.reponsesFormulaire || {};
  const tarifChoisi = String(rep["Tarif choisi"] || "").toLowerCase();
  let type = null;
  if (tarifChoisi.includes("double") || tarifChoisi.includes("twin")) type = "double";
  else if (tarifChoisi.includes("simple")) type = "simple";

  const cleBinome = Object.keys(rep).find((k) => /partager/i.test(k));
  const binome = cleBinome ? rep[cleBinome] : "";
  const listeAttente = rep["Liste d'attente chambre double"] === "Oui";

  return { type, binome, listeAttente };
}

// 🛏️ Normalise un nom (accents, casse, ponctuation) pour comparer un binôme déclaré
// au texte libre au nom réel d'un autre inscrit.
function normaliserNom(s) {
  return String(s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function nomCompletInscription(ins) {
  return `${ins?.enfant?.prenom || ""} ${ins?.enfant?.nom || ""}`.trim() || "—";
}

// 🛏️ Construit un plan de chambres automatique :
//  • chaque personne en chambre simple → sa propre chambre simple
//  • chambres doubles → appairées quand le binôme déclaré correspond au nom d'un autre
//    inscrit lui aussi en chambre double (ex : Alain Barault a renseigné Jacqueline Pichet)
//  • les doubles non appairés → une chambre double avec une place libre
//  • les inscrits sans type de chambre → laissés « à placer »
function genererPlanChambresAuto(inscrits) {
  const infos = inscrits.map((ins) => ({ ins, ...deriveChambreInfo(ins) }));
  const rooms = [];
  let seq = 1;
  const nextId = () => `c${seq++}`;

  infos
    .filter((x) => x.type === "simple")
    .forEach((x) => rooms.push({ id: nextId(), type: "simple", places: 1, occupants: [x.ins.id] }));

  const doubles = infos.filter((x) => x.type === "double");
  // ⚠️ `Map` est ici l'icône lucide-react importée en haut du fichier, pas le
  // constructeur natif : on indexe donc avec un objet simple.
  const parNom = {};
  doubles.forEach((x) => {
    const cle = normaliserNom(nomCompletInscription(x.ins));
    if (cle) parNom[cle] = x;
  });

  const places = new Set();
  // 1er passage : appairages via le binôme déclaré
  doubles.forEach((x) => {
    if (places.has(x.ins.id)) return;
    const cible = x.binome ? parNom[normaliserNom(x.binome)] : null;
    if (cible && cible.ins.id !== x.ins.id && !places.has(cible.ins.id)) {
      rooms.push({ id: nextId(), type: "double", places: 2, occupants: [x.ins.id, cible.ins.id] });
      places.add(x.ins.id);
      places.add(cible.ins.id);
    }
  });
  // 2e passage : doubles restants, seuls dans une chambre à compléter
  doubles.forEach((x) => {
    if (places.has(x.ins.id)) return;
    rooms.push({ id: nextId(), type: "double", places: 2, occupants: [x.ins.id] });
    places.add(x.ins.id);
  });

  return rooms;
}

// 🛏️ Réconcilie un plan enregistré avec la liste courante des inscrits : on retire les
// occupants qui n'existent plus (désinscription) et on renvoie les inscrits qui ne sont
// dans aucune chambre (nouveaux, ou type non précisé) pour la zone « à placer ».
function reconcilierPlanChambres(plan, inscrits) {
  const idsValides = new Set(inscrits.map((i) => i.id));
  const vus = new Set();
  const rooms = (plan || []).map((r, i) => {
    const type = r?.type === "simple" ? "simple" : "double";
    const occupants = (Array.isArray(r?.occupants) ? r.occupants : []).filter(
      (id) => idsValides.has(id) && !vus.has(id)
    );
    occupants.forEach((id) => vus.add(id));
    return { id: String(r?.id || `c${i + 1}`), type, places: type === "simple" ? 1 : 2, occupants };
  });
  const aPlacer = inscrits.filter((i) => !vus.has(i.id)).map((i) => i.id);
  return { rooms, aPlacer };
}

// 🛏️ Module de gestion des chambres d'un séjour, activable séjour par séjour depuis ses
// paramètres. Répartition automatique (simple = chambre individuelle, double = appairage
// via le binôme déclaré) puis réorganisation manuelle par glisser-déposer, et
// enregistrement du plan sur le séjour.
function ModalChambres({ sejour, inscriptions, onClose }) {
  const inscrits = useMemo(
    () =>
      (inscriptions || []).filter(
        (ins) => (ins.sejourId === sejour.id || ins.sejour?.id === sejour.id) && ins.statut !== "Annulée"
      ),
    [inscriptions, sejour.id]
  );

  // ⚠️ `Map` = icône lucide-react (import en tête de fichier) : on utilise des objets.
  const insById = useMemo(() => {
    const m = {};
    inscrits.forEach((ins) => { m[ins.id] = ins; });
    return m;
  }, [inscrits]);

  const infoById = useMemo(() => {
    const m = {};
    inscrits.forEach((ins) => { m[ins.id] = deriveChambreInfo(ins); });
    return m;
  }, [inscrits]);

  // Répartition initiale, calculée une seule fois à l'ouverture (la modale est montée à
  // l'ouverture puis démontée à la fermeture) : plan enregistré réconcilié avec les
  // inscrits actuels, sinon répartition automatique.
  const planInitial = useMemo(() => {
    if (Array.isArray(sejour.chambresPlan) && sejour.chambresPlan.length) {
      return reconcilierPlanChambres(sejour.chambresPlan, inscrits);
    }
    const r = genererPlanChambresAuto(inscrits);
    const vus = new Set(r.flatMap((x) => x.occupants));
    return { rooms: r, aPlacer: inscrits.filter((i) => !vus.has(i.id)).map((i) => i.id) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [rooms, setRooms] = useState(planInitial.rooms);
  const [aPlacer, setAPlacer] = useState(planInitial.aPlacer);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState(sejour.chambresPlan ? "enregistré" : "");
  const [err, setErr] = useState("");
  const [selection, setSelection] = useState(null); // { id, from } — clic pour déplacer sans souris
  const dragRef = useRef(null);
  const [survol, setSurvol] = useState(null);

  const seqRef = useRef(planInitial.rooms.length + 1);
  const genId = () => {
    const used = new Set(rooms.map((r) => r.id));
    let id;
    do {
      id = `c${seqRef.current++}`;
    } while (used.has(id));
    return id;
  };

  // Retire un inscrit de partout puis le pose dans la cible ("pool" ou un id de chambre).
  const deplacer = (insId, cibleId) => {
    setErr("");
    setRooms((prev) => {
      const sansLui = prev.map((r) => ({ ...r, occupants: r.occupants.filter((id) => id !== insId) }));
      if (cibleId === "pool") return sansLui;
      return sansLui.map((r) => (r.id === cibleId ? { ...r, occupants: [...r.occupants, insId] } : r));
    });
    setAPlacer((prev) => {
      const sansLui = prev.filter((id) => id !== insId);
      return cibleId === "pool" ? [...sansLui, insId] : sansLui;
    });
    setDirty(true);
    setSavedAt("");
    setSelection(null);
  };

  const ajouterChambre = (type) => {
    setRooms((prev) => [...prev, { id: genId(), type, places: type === "simple" ? 1 : 2, occupants: [] }]);
    setDirty(true);
    setSavedAt("");
  };

  const supprimerChambre = (roomId) => {
    const cible = rooms.find((r) => r.id === roomId);
    if (cible && cible.occupants.length) setAPlacer((p) => [...p, ...cible.occupants.filter((id) => !p.includes(id))]);
    setRooms((prev) => prev.filter((r) => r.id !== roomId));
    setDirty(true);
    setSavedAt("");
  };

  const regenerer = () => {
    if (dirty && !window.confirm("Régénérer la répartition automatique ? Les modifications non enregistrées seront perdues.")) return;
    const r = genererPlanChambresAuto(inscrits);
    const vus = new Set(r.flatMap((x) => x.occupants));
    seqRef.current = r.length + 1;
    setRooms(r);
    setAPlacer(inscrits.filter((i) => !vus.has(i.id)).map((i) => i.id));
    setDirty(true);
    setSavedAt("");
  };

  const enregistrer = async () => {
    setSaving(true);
    setErr("");
    const res = await enregistrerPlanChambres(sejour.id, rooms);
    setSaving(false);
    if (res?.error) {
      setErr(res.error);
    } else {
      setDirty(false);
      setSavedAt("enregistré");
    }
  };

  // Clic sur une puce : la sélectionne ; clic sur une zone : y déplace la sélection.
  const onClicPuce = (insId, from) => {
    if (selection && selection.id === insId) setSelection(null);
    else setSelection({ id: insId, from });
  };
  const onClicZone = (cibleId) => {
    if (selection) deplacer(selection.id, cibleId);
  };

  const Puce = ({ insId, from }) => {
    const ins = insById[insId];
    if (!ins) return null;
    const info = infoById[insId] || {};
    const nom = nomCompletInscription(ins);
    const room = from === "pool" ? null : rooms.find((r) => r.id === from);
    const coOccupantId = room && room.occupants.length === 2
      ? room.occupants.find((id) => id !== insId)
      : null;
    const coOccupant = coOccupantId ? insById[coOccupantId] : null;
    // Alerte : le binôme déclaré ne correspond pas au voisin de chambre effectif.
    const binomeMismatch =
      info.type === "double" &&
      info.binome &&
      coOccupant &&
      normaliserNom(info.binome) !== normaliserNom(nomCompletInscription(coOccupant));
    const selectionnee = selection && selection.id === insId;
    return (
      <div
        draggable
        onDragStart={() => { dragRef.current = { id: insId, from }; }}
        onDragEnd={() => { dragRef.current = null; }}
        onClick={(e) => { e.stopPropagation(); onClicPuce(insId, from); }}
        title="Glisser vers une autre chambre, ou cliquer puis cliquer la chambre cible"
        style={{
          background: info.listeAttente ? "#fff7ed" : C.white,
          border: selectionnee ? `2px solid ${C.yellow}` : info.listeAttente ? `1px solid ${C.saffron}55` : `1px solid ${C.lightGray}`,
          borderRadius: "10px",
          padding: "8px 10px",
          cursor: "grab",
          userSelect: "none",
          boxShadow: selectionnee ? "0 4px 12px rgba(255,200,1,0.25)" : "none",
        }}
      >
        <p style={{ fontSize: "13px", fontWeight: 700, color: C.teal, margin: 0, display: "flex", alignItems: "center", gap: "6px" }}>
          {nom}
          {info.type === "simple" && <BedSingle size={12} style={{ color: C.gray }} />}
          {info.type === "double" && <BedDouble size={12} style={{ color: C.gray }} />}
        </p>
        {info.listeAttente ? (
          <p style={{ fontSize: "10px", fontWeight: 700, color: C.saffron, margin: "3px 0 0" }}>⏳ Liste d'attente — pas de binôme</p>
        ) : info.binome ? (
          <p style={{ fontSize: "10px", color: binomeMismatch ? C.saffron : C.gray, margin: "3px 0 0" }}>
            {binomeMismatch ? "⚠️ " : ""}Binôme souhaité : {info.binome}
          </p>
        ) : info.type === "double" ? (
          <p style={{ fontSize: "10px", color: C.gray, margin: "3px 0 0" }}>Binôme non renseigné</p>
        ) : null}
      </div>
    );
  };

  const Zone = ({ id, children, style }) => (
    <div
      onDragOver={(e) => { e.preventDefault(); if (survol !== id) setSurvol(id); }}
      onDragLeave={() => setSurvol((s) => (s === id ? null : s))}
      onDrop={(e) => {
        e.preventDefault();
        setSurvol(null);
        const d = dragRef.current;
        if (d && d.from !== id) deplacer(d.id, id);
      }}
      onClick={() => onClicZone(id)}
      style={{ ...style, outline: survol === id ? `2px dashed ${C.yellow}` : "none", outlineOffset: "2px" }}
    >
      {children}
    </div>
  );

  const nbSimples = rooms.filter((r) => r.type === "simple").length;
  const nbDoubles = rooms.filter((r) => r.type === "double").length;
  const btn = (bg, color) => ({ padding: "8px 12px", borderRadius: "10px", border: "none", background: bg, color, fontSize: "12px", fontWeight: 800, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: "6px" });

  return (
    <PagePleine onClose={onClose} z={9999}>
      <div className="pp-wide" style={{ background: C.white, width: "100%", borderRadius: "24px", padding: "32px", position: "relative" }} onClick={(e) => e.stopPropagation()}>

        <h2 style={{ fontSize: "20px", fontWeight: 900, color: C.teal, marginBottom: "4px" }}>🛏️ Chambres — {sejour.titre}</h2>
        <p style={{ fontSize: "13px", color: C.gray, marginBottom: "16px", maxWidth: "640px" }}>
          Répartition automatique : chaque personne en chambre simple a sa chambre, les chambres doubles sont appairées quand le binôme souhaité correspond à un autre inscrit. Réorganisez par glisser-déposer (ou clic sur une personne puis clic sur la chambre) puis enregistrez.
        </p>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center", marginBottom: "20px" }}>
          <button onClick={regenerer} style={btn(C.arctic, C.teal)}>↻ Régénérer automatiquement</button>
          <button onClick={() => ajouterChambre("simple")} style={btn(C.arctic, C.teal)}><BedSingle size={13} /> Ajouter une simple</button>
          <button onClick={() => ajouterChambre("double")} style={btn(C.arctic, C.teal)}><BedDouble size={13} /> Ajouter une double</button>
          <span style={{ flex: 1 }} />
          {savedAt && !dirty && <span style={{ fontSize: "12px", fontWeight: 700, color: "#15803d" }}>✓ Plan enregistré</span>}
          {dirty && <span style={{ fontSize: "12px", fontWeight: 700, color: C.saffron }}>Modifications non enregistrées</span>}
          <button onClick={enregistrer} disabled={saving || !dirty} style={{ ...btn(dirty ? C.yellow : C.lightGray, C.teal), cursor: saving ? "wait" : dirty ? "pointer" : "default" }}>
            {saving ? "Enregistrement..." : "Enregistrer le plan"}
          </button>
        </div>

        {err && <div style={{ background: "#fef2f2", color: "#991b1b", padding: "10px 12px", borderRadius: "10px", fontSize: "12px", fontWeight: 600, marginBottom: "12px" }}>{err}</div>}

        <p style={{ fontSize: "11px", fontWeight: 800, color: C.gray, textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: "10px" }}>
          {nbSimples} chambre{nbSimples > 1 ? "s" : ""} simple{nbSimples > 1 ? "s" : ""} · {nbDoubles} chambre{nbDoubles > 1 ? "s" : ""} double{nbDoubles > 1 ? "s" : ""} · {aPlacer.length} à placer
        </p>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: "14px" }}>
          {rooms.map((r, idx) => {
            const surbooke = r.occupants.length > r.places;
            const rang = rooms.slice(0, idx + 1).filter((x) => x.type === r.type).length;
            return (
              <Zone
                key={r.id}
                id={r.id}
                style={{
                  background: C.arctic,
                  border: `1px solid ${surbooke ? "#dc2626" : "transparent"}`,
                  borderRadius: "14px",
                  padding: "12px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "8px",
                  minHeight: "96px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span style={{ fontSize: "12px", fontWeight: 800, color: C.teal, display: "flex", alignItems: "center", gap: "6px" }}>
                    {r.type === "simple" ? <BedSingle size={14} /> : <BedDouble size={14} />}
                    Chambre {r.type === "simple" ? "simple" : "double"} {rang}
                    <span style={{ color: surbooke ? "#dc2626" : C.gray, fontWeight: 700 }}>({r.occupants.length}/{r.places})</span>
                  </span>
                  <button onClick={(e) => { e.stopPropagation(); supprimerChambre(r.id); }} title="Supprimer la chambre" style={{ background: "none", border: "none", cursor: "pointer", color: C.gray, display: "flex" }}><Trash2 size={13} /></button>
                </div>
                {r.occupants.map((insId) => <Puce key={insId} insId={insId} from={r.id} />)}
                {r.occupants.length === 0 && <p style={{ fontSize: "11px", color: C.gray, margin: 0, fontStyle: "italic" }}>Glisser une personne ici</p>}
              </Zone>
            );
          })}
        </div>

        <div style={{ marginTop: "22px" }}>
          <h3 style={{ fontSize: "12px", fontWeight: 800, color: C.gray, textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: "10px" }}>
            À placer ({aPlacer.length})
          </h3>
          <Zone
            id="pool"
            style={{
              background: aPlacer.length ? "#fff7ed" : C.arctic,
              border: `1px dashed ${aPlacer.length ? C.saffron + "80" : C.lightGray}`,
              borderRadius: "14px",
              padding: "12px",
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
              gap: "8px",
              minHeight: "60px",
            }}
          >
            {aPlacer.map((insId) => <Puce key={insId} insId={insId} from="pool" />)}
            {aPlacer.length === 0 && <p style={{ fontSize: "11px", color: C.gray, margin: 0, fontStyle: "italic" }}>Tout le monde est affecté à une chambre.</p>}
          </Zone>
        </div>
      </div>
    </PagePleine>
  );
}

// 👤 Création manuelle d'une inscription par l'admin : pour les personnes sans email ou
// sans accès à internet — pas de compte créé côté famille, aucun email envoyé.
function ModalInscriptionManuelle({ clients, sejours, onClose }) {
  const [sejourId, setSejourId] = useState("");
  const [clientMode, setClientMode] = useState("nouveau"); // "nouveau" | "existant"
  const [clientId, setClientId] = useState("");
  const [clientNom, setClientNom] = useState("");
  const [clientPrenom, setClientPrenom] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [clientTelephone, setClientTelephone] = useState("");
  const [enfantMode, setEnfantMode] = useState("nouveau"); // "nouveau" | "existant"
  const [enfantId, setEnfantId] = useState("");
  const [enfantPrenom, setEnfantPrenom] = useState("");
  const [enfantNom, setEnfantNom] = useState("");
  const [enfantDateNaissance, setEnfantDateNaissance] = useState("");
  const [statut, setStatut] = useState("Inscription envoyée");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const clientChoisi = clientMode === "existant" ? (clients || []).find((c) => c.id === clientId) : null;
  const enfantsDuClient = clientChoisi?.enfants || [];
  const modeEnfantEffectif = clientMode === "existant" && enfantsDuClient.length > 0 ? enfantMode : "nouveau";

  const champ = { padding: "10px 12px", borderRadius: "10px", border: `1px solid ${C.lightGray}`, fontSize: "13px", width: "100%", fontFamily: "inherit", boxSizing: "border-box" };
  const lab = { fontSize: "11px", fontWeight: 700, color: C.gray, textTransform: "uppercase", display: "block", marginBottom: "4px" };
  const toggleBtn = (actif) => ({ flex: 1, padding: "9px", borderRadius: "10px", border: "none", fontSize: "12px", fontWeight: 800, cursor: "pointer", background: actif ? C.teal : C.arctic, color: actif ? C.white : C.teal });

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    if (!sejourId) { setErr("Merci de choisir un séjour."); return; }
    setSaving(true);

    const fd = new FormData();
    fd.set("sejourId", sejourId);
    fd.set("statut", statut);
    if (clientMode === "existant" && clientId) {
      fd.set("clientId", clientId);
    } else {
      fd.set("clientNom", clientNom);
      fd.set("clientPrenom", clientPrenom);
      fd.set("clientEmail", clientEmail);
      fd.set("clientTelephone", clientTelephone);
    }
    if (modeEnfantEffectif === "existant" && enfantId) {
      fd.set("enfantId", enfantId);
    } else {
      fd.set("enfantPrenom", enfantPrenom);
      fd.set("enfantNom", enfantNom);
      fd.set("enfantDateNaissance", enfantDateNaissance);
    }

    const res = await creerInscriptionAdmin(fd);
    setSaving(false);
    if (res?.error) setErr(res.error);
    else window.location.reload();
  };

  return (
    <PagePleine onClose={onClose} z={10000}>
      <form onClick={(e) => e.stopPropagation()} onSubmit={submit} style={{ background: C.white, width: "100%", maxWidth: "760px", borderRadius: "20px", padding: "28px", overflowY: "auto" }}>
        <h3 style={{ fontSize: "18px", fontWeight: 900, color: C.teal, marginBottom: "4px" }}>Inscription manuelle</h3>
        <p style={{ fontSize: "12px", color: C.gray, marginBottom: "16px", lineHeight: 1.5 }}>
          Pour les personnes sans email ou sans accès à internet : aucun compte n'est créé côté famille et aucun email n'est envoyé, le dossier est juste enregistré directement.
        </p>

        {err && <div style={{ background: "#fef2f2", color: "#991b1b", padding: "10px 12px", borderRadius: "10px", fontSize: "12px", fontWeight: 600, marginBottom: "12px" }}>{err}</div>}

        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div>
            <label style={lab}>Séjour</label>
            <SejourSelect sejours={sejours || []} value={sejourId} onChange={setSejourId} placeholder="-- Choisir un séjour --" required />
          </div>

          <div>
            <label style={lab}>Famille / responsable</label>
            <div style={{ display: "flex", gap: "8px", marginBottom: "10px" }}>
              <button type="button" onClick={() => setClientMode("nouveau")} style={toggleBtn(clientMode === "nouveau")}>Nouvelle famille</button>
              <button type="button" onClick={() => setClientMode("existant")} style={toggleBtn(clientMode === "existant")}>Famille existante</button>
            </div>
            {clientMode === "existant" ? (
              <select style={champ} value={clientId} onChange={(e) => { setClientId(e.target.value); setEnfantId(""); }} required>
                <option value="">-- Sélectionner une famille --</option>
                {(clients || []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.prenom} {c.nom}{c.telephone ? ` — ${c.telephone}` : ""}{c.email ? ` — ${c.email}` : ""}
                  </option>
                ))}
              </select>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                <div style={{ display: "flex", gap: "10px" }}>
                  <input style={champ} placeholder="Prénom" value={clientPrenom} onChange={(e) => setClientPrenom(e.target.value)} required />
                  <input style={champ} placeholder="Nom" value={clientNom} onChange={(e) => setClientNom(e.target.value)} required />
                </div>
                <input style={champ} placeholder="Téléphone" value={clientTelephone} onChange={(e) => setClientTelephone(e.target.value)} />
                <input style={champ} placeholder="Email (facultatif)" value={clientEmail} onChange={(e) => setClientEmail(e.target.value)} />
              </div>
            )}
          </div>

          <div>
            <label style={lab}>Participant</label>
            {clientMode === "existant" && enfantsDuClient.length > 0 && (
              <div style={{ display: "flex", gap: "8px", marginBottom: "10px" }}>
                <button type="button" onClick={() => setEnfantMode("nouveau")} style={toggleBtn(modeEnfantEffectif === "nouveau")}>Nouveau</button>
                <button type="button" onClick={() => setEnfantMode("existant")} style={toggleBtn(modeEnfantEffectif === "existant")}>Déjà connu</button>
              </div>
            )}
            {modeEnfantEffectif === "existant" ? (
              <select style={champ} value={enfantId} onChange={(e) => setEnfantId(e.target.value)} required>
                <option value="">-- Sélectionner --</option>
                {enfantsDuClient.map((e2) => (
                  <option key={e2.id} value={e2.id}>{e2.prenom} {e2.nom}</option>
                ))}
              </select>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                <div style={{ display: "flex", gap: "10px" }}>
                  <input style={champ} placeholder="Prénom" value={enfantPrenom} onChange={(e) => setEnfantPrenom(e.target.value)} required />
                  <input style={champ} placeholder="Nom" value={enfantNom} onChange={(e) => setEnfantNom(e.target.value)} required />
                </div>
                <input type="date" style={champ} value={enfantDateNaissance} onChange={(e) => setEnfantDateNaissance(e.target.value)} />
              </div>
            )}
          </div>

          <div>
            <label style={lab}>Statut</label>
            <select style={champ} value={statut} onChange={(e) => setStatut(e.target.value)}>
              {STATUTS_INSCRIPTION.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>

        <div style={{ display: "flex", gap: "10px", marginTop: "20px" }}>
          <button type="button" onClick={onClose} style={{ flex: 1, padding: "12px", borderRadius: "12px", border: `1px solid ${C.lightGray}`, background: C.white, color: C.teal, fontWeight: 700, cursor: "pointer" }}>Annuler</button>
          <button type="submit" disabled={saving} style={{ flex: 2, padding: "12px", borderRadius: "12px", border: "none", background: C.yellow, color: C.teal, fontWeight: 800, cursor: saving ? "wait" : "pointer" }}>
            {saving ? "Création..." : "Créer l'inscription"}
          </button>
        </div>
      </form>
    </PagePleine>
  );
}

const formatAge = (ageString) => {
  if (!ageString) return "Âges à définir";
  const str = ageString.toLowerCase();
  if (str.includes("ans") || str.includes("sénior") || str.includes("senior")) return ageString;
  return `${ageString} ans`;
};

const formatSejourDates = (startStr, endStr) => {
  if (!startStr) return "À définir";
  const start = new Date(startStr);
  if (!endStr) return start.toLocaleDateString("fr-FR");
  const end = new Date(endStr);
  if (start.getTime() === end.getTime()) return start.toLocaleDateString("fr-FR");
  const mois = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
  const startDay = start.getDate(), startMonth = mois[start.getMonth()], startYear = start.getFullYear();
  const endDay = end.getDate(), endMonth = mois[end.getMonth()], endYear = end.getFullYear();
  if (startYear !== endYear) return `Du ${startDay} ${startMonth} ${startYear} au ${endDay} ${endMonth} ${endYear}`;
  if (startMonth !== endMonth) return `Du ${startDay} ${startMonth} au ${endDay} ${endMonth}`;
  return `Du ${startDay} au ${endDay} ${startMonth}`;
};

const compressToWebP = (file, maxWidth = 1200, quality = 0.8) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (e) => {
      const img = new Image();
      img.src = e.target.result;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let { width, height } = img;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob((blob) => {
          if (!blob) return reject(new Error("Erreur de compression"));
          const newFileName = file.name.replace(/\.[^/.]+$/, "") + ".webp";
          const compressedFile = new File([blob], newFileName, { type: 'image/webp' });
          resolve({ file: compressedFile, preview: URL.createObjectURL(blob) });
        }, 'image/webp', quality);
      };
      img.onerror = (err) => reject(err);
    };
    reader.onerror = (err) => reject(err);
  });
};

/* ── COMPOSANTS UI ── */
function StatCard({ title, value, icon: Icon, color }) {
  return (
    <div style={{ background: C.white, borderRadius: "16px", padding: "20px 22px", border: "1px solid #e6edef", boxShadow: "0 1px 2px rgba(17,76,90,0.04)", display: "flex", flexDirection: "column", gap: "14px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px" }}>
        <p style={{ fontSize: "13px", fontWeight: 600, color: C.gray, margin: 0 }}>{title}</p>
        <div style={{ width: "34px", height: "34px", borderRadius: "10px", background: color + "20", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <Icon size={17} style={{ color: color }} />
        </div>
      </div>
      <h3 style={{ fontSize: "30px", fontWeight: 900, color: C.teal, lineHeight: 1, margin: 0 }}>{value}</h3>
    </div>
  );
}

function FilterDropdown({ value, onChange, options, defaultLabel }) {
  const [isOpen, setIsOpen] = useState(false);
  const selectedOpt = options.find(o => o.value === value);
  const displayLabel = selectedOpt ? selectedOpt.label : defaultLabel;

  return (
    <div style={{ position: "relative" }}>
      <div onClick={() => setIsOpen(!isOpen)} style={{ padding: "10px 14px", borderRadius: "10px", border: `1px solid ${isOpen ? C.yellow : C.lightGray}`, background: C.white, fontSize: "13px", color: C.teal, fontWeight: 700, display: "flex", alignItems: "center", gap: "16px", cursor: "pointer", transition: "all 0.2s", boxShadow: isOpen ? "0 4px 12px rgba(255, 200, 1, 0.15)" : "none" }}>
        <span>{displayLabel}</span>
        <ChevronDown size={14} style={{ transform: isOpen ? "rotate(180deg)" : "rotate(0)", transition: "transform 0.2s", color: C.gray }} />
      </div>
      {isOpen && (
        <div style={{ position: "absolute", top: "100%", left: 0, minWidth: "100%", marginTop: "8px", background: C.white, borderRadius: "12px", boxShadow: "0 10px 25px rgba(0,0,0,0.1)", zIndex: 50, overflow: "hidden", border: `1px solid ${C.lightGray}`, whiteSpace: "nowrap" }}>
          <div onClick={() => { onChange(""); setIsOpen(false); }} style={{ padding: "12px 16px", fontSize: "13px", fontWeight: 700, color: value === "" ? C.teal : C.gray, cursor: "pointer", background: value === "" ? C.arctic : "transparent" }} onMouseOver={e => e.currentTarget.style.background = C.arctic} onMouseOut={e => e.currentTarget.style.background = value === "" ? C.arctic : "transparent"}>{defaultLabel}</div>
          {options.map(opt => (
            <div key={opt.value} onClick={() => { onChange(opt.value); setIsOpen(false); }} style={{ padding: "12px 16px", fontSize: "13px", fontWeight: 600, color: C.teal, cursor: "pointer", background: value === opt.value ? C.arctic : "transparent" }} onMouseOver={e => e.currentTarget.style.background = C.arctic} onMouseOut={e => e.currentTarget.style.background = value === opt.value ? C.arctic : "transparent"}>{opt.label}</div>
          ))}
        </div>
      )}
    </div>
  );
}

function CustomSelect({ name, label, options, defaultValue }) {
  const [isOpen, setIsOpen] = useState(false);
  const initialOption = options.find(o => o.value === defaultValue) || options[0];
  const [selected, setSelected] = useState(initialOption);

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "6px", position: "relative" }}>
      <label style={{ fontSize: "11px", fontWeight: 700, color: C.gray, textTransform: "uppercase" }}>{label}</label>
      <input type="hidden" name={name} value={selected.value} />
      <div onClick={() => setIsOpen(!isOpen)} style={{ padding: "12px 16px", borderRadius: "12px", border: `1px solid ${isOpen ? C.yellow : C.lightGray}`, background: C.arctic, fontSize: "13px", color: C.teal, fontWeight: 600, display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer" }}>
        <span style={{ display: "flex", alignItems: "center", gap: "8px" }}>{selected.icon && <selected.icon size={14} color={selected.color || C.teal} />}{selected.label}</span>
        <ChevronDown size={14} style={{ transform: isOpen ? "rotate(180deg)" : "rotate(0)" }} />
      </div>
      {isOpen && (
        <div style={{ position: "absolute", top: "100%", left: 0, right: 0, marginTop: "8px", background: C.white, borderRadius: "12px", boxShadow: "0 10px 25px rgba(0,0,0,0.1)", zIndex: 10, overflow: "hidden", border: `1px solid ${C.lightGray}` }}>
          {options.map((opt) => (
            <div key={opt.value} onClick={() => { setSelected(opt); setIsOpen(false); }} style={{ padding: "12px 16px", fontSize: "13px", fontWeight: 600, color: C.teal, cursor: "pointer", display: "flex", alignItems: "center", gap: "8px" }}>
              {opt.icon && <opt.icon size={14} color={opt.color || C.teal} />}{opt.label}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// 🖼️ Modale de recadrage : viewport fixe (ratio imposé), l'image se déplace/zoome dedans.
// À la validation, la zone visible est "cuite" dans un nouveau fichier (vrai rognage, pas
// juste un object-position CSS).
function ImageCropModal({ src, ratio = 2, onCancel, onConfirm }) {
  const VIEW_W = 640;
  const VIEW_H = Math.round(VIEW_W / ratio);
  const imgRef = useRef(null);
  const [natural, setNatural] = useState(null); // { w, h }
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 }); // top-left de l'image affichée, en px du viewport
  const dragState = useRef(null);

  const baseScale = natural ? Math.max(VIEW_W / natural.w, VIEW_H / natural.h) : 1;
  const scale = baseScale * zoom;
  const dispW = natural ? natural.w * scale : 0;
  const dispH = natural ? natural.h * scale : 0;

  const clampPan = (p, w = dispW, h = dispH) => ({
    x: Math.min(0, Math.max(VIEW_W - w, p.x)),
    y: Math.min(0, Math.max(VIEW_H - h, p.y)),
  });

  const handleImgLoad = () => {
    const img = imgRef.current;
    if (!img) return;
    const w = img.naturalWidth, h = img.naturalHeight;
    setNatural({ w, h });
    const s = Math.max(VIEW_W / w, VIEW_H / h);
    setPan({ x: (VIEW_W - w * s) / 2, y: (VIEW_H - h * s) / 2 });
  };

  const handleZoom = (z) => {
    const newZoom = Math.max(1, Math.min(4, z));
    if (!natural) { setZoom(newZoom); return; }
    const newScale = baseScale * newZoom;
    // Zoome depuis le centre du viewport pour rester intuitif
    const cx = VIEW_W / 2, cy = VIEW_H / 2;
    const ratioScale = newScale / scale;
    const next = { x: cx - (cx - pan.x) * ratioScale, y: cy - (cy - pan.y) * ratioScale };
    setZoom(newZoom);
    setPan(clampPan(next, natural.w * newScale, natural.h * newScale));
  };

  const handlePointerDown = (e) => {
    dragState.current = { startX: e.clientX, startY: e.clientY, pan };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const handlePointerMove = (e) => {
    if (!dragState.current) return;
    const dx = e.clientX - dragState.current.startX;
    const dy = e.clientY - dragState.current.startY;
    setPan(clampPan({ x: dragState.current.pan.x + dx, y: dragState.current.pan.y + dy }));
  };
  const handlePointerUp = () => { dragState.current = null; };

  const handleConfirm = () => {
    if (!natural) return;
    const srcX = -pan.x / scale;
    const srcY = -pan.y / scale;
    const srcW = VIEW_W / scale;
    const srcH = VIEW_H / scale;
    const outW = 1200, outH = Math.round(1200 / ratio);
    const canvas = document.createElement("canvas");
    canvas.width = outW; canvas.height = outH;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(imgRef.current, srcX, srcY, srcW, srcH, 0, 0, outW, outH);
    canvas.toBlob((blob) => {
      if (!blob) return;
      const file = new File([blob], "couverture-rognee.webp", { type: "image/webp" });
      onConfirm({ file, preview: URL.createObjectURL(blob) });
    }, "image/webp", 0.85);
  };

  return (
    <PagePleine onClose={onCancel} z={10000}>
      <div style={{ background: C.white, borderRadius: "20px", padding: "20px", display: "flex", flexDirection: "column", gap: "14px", maxWidth: "calc(100vw - 40px)" }}>
        <p style={{ fontSize: "14px", fontWeight: 800, color: C.teal }}>Rogner l'image de couverture</p>
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          style={{ width: VIEW_W, maxWidth: "100%", aspectRatio: `${ratio} / 1`, borderRadius: "12px", overflow: "hidden", position: "relative", background: "#000", cursor: "grab", touchAction: "none" }}
        >
          <img
            ref={imgRef}
            src={src}
            crossOrigin="anonymous"
            onLoad={handleImgLoad}
            alt="À rogner"
            draggable={false}
            style={{ position: "absolute", left: pan.x, top: pan.y, width: dispW || "auto", height: dispH || "auto", maxWidth: "none", userSelect: "none", pointerEvents: "none" }}
          />
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <span style={{ fontSize: "11px", color: C.gray, fontWeight: 700 }}>Zoom</span>
          <input type="range" min="1" max="4" step="0.05" value={zoom} onChange={(e) => handleZoom(parseFloat(e.target.value))} style={{ flex: 1 }} />
        </div>
        <p style={{ fontSize: "11px", color: C.gray, margin: 0 }}>Glissez l'image pour la repositionner, ajustez le zoom pour cadrer.</p>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
          <button type="button" onClick={onCancel} style={{ background: "none", border: "none", color: C.gray, fontWeight: 700, cursor: "pointer", padding: "10px 16px" }}>Annuler</button>
          <button type="button" onClick={handleConfirm} disabled={!natural} style={{ background: C.yellow, color: C.teal, border: "none", borderRadius: "12px", padding: "10px 20px", fontWeight: 800, cursor: "pointer" }}>Valider le rognage</button>
        </div>
      </div>
    </PagePleine>
  );
}

function ImageUpload({ defaultValue, onImageCompressed, showFocalPoint = false, focalDefault = { x: 50, y: 50 }, cropRatio = 2 }) {
  const [preview, setPreview] = useState(defaultValue || null);
  const [isCompressing, setIsCompressing] = useState(false);
  const [focal, setFocal] = useState(focalDefault);
  const [cropping, setCropping] = useState(false);
  const fileInputRef = useRef(null);

  const handleImageChange = async (e) => {
    const file = e.target.files[0];
    if (file) {
      setIsCompressing(true);
      try {
        const { file: webpFile, preview: webpPreview } = await compressToWebP(file);
        setPreview(webpPreview);
        onImageCompressed(webpFile);
      } catch (error) { console.error(error); }
      setIsCompressing(false);
    }
  };

  const handleCropConfirm = ({ file, preview: croppedPreview }) => {
    setPreview(croppedPreview);
    setFocal({ x: 50, y: 50 }); // l'image est désormais déjà cadrée exactement au bon ratio
    onImageCompressed(file);
    setCropping(false);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
      <label style={{ fontSize: "11px", fontWeight: 700, color: C.gray, textTransform: "uppercase" }}>Image de couverture</label>
      {showFocalPoint && <input type="hidden" name="imageFocalX" value={focal.x} />}
      {showFocalPoint && <input type="hidden" name="imageFocalY" value={focal.y} />}
      <div
        onClick={() => !preview && fileInputRef.current?.click()}
        style={{ width: "100%", aspectRatio: showFocalPoint ? `${cropRatio} / 1` : undefined, height: showFocalPoint ? undefined : "160px", borderRadius: "16px", border: `2px dashed ${preview ? "transparent" : C.lightGray}`, background: C.arctic, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", cursor: preview ? "default" : "pointer", position: "relative", overflow: "hidden" }}
      >
        <input type="file" accept="image/*" ref={fileInputRef} onChange={handleImageChange} style={{ display: "none" }} />
        {isCompressing ? (
          <p style={{ fontSize: "13px", fontWeight: 700, color: C.saffron }}>Compression WebP... ⚡</p>
        ) : preview ? (
          <>
            <img src={preview} alt="Aperçu" style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: showFocalPoint ? `${focal.x}% ${focal.y}%` : undefined }} />
            {showFocalPoint && (
              <div style={{ position: "absolute", top: "10px", right: "10px", display: "flex", gap: "8px" }}>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); setCropping(true); }}
                  style={{ background: "rgba(17,76,90,0.85)", color: "white", border: "none", borderRadius: "999px", padding: "6px 12px", fontSize: "11px", fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: "6px" }}
                >
                  <Crop size={12} /> Rogner
                </button>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
                  style={{ background: "rgba(17,76,90,0.85)", color: "white", border: "none", borderRadius: "999px", padding: "6px 12px", fontSize: "11px", fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: "6px" }}
                >
                  <UploadCloud size={12} /> Changer
                </button>
              </div>
            )}
          </>
        ) : (
          <><UploadCloud size={32} color={C.gray} style={{ marginBottom: "8px" }} /><p style={{ fontSize: "13px", fontWeight: 700, color: C.teal }}>Cliquez pour uploader (1200px max)</p></>
        )}
      </div>
      {showFocalPoint && preview && (
        <p style={{ fontSize: "11px", color: C.gray }}>Format {cropRatio === 2 ? "4:2" : `${cropRatio}:1`} sur le site. Utilisez « Rogner » pour choisir précisément la zone affichée.</p>
      )}
      {cropping && preview && (
        <ImageCropModal src={preview} ratio={cropRatio} onCancel={() => setCropping(false)} onConfirm={handleCropConfirm} />
      )}
    </div>
  );
}

function GalleryUpload({ defaultValues = [], onImagesCompressed }) {
  const [items, setItems] = useState(
    (defaultValues || []).map((src, i) => ({ key: `old-${i}`, preview: src, file: null }))
  );
  const [isCompressing, setIsCompressing] = useState(false);
  const [dragOver, setDragOver] = useState(null);
  const fileInputRef = useRef(null);
  const dragIndex = useRef(null);

  const syncFiles = (list) => onImagesCompressed(list.filter((it) => it.file).map((it) => it.file));

  const handleImagesChange = async (e) => {
    const selectedFiles = Array.from(e.target.files);
    if (!selectedFiles.length) return;
    if (items.length + selectedFiles.length > 10) return alert("10 photos maximum.");
    setIsCompressing(true);
    const added = [];
    for (const file of selectedFiles) {
      try {
        const { file: webpFile, preview } = await compressToWebP(file, 1000);
        added.push({ key: `new-${Date.now()}-${Math.random().toString(36).slice(2)}`, preview, file: webpFile });
      } catch (err) { console.error(err); }
    }
    const next = [...items, ...added];
    setItems(next); syncFiles(next);
    setIsCompressing(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removeImage = (index) => {
    const next = items.filter((_, i) => i !== index);
    setItems(next); syncFiles(next);
  };

  const handleDrop = (toIndex) => {
    const from = dragIndex.current;
    dragIndex.current = null;
    setDragOver(null);
    if (from == null || from === toIndex) return;
    const next = [...items];
    const [moved] = next.splice(from, 1);
    next.splice(toIndex, 0, moved);
    setItems(next); syncFiles(next);
  };

  // Ordre transmis au serveur : URL pour les anciennes, __new__N pour les nouvelles
  let newIdx = 0;
  const ordre = items.map((it) => (it.file ? `__new__${newIdx++}` : it.preview));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
      <label style={{ fontSize: "11px", fontWeight: 700, color: C.gray, textTransform: "uppercase" }}>Galerie Photos ({items.length}/10) — glissez-déposez pour réordonner</label>

      <input type="hidden" name="galerieOrdre" value={JSON.stringify(ordre)} />

      <div style={{ display: "flex", flexWrap: "wrap", gap: "12px" }}>
        {items.map((it, i) => (
          <div
            key={it.key}
            draggable
            onDragStart={() => { dragIndex.current = i; }}
            onDragEnd={() => { dragIndex.current = null; setDragOver(null); }}
            onDragOver={(e) => { e.preventDefault(); if (dragOver !== i) setDragOver(i); }}
            onDrop={(e) => { e.preventDefault(); handleDrop(i); }}
            style={{
              width: "80px", height: "80px", borderRadius: "12px", overflow: "hidden", position: "relative",
              border: `2px solid ${dragOver === i ? C.yellow : C.lightGray}`, cursor: "grab",
            }}
          >
            <img src={it.preview} draggable={false} style={{ width: "100%", height: "100%", objectFit: "cover", pointerEvents: "none" }} alt="galerie" />
            <span style={{ position: "absolute", bottom: "3px", left: "3px", background: "rgba(0,0,0,0.55)", color: "#fff", fontSize: "10px", fontWeight: 800, borderRadius: "6px", padding: "0 5px" }}>{i + 1}</span>
            <button type="button" onClick={() => removeImage(i)} style={{ position: "absolute", top: "4px", right: "4px", background: "rgba(0,0,0,0.5)", border: "none", borderRadius: "50%", width: "20px", height: "20px", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "white" }}><X size={12} /></button>
          </div>
        ))}
        {items.length < 10 && (
          <div onClick={() => fileInputRef.current?.click()} style={{ width: "80px", height: "80px", borderRadius: "12px", border: `2px dashed ${C.gray}`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", cursor: "pointer", background: C.arctic }}>
            <input type="file" multiple accept="image/*" ref={fileInputRef} onChange={handleImagesChange} style={{ display: "none" }} />
            {isCompressing ? <Clock size={20} color={C.saffron} className="animate-spin" /> : <UploadCloud size={20} color={C.gray} />}
          </div>
        )}
      </div>
    </div>
  );
}

/* ── ÉDITEUR DE TEXTE RICHE (Gras, Italique, Souligné, Listes) ── */
function RichTextToolbarButton({ onClick, title, children }) {
  return (
    <button
      type="button"
      title={title}
      onMouseDown={(e) => e.preventDefault()} // ⚡ Empêche la perte de focus/sélection dans l'éditeur
      onClick={onClick}
      style={{ width: "28px", height: "28px", borderRadius: "6px", border: "none", background: "transparent", color: C.teal, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
      onMouseOver={(e) => e.currentTarget.style.background = C.lightGray}
      onMouseOut={(e) => e.currentTarget.style.background = "transparent"}
    >
      {children}
    </button>
  );
}

// Tailles proposées dans le sélecteur (correspond à la taille réelle en pixels affichée sur le site)
const RICH_TEXT_FONT_SIZES = [
  { value: "12", label: "Petit" },
  { value: "13", label: "Normal" },
  { value: "16", label: "Moyen" },
  { value: "19", label: "Grand" },
  { value: "24", label: "Très grand" },
];

function RichTextEditor({ name, label, defaultValue, placeholder }) {
  const editorRef = useRef(null);
  const [html, setHtml] = useState(defaultValue || "");
  const [isEmpty, setIsEmpty] = useState(!defaultValue);

  // ⚡ On initialise le contenu UNE SEULE FOIS via le DOM (pattern "non contrôlé"),
  // pour ne jamais laisser React retoucher le HTML pendant que l'utilisateur tape.
  useEffect(() => {
    if (editorRef.current) {
      editorRef.current.innerHTML = defaultValue || "";
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const syncState = () => {
    const content = editorRef.current?.innerHTML || "";
    setHtml(content);
    setIsEmpty(!editorRef.current?.textContent?.trim());
  };

  const exec = (command, value = null) => {
    editorRef.current?.focus();
    document.execCommand(command, false, value);
    syncState();
  };

  // 📋 Coller en texte brut par défaut (Word, Google Docs… n'importent pas leur mise en forme
  // ni leurs couleurs) — on garde uniquement les retours à la ligne.
  const handlePaste = (e) => {
    e.preventDefault();
    const texte = e.clipboardData.getData("text/plain");
    document.execCommand("insertText", false, texte);
    syncState();
  };

  // 🔤 Taille de police : execCommand("fontSize") ne sait faire que 7 tailles fixes (1-7),
  // on applique donc directement un <span style="font-size:…"> sur la sélection.
  const appliquerTaille = (px) => {
    editorRef.current?.focus();
    document.execCommand("fontSize", false, "7"); // crée des <font size="7"> ciblables…
    editorRef.current?.querySelectorAll('font[size="7"]').forEach((el) => {
      const span = document.createElement("span");
      span.style.fontSize = `${px}px`;
      span.innerHTML = el.innerHTML;
      el.replaceWith(span);
    });
    syncState();
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
      {label && <label style={{ fontSize: "11px", fontWeight: 700, color: C.gray, textTransform: "uppercase" }}>{label}</label>}
      <input type="hidden" name={name} value={html} />
      <div style={{ border: `1px solid ${C.lightGray}`, borderRadius: "12px", overflow: "hidden", position: "relative" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "2px", padding: "6px 8px", background: C.arctic, borderBottom: `1px solid ${C.lightGray}`, flexWrap: "wrap" }}>
          <select
            onMouseDown={(e) => e.stopPropagation()}
            onChange={(e) => { if (e.target.value) appliquerTaille(e.target.value); e.target.value = ""; }}
            defaultValue=""
            title="Taille du texte"
            style={{ height: "28px", borderRadius: "6px", border: `1px solid ${C.lightGray}`, background: C.white, color: C.teal, fontSize: "12px", cursor: "pointer", padding: "0 4px" }}
          >
            <option value="" disabled>Taille…</option>
            {RICH_TEXT_FONT_SIZES.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
          <div style={{ width: "1px", height: "18px", background: C.lightGray, margin: "0 4px" }} />
          <RichTextToolbarButton title="Gras" onClick={() => exec("bold")}><Bold size={14} /></RichTextToolbarButton>
          <RichTextToolbarButton title="Italique" onClick={() => exec("italic")}><Italic size={14} /></RichTextToolbarButton>
          <RichTextToolbarButton title="Souligné" onClick={() => exec("underline")}><Underline size={14} /></RichTextToolbarButton>
          <div style={{ width: "1px", height: "18px", background: C.lightGray, margin: "0 4px" }} />
          <RichTextToolbarButton title="Aligner à gauche" onClick={() => exec("justifyLeft")}><AlignLeft size={14} /></RichTextToolbarButton>
          <RichTextToolbarButton title="Centrer" onClick={() => exec("justifyCenter")}><AlignCenter size={14} /></RichTextToolbarButton>
          <RichTextToolbarButton title="Aligner à droite" onClick={() => exec("justifyRight")}><AlignRight size={14} /></RichTextToolbarButton>
          <div style={{ width: "1px", height: "18px", background: C.lightGray, margin: "0 4px" }} />
          <RichTextToolbarButton title="Liste à puces" onClick={() => exec("insertUnorderedList")}><List size={14} /></RichTextToolbarButton>
          <RichTextToolbarButton title="Liste numérotée" onClick={() => exec("insertOrderedList")}><ListOrdered size={14} /></RichTextToolbarButton>
        </div>
        <div style={{ position: "relative" }}>
          {isEmpty && placeholder && (
            <div style={{ position: "absolute", top: "12px", left: "12px", fontSize: "13px", color: C.gray, pointerEvents: "none" }}>
              {placeholder}
            </div>
          )}
          <div
            ref={editorRef}
            contentEditable
            suppressContentEditableWarning
            onInput={syncState}
            onBlur={syncState}
            onPaste={handlePaste}
            className="rich-text-editor-content"
            style={{ padding: "12px", minHeight: "120px", fontSize: "13px", lineHeight: 1.7, outline: "none", fontFamily: "inherit", color: C.teal }}
          />
        </div>
      </div>
      <style>{`
        .rich-text-editor-content ul, .rich-text-editor-content ol { padding-left: 20px; margin: 8px 0; }
        .rich-text-editor-content li { margin-bottom: 4px; }
        .rich-text-editor-content b, .rich-text-editor-content strong { font-weight: 800; }
        .rich-text-editor-content i, .rich-text-editor-content em { font-style: italic; }
      `}</style>
    </div>
  );
}

/* ── MODALE CRÉATION SÉJOUR AVEC ÉDITEUR DE FORMULAIRE ── */
function ModalSejour({ sejourData, setSejourEnEdition, isSubmitting, setIsSubmitting }) {
  const isEditing = sejourData !== "nouveau" && sejourData !== "nouveau-senior";
  const defaultAge = sejourData === "nouveau-senior" ? "Séniors" : "";
  
  const [tab, setTab] = useState("infos");
  const [tarifs, setTarifs] = useState(() => {
    const principal = { montant: isEditing && sejourData.prix != null ? String(sejourData.prix) : "", label: isEditing ? (sejourData.prixLabel || "") : "" };
    const supp = (isEditing && Array.isArray(sejourData.tarifs) ? sejourData.tarifs : []).map((t) => ({ montant: String(t?.montant ?? ""), label: t?.label || "" }));
    return [principal, ...supp];
  });
  const updateTarif = (i, key, val) => setTarifs((prev) => prev.map((t, idx) => (idx === i ? { ...t, [key]: val } : t)));
  const addTarif = () => setTarifs((prev) => [...prev, { montant: "", label: "" }]);
  const removeTarif = (i) => setTarifs((prev) => prev.filter((_, idx) => idx !== i));
  const [compressedImage, setCompressedImage] = useState(null);
  const [vdmActive, setVdmActive] = useState(isEditing ? !!sejourData.reductionVdmActive : false);
  const [vdmType, setVdmType] = useState(isEditing ? (sejourData.reductionVdmType || "montant") : "montant");
  const [galleryFiles, setGalleryFiles] = useState([]);
  const [documentsRequis, setDocumentsRequis] = useState(
    isEditing && sejourData.documentsRequis ? sejourData.documentsRequis : []
  );

  const DEFAULT_FORM = [
    { id: "1", type: "section", label: "Informations du représentant légal", required: false },
    { id: "2", type: "text", label: "Nom", required: true },
    { id: "3", type: "text", label: "Prénom", required: true },
    { id: "4", type: "email", label: "Adresse Email", required: true },
    { id: "5", type: "tel", label: "Téléphone n°1", required: true },
    { id: "6", type: "tel", label: "Téléphone n°2", required: false },
    { id: "28", type: "text", label: "Adresse postale (rue, code postal, ville)", required: true },
    { id: "7", type: "text", label: "N° de Sécurité Sociale", required: true },
    { id: "8", type: "text", label: "N° de Police d'assurance", required: true },
    { id: "9", type: "text", label: "Compagnie d'assurance", required: true },

    { id: "10", type: "section", label: "Informations du participant", required: false },
    { id: "11", type: "text", label: "Nom et Prénom de l'enfant", required: true },
    { id: "12", type: "date", label: "Date de naissance", required: true },
    { id: "13", type: "textarea", label: "Allergies ou informations médicales importantes", required: false },

    { id: "14", type: "section", label: "Autorisations", required: false },
    { id: "15", type: "checkbox", label: "J'autorise mon enfant à participer au séjour organisé par Make Your Moment.", required: true },
    { id: "16", type: "checkbox", label: "J'autorise mon enfant à être véhiculé durant le séjour, le cas échéant, par le ou la directrice du séjour.", required: true },
    { id: "17", type: "checkbox", label: "J'autorise les responsables du séjour à prendre toutes les dispositions qu'ils jugeraient utiles en cas d'urgence relative à l'état de santé de mon enfant.", required: true },
    { id: "18", type: "checkbox", label: "J'autorise l'administration de paracétamol en cas de nécessité et d'arnica en cas de chute, choc, contusion ou hématome.", required: true },
    { id: "19", type: "checkbox", label: "Je m'engage à rembourser l'intégralité des frais médicaux et pharmaceutiques éventuellement déboursés par Make Your Moment.", required: true },
    { id: "20", type: "checkbox", label: "J'autorise l'utilisation de l'image de mon enfant (photos & vidéos) liée au séjour, à titre gracieux, pour permettre aux familles de suivre le déroulement du séjour, pour la réalisation de plaquettes d'informations et pour le site de l'association.", required: true },

    { id: "21", type: "section", label: "Assurance annulation (partenaire MAIF)", required: false },
    { id: "22", type: "info", label: "Vous avez la possibilité de souscrire à une assurance annulation auprès de notre partenaire MAIF. Le prix de cette assurance est de {{ASSURANCE}}€, à ajouter au prix du séjour, et doit être souscrite au moment de l'inscription.\nEn cas d'annulation sous conditions, Make Your Moment retient 25% du montant du séjour ; le reste (après remboursement MAIF) vous est remboursé à la date de l'annulation.", required: false },
    { id: "23", type: "select", label: "Souscrire à cette assurance ?", required: true, options: "Oui, Non" },

    { id: "24", type: "section", label: "Paiement", required: false },
    { id: "25", type: "info", label: "Chèque : à l'ordre de \"{{TITULAIRE}}\", à envoyer à {{TITULAIRE}} - {{ADRESSE}}. Paiement en 3 fois autorisé.\nCarte bancaire : paiement en ligne via une plateforme du Crédit Mutuel (5€ de frais). Un lien vous sera envoyé.\nVirement : IBAN {{IBAN}}, libellé au nom et prénom du participant.\nChèques ANCV : à envoyer à {{TITULAIRE}} - {{ADRESSE}}.\nEspèces : nous contacter.", required: false },
    { id: "26", type: "select", label: "Comment souhaitez-vous régler ?", required: true, options: "Chèque, Carte bancaire, Virement bancaire, Chèques ANCV, Espèces" },
    { id: "27", type: "checkbox", label: "J'accepte, après en avoir pris connaissance, les modalités de paiement et d'annulation.", required: true },
  ];
  
  const [formFields, setFormFields] = useState(() => {
    try { return (isEditing && sejourData.formSchema) ? JSON.parse(sejourData.formSchema) : DEFAULT_FORM; }
    catch(e) { return DEFAULT_FORM; }
  });

  const addField = (type) => {
    const newField = { id: Date.now().toString(), type, label: type === 'section' ? "Nouvelle Section" : "Nouveau champ", required: false };
    if (type === 'select') newField.options = "Option 1, Option 2";
    setFormFields([...formFields, newField]);
  };

  const updateField = (id, key, value) => {
    setFormFields(formFields.map(f => f.id === id ? { ...f, [key]: value } : f));
  };

  const removeField = (id) => {
    setFormFields(formFields.filter(f => f.id !== id));
  };

  const moveField = (index, dir) => {
    if ((dir === -1 && index === 0) || (dir === 1 && index === formFields.length - 1)) return;
    const newFields = [...formFields];
    const temp = newFields[index];
    newFields[index] = newFields[index + dir];
    newFields[index + dir] = temp;
    setFormFields(newFields);
  };

  return (
    <PagePleine onClose={() => setSejourEnEdition(null)} z={9999}>
      <div className="pp-wide" style={{ background: C.white, width: "100%", borderRadius: "24px", padding: "32px", position: "relative" }}>
        
        
        <h2 style={{ fontSize: "22px", fontWeight: 900, color: C.teal, marginBottom: "20px" }}>
          {isEditing ? "Modifier le séjour" : (sejourData === "nouveau-senior" ? "Créer une sortie Sénior" : "Créer un nouveau séjour")}
        </h2>

        {/* NAVIGATION DES ONGLETS */}
        <div style={{ display: "flex", borderBottom: `2px solid ${C.arctic}`, marginBottom: "24px" }}>
          {[
            { id: "infos", label: "Infos de base" },
            { id: "details", label: "Détails & Galerie" },
            { id: "form", label: "Formulaire d'inscription" },
            { id: "documents", label: "Documents requis" }
          ].map(t => (
            <button key={t.id} type="button" onClick={() => setTab(t.id)} style={{
              padding: "12px 20px", fontSize: "13px", fontWeight: 800, border: "none", background: "transparent", cursor: "pointer", transition: "all 0.2s",
              color: tab === t.id ? C.teal : C.gray,
              borderBottom: tab === t.id ? `3px solid ${C.yellow}` : "3px solid transparent",
              transform: "translateY(2px)"
            }}>
              {t.label}
            </button>
          ))}
        </div>
        
        <form action={async (formData) => {
          setIsSubmitting(true);
          if (compressedImage) formData.set("image", compressedImage);
          galleryFiles.forEach((file) => { formData.append("galerie", file); });

          // ⚡ ON INJECTE LE FORMULAIRE JSON DANS UN CHAMP CACHÉ
          formData.set("formSchema", JSON.stringify(formFields));
          formData.set("documentsRequis", JSON.stringify(documentsRequis));

          // ⚡ Tarification : 1er = tarif principal (prix + prixLabel), suivants = tarifs[]
          formData.set("prix", tarifs[0]?.montant || "0");
          formData.set("prixLabel", tarifs[0]?.label || "");
          formData.set("tarifsSupp", JSON.stringify(
            tarifs.slice(1)
              .filter((t) => t.montant !== "" && !Number.isNaN(parseFloat(t.montant)))
              .map((t) => ({ label: (t.label || "").trim() || "Tarif", montant: parseFloat(t.montant) }))
          ));

          if (isEditing) { await modifierSejour(sejourData.id, formData); }
          else { await creerSejour(formData); }
          
          setIsSubmitting(false);
          setSejourEnEdition(null);
        }} style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          
          {/* ── ONGLET 1 : INFOS DE BASE ── */}
          <div className="cols-2 stack20" style={{ display: tab === "infos" ? "block" : "none" }}>
            <ImageUpload defaultValue={isEditing ? sejourData.imageUrl : null} onImageCompressed={setCompressedImage} showFocalPoint focalDefault={{ x: isEditing ? (sejourData.imageFocalX ?? 50) : 50, y: isEditing ? (sejourData.imageFocalY ?? 50) : 50 }} />

            <div style={{ display: "flex", gap: "16px", flexWrap: "wrap" }}>
              <input type="text" name="titre" defaultValue={isEditing ? sejourData.titre : ""} required placeholder="Titre du séjour" style={{ flex: 1, minWidth: "160px", padding: "12px", borderRadius: "12px", border: `1px solid ${C.lightGray}` }} />
              <input type="text" name="tranchesAge" defaultValue={isEditing ? sejourData.tranchesAge : defaultAge} placeholder="Âges (ex: 6-12 ans)" style={{ flex: 1, minWidth: "160px", padding: "12px", borderRadius: "12px", border: `1px solid ${C.lightGray}` }} />
            </div>

            <div style={{ display: "flex", gap: "16px", flexWrap: "wrap" }}>
               <input type="text" name="lieu" defaultValue={isEditing ? sejourData.lieu : ""} placeholder="Lieu (Ville, Région)" style={{ flex: 1, minWidth: "160px", padding: "12px", borderRadius: "12px", border: `1px solid ${C.lightGray}` }} />
               <input type="number" name="places" defaultValue={isEditing ? sejourData.places : ""} placeholder="Nb. de places" style={{ width: "140px", padding: "12px", borderRadius: "12px", border: `1px solid ${C.lightGray}` }} />
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <label style={{ fontSize: "11px", fontWeight: 700, color: C.gray, textTransform: "uppercase" }}>Tarification (€)</label>
              {tarifs.map((t, i) => (
                <div key={i} style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                  <input type="number" min="0" value={t.montant} onChange={(e) => updateTarif(i, "montant", e.target.value)} placeholder="Prix" style={{ width: "110px", padding: "12px", borderRadius: "12px", border: `1px solid ${C.lightGray}` }} />
                  <input type="text" value={t.label} onChange={(e) => updateTarif(i, "label", e.target.value)} placeholder={i === 0 ? "Libellé du tarif principal (optionnel)" : "Libellé (ex: Chambre simple)"} style={{ flex: 1, minWidth: "140px", padding: "12px", borderRadius: "12px", border: `1px solid ${C.lightGray}` }} />
                  {i > 0 && (
                    <button type="button" onClick={() => removeTarif(i)} title="Retirer ce tarif" style={{ background: "#fee2e2", border: "none", width: "36px", height: "36px", borderRadius: "10px", cursor: "pointer", color: "#991b1b", flexShrink: 0, fontSize: "16px", fontWeight: 800 }}>×</button>
                  )}
                </div>
              ))}
              <button type="button" onClick={addTarif} style={{ alignSelf: "flex-start", background: "none", border: `1px dashed ${C.gray}`, color: C.gray, padding: "10px 16px", borderRadius: "12px", fontSize: "12px", cursor: "pointer" }}>+ Ajouter un tarif</button>
              <p style={{ fontSize: "11px", color: C.gray }}>Le 1er tarif est le prix principal affiché. Les suivants apparaissent en dessous avec leur libellé (comme le tarif Val-de-Marne).</p>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "10px", background: C.arctic, borderRadius: "12px", padding: "14px 16px" }}>
              <label style={{ display: "flex", alignItems: "center", gap: "10px", cursor: "pointer" }}>
                <input type="checkbox" name="reductionVdmActive" checked={vdmActive} onChange={(e) => setVdmActive(e.target.checked)} style={{ width: "16px", height: "16px", cursor: "pointer" }} />
                <span style={{ fontSize: "13px", fontWeight: 800, color: C.teal }}>🏷️ Activer le tarif « Habitant du Val-de-Marne &amp; partenaires »</span>
              </label>
              <p style={{ fontSize: "11px", color: C.gray, margin: 0 }}>Désactivé par défaut : les anciens séjours n'affichent pas ce tarif. À activer séjour par séjour.</p>

              {vdmActive && (
                <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
                  <div style={{ display: "flex", borderRadius: "10px", overflow: "hidden", border: `1px solid ${C.lightGray}` }}>
                    <button type="button" onClick={() => setVdmType("montant")} style={{ padding: "10px 14px", border: "none", cursor: "pointer", fontWeight: 800, fontSize: "13px", background: vdmType === "montant" ? C.teal : C.white, color: vdmType === "montant" ? C.white : C.gray }}>€</button>
                    <button type="button" onClick={() => setVdmType("pourcentage")} style={{ padding: "10px 14px", border: "none", cursor: "pointer", fontWeight: 800, fontSize: "13px", background: vdmType === "pourcentage" ? C.teal : C.white, color: vdmType === "pourcentage" ? C.white : C.gray }}>%</button>
                  </div>
                  <input type="hidden" name="reductionVdmType" value={vdmType} />
                  <input type="number" min="0" step="0.01" name="reductionVdmValeur" defaultValue={isEditing ? (sejourData.reductionVdmValeur ?? 100) : 100} style={{ width: "120px", padding: "12px", borderRadius: "12px", border: `1px solid ${C.lightGray}` }} />
                  <span style={{ fontSize: "12px", color: C.gray }}>{vdmType === "montant" ? "€ de réduction sur le tarif principal" : "% de réduction sur le tarif principal"}</span>
                </div>
              )}
            </div>


            <label style={{ display: "flex", alignItems: "flex-start", gap: "10px", background: C.arctic, borderRadius: "12px", padding: "14px 16px", cursor: "pointer" }}>
              <input type="checkbox" name="gestionChambres" defaultChecked={isEditing ? !!sejourData.gestionChambres : false} style={{ width: "16px", height: "16px", marginTop: "2px", cursor: "pointer" }} />
              <span>
                <span style={{ display: "block", fontSize: "13px", fontWeight: 800, color: C.teal }}>🛏️ Activer la gestion des chambres</span>
                <span style={{ display: "block", fontSize: "11px", color: C.gray, marginTop: "2px" }}>Ajoute un bouton « Chambres » sur ce séjour dans le dashboard : répartition automatique (chambre simple = chambre individuelle, chambre double = appairage via le binôme souhaité) puis réorganisation par glisser-déposer (utile pour les séjours séniors).</span>
              </span>
            </label>

            <label style={{ display: "flex", alignItems: "flex-start", gap: "10px", background: C.arctic, borderRadius: "12px", padding: "14px 16px", cursor: "pointer" }}>
              <input type="checkbox" name="ficheSanitaireActive" defaultChecked={isEditing ? sejourData.ficheSanitaireActive !== false : true} style={{ width: "16px", height: "16px", marginTop: "2px", cursor: "pointer" }} />
              <span>
                <span style={{ display: "block", fontSize: "13px", fontWeight: 800, color: C.teal }}>🩺 Joindre la fiche sanitaire de liaison</span>
                <span style={{ display: "block", fontSize: "11px", color: C.gray, marginTop: "2px" }}>Ajoute le PDF de la fiche sanitaire en pièce jointe (et la mention associée) dans l'email « Inscription validée ». À décocher pour les séjours qui n'en ont pas besoin (ex : séniors).</span>
              </span>
            </label>
            {isEditing && sejourData?.id && (
              <a href={`/api/sejours/${sejourData.id}/fiche-sanitaire`} download style={{ alignSelf: "flex-start", display: "inline-block", padding: "10px 16px", borderRadius: "12px", background: C.arctic, color: C.teal, fontSize: "12px", fontWeight: 800, textDecoration: "none" }}>
                📥 Télécharger la fiche sanitaire du séjour
              </a>
            )}

            <div style={{ display: "flex", flexDirection: "column", gap: "6px", maxWidth: "260px" }}>
              <label style={{ fontSize: "11px", fontWeight: 700, color: C.gray, textTransform: "uppercase" }}>Montant assurance annulation (€)</label>
              <input type="number" min="0" name="montantAssurance" defaultValue={isEditing ? (sejourData.montantAssurance ?? 30) : 30} style={{ padding: "12px", borderRadius: "12px", border: `1px solid ${C.lightGray}` }} />
              <p style={{ fontSize: "11px", color: C.gray }}>Ajouté au total si la famille choisit un champ « assurance » = Oui dans le formulaire.</p>
            </div>
            
            <div style={{ display: "flex", gap: "16px", flexWrap: "wrap" }}>
              <input type="date" name="dateDebut" defaultValue={isEditing ? formatDateForInput(sejourData.dateDebut) : ""} style={{ flex: 1, minWidth: "160px", padding: "12px", borderRadius: "12px", border: `1px solid ${C.lightGray}`, color: C.gray }} />
              <input type="date" name="dateFin" defaultValue={isEditing ? formatDateForInput(sejourData.dateFin) : ""} style={{ flex: 1, minWidth: "160px", padding: "12px", borderRadius: "12px", border: `1px solid ${C.lightGray}`, color: C.gray }} />
            </div>

            <div style={{ display: "flex", gap: "16px", flexWrap: "wrap", zIndex: 20 }}>
              <CustomSelect name="saison" label="Saison" defaultValue={isEditing ? sejourData.saison : "Automne"} options={[{ value: "Automne", label: "Automne", icon: Leaf, color: C.saffron }, { value: "Hiver", label: "Hiver", icon: Snowflake, color: C.teal }, { value: "Printemps", label: "Printemps", icon: Flower, color: "#10b981" }, { value: "Été", label: "Été", icon: Sun, color: C.yellow }]} />
              <CustomSelect name="statut" label="Statut" defaultValue={isEditing ? sejourData.statut : "Brouillon"} options={[{ value: "Brouillon", label: "Brouillon", icon: Clock, color: C.gray }, { value: "Publié", label: "Publié", icon: CheckCircle2, color: "#10b981" }]} />
            </div>
            
            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              <label style={{ fontSize: "11px", fontWeight: 700, color: C.gray, textTransform: "uppercase" }}>Lien de paiement — Tarif standard</label>
              <input type="url" name="lienPaiementCIC" defaultValue={isEditing ? sejourData.lienPaiementCIC : ""} placeholder="https://..." style={{ padding: "12px", borderRadius: "12px", border: `1px solid ${C.lightGray}` }} />
              <p style={{ fontSize: "11px", color: C.gray }}>Une fois son inscription envoyée, la famille sera redirigée vers ce lien pour régler le séjour. Laissez vide si le paiement se fait autrement.</p>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              <label style={{ fontSize: "11px", fontWeight: 700, color: C.gray, textTransform: "uppercase" }}>Lien de paiement — Tarif Habitant du Val-de-Marne &amp; partenaires</label>
              <input type="url" name="lienPaiementCICValDeMarne" defaultValue={isEditing ? sejourData.lienPaiementCICValDeMarne : ""} placeholder="https://..." style={{ padding: "12px", borderRadius: "12px", border: `1px solid ${C.lightGray}` }} />
              <p style={{ fontSize: "11px", color: C.gray }}>Lien utilisé quand la famille sélectionne le tarif réduit réservé aux habitants du Val-de-Marne (uniquement si le tarif ci-dessus est activé).</p>
            </div>
          </div>

          {/* ── ONGLET 2 : DÉTAILS ET GALERIE ── */}
          <div className="cols-2 stack20" style={{ display: tab === "details" ? "block" : "none" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              <label style={{ fontSize: "11px", fontWeight: 700, color: C.gray, textTransform: "uppercase" }}>Résumé rapide (En bref)</label>
              <textarea name="shortDescription" defaultValue={isEditing ? sejourData.shortDescription : ""} rows="2" placeholder="Une phrase d'accroche pour décrire l'ambiance du séjour..." style={{ padding: "12px", borderRadius: "12px", border: `1px solid ${C.lightGray}`, resize: "none", fontFamily: "inherit" }} />
            </div>
            
            <RichTextEditor name="programme" label="Programme du séjour" defaultValue={isEditing ? sejourData.programme : ""} placeholder="Jour 1 : Arrivée..." />

            <RichTextEditor name="infosPratiques" label="Infos pratiques & Cadre de vie" defaultValue={isEditing ? sejourData.infosPratiques : ""} placeholder="Lieu de départ, type d'hébergement, repas..." />

            <RichTextEditor name="cadreDeVie" label="Lieu & Cadre de vie" defaultValue={isEditing ? sejourData.cadreDeVie : ""} placeholder="Hébergement, type de chambres, repas..." />

            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              <label style={{ fontSize: "11px", fontWeight: 700, color: C.gray, textTransform: "uppercase" }}>Adresse Complète (Pour la carte)</label>
              <div style={{ position: "relative" }}>
                <MapPin size={16} color={C.gray} style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)" }} />
                <input type="text" name="adresseComplete" defaultValue={isEditing ? sejourData.adresseComplete : ""} placeholder="Ex: 12 Rue de la Plage, 40140 Vieux-Boucau" style={{ width: "100%", padding: "12px 12px 12px 36px", borderRadius: "12px", border: `1px solid ${C.lightGray}` }} />
              </div>
            </div>

            <GalleryUpload defaultValues={isEditing && sejourData.galerie ? sejourData.galerie : []} onImagesCompressed={setGalleryFiles} />
          </div>

          {/* ── ONGLET 3 : ÉDITEUR DE FORMULAIRE D'INSCRIPTION ── */}
          <div className="form-narrow" style={{ display: tab === "form" ? "flex" : "none", flexDirection: "column", gap: "16px" }}>
            <div style={{ background: C.arctic, padding: "16px", borderRadius: "16px", marginBottom: "8px" }}>
              <h4 style={{ fontSize: "14px", fontWeight: 800, color: C.teal, marginBottom: "4px" }}>Générateur de formulaire</h4>
              <p style={{ fontSize: "12px", color: C.gray, lineHeight: 1.5 }}>
                Construisez le formulaire que les parents/clients devront remplir pour s'inscrire à ce séjour précis. Les données seront récoltées directement sur votre tableau de bord.
              </p>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px", maxHeight: "400px", overflowY: "auto", paddingRight: "8px" }}>
              {formFields.map((field, index) => (
                <div key={field.id} style={{ background: field.type === 'section' ? C.teal : C.white, border: `1px solid ${field.type === 'section' ? C.teal : C.lightGray}`, borderRadius: "12px", padding: "12px", display: "flex", flexDirection: "column", gap: "12px", transition: "all 0.2s" }}>
                  <div style={{ display: "flex", gap: "12px", alignItems: "flex-start" }}>
                    
                    <div style={{ flex: 1 }}>
                      <input type="text" value={field.label} onChange={(e) => updateField(field.id, "label", e.target.value)} placeholder={field.type === 'section' ? "Titre de la section" : "Question posée..."} style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "none", background: field.type === 'section' ? "rgba(255,255,255,0.1)" : C.arctic, color: field.type === 'section' ? "white" : C.teal, fontWeight: field.type === 'section' ? 800 : 600, fontSize: "13px" }} />
                    </div>

                    {field.type !== 'section' && (
                      <select value={field.type} onChange={(e) => updateField(field.id, "type", e.target.value)} style={{ padding: "10px", borderRadius: "8px", border: "none", background: C.arctic, color: C.teal, fontSize: "12px", fontWeight: 600, outline: "none", cursor: "pointer" }}>
                        <option value="text">Texte court</option>
                        <option value="textarea">Texte long</option>
                        <option value="email">Email</option>
                        <option value="tel">Téléphone</option>
                        <option value="date">Date</option>
                        <option value="select">Choix multiple</option>
                        <option value="checkbox">Case à cocher</option>
                        <option value="info">Texte informatif</option>
                      </select>
                    )}

                    {field.type !== 'section' && field.type !== 'info' && (
                      <label style={{ display: "flex", alignItems: "center", gap: "6px", cursor: "pointer", background: C.arctic, padding: "8px 12px", borderRadius: "8px" }}>
                        <input type="checkbox" checked={field.required} onChange={(e) => updateField(field.id, "required", e.target.checked)} style={{ cursor: "pointer" }} />
                        <span style={{ fontSize: "11px", fontWeight: 700, color: C.teal }}>Requis</span>
                      </label>
                    )}

                    <div style={{ display: "flex", background: field.type === 'section' ? "rgba(255,255,255,0.1)" : C.arctic, borderRadius: "8px", overflow: "hidden" }}>
                      <button type="button" onClick={() => moveField(index, -1)} disabled={index === 0} style={{ padding: "8px", background: "none", border: "none", cursor: index === 0 ? "not-allowed" : "pointer", color: field.type === 'section' ? "white" : C.gray, opacity: index === 0 ? 0.3 : 1 }}><ArrowUp size={14}/></button>
                      <button type="button" onClick={() => moveField(index, 1)} disabled={index === formFields.length - 1} style={{ padding: "8px", background: "none", border: "none", cursor: index === formFields.length - 1 ? "not-allowed" : "pointer", color: field.type === 'section' ? "white" : C.gray, opacity: index === formFields.length - 1 ? 0.3 : 1 }}><ArrowDown size={14}/></button>
                      <button type="button" onClick={() => removeField(field.id)} style={{ padding: "8px", background: "none", border: "none", cursor: "pointer", color: "#ef4444" }}><Trash2 size={14}/></button>
                    </div>
                  </div>

                  {field.type === 'info' && (
                    <p style={{ fontSize: "11px", color: C.gray, margin: 0 }}>
                      Astuce : utilisez ces jetons pour insérer automatiquement des valeurs à jour — <code>{"{{ASSURANCE}}"}</code> (montant de l'assurance annulation, ci-dessus), <code>{"{{IBAN}}"}</code>, <code>{"{{TITULAIRE}}"}</code>, <code>{"{{ADRESSE}}"}</code> (coordonnées définies dans Admin / Paramètres).
                    </p>
                  )}

                  {field.type === 'select' && (
                    <div style={{ background: C.arctic, padding: "10px", borderRadius: "8px" }}>
                      <label style={{ fontSize: "10px", fontWeight: 700, color: C.gray, textTransform: "uppercase", marginBottom: "4px", display: "block" }}>Options (séparées par des virgules)</label>
                      <input type="text" value={field.options || ""} onChange={(e) => updateField(field.id, "options", e.target.value)} placeholder="Ex: S, M, L, XL" style={{ width: "100%", padding: "8px", borderRadius: "6px", border: `1px solid ${C.lightGray}`, fontSize: "12px" }} />
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div style={{ display: "flex", gap: "8px", marginTop: "8px" }}>
              <button type="button" onClick={() => addField("text")} style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: "6px", padding: "10px", borderRadius: "10px", background: C.white, border: `1px dashed ${C.teal}`, color: C.teal, fontSize: "12px", fontWeight: 700, cursor: "pointer" }}><Type size={14}/> Champ</button>
              <button type="button" onClick={() => addField("select")} style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: "6px", padding: "10px", borderRadius: "10px", background: C.white, border: `1px dashed ${C.teal}`, color: C.teal, fontSize: "12px", fontWeight: 700, cursor: "pointer" }}><CheckSquare size={14}/> Choix</button>
              <button type="button" onClick={() => addField("section")} style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: "6px", padding: "10px", borderRadius: "10px", background: C.teal, border: `1px solid ${C.teal}`, color: C.yellow, fontSize: "12px", fontWeight: 700, cursor: "pointer" }}><AlignLeft size={14}/> Section</button>
            </div>
          </div>

          <div className="form-narrow" style={{ display: tab === "documents" ? "flex" : "none", flexDirection: "column", gap: "16px" }}>
            <div style={{ background: C.arctic, padding: "16px", borderRadius: "16px", marginBottom: "8px" }}>
              <h4 style={{ fontSize: "14px", fontWeight: 800, color: C.teal, marginBottom: "4px" }}>Documents requis</h4>
              <p style={{ fontSize: "12px", color: C.gray, lineHeight: 1.5 }}>
                Sélectionnez les documents que les familles devront fournir pour s'inscrire à ce séjour.
              </p>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {CATALOGUE_DOCUMENTS.map((doc) => (
                <label key={doc} style={{ display: "flex", alignItems: "center", gap: "12px", padding: "12px", background: C.arctic, borderRadius: "12px", cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={documentsRequis.includes(doc)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setDocumentsRequis([...documentsRequis, doc]);
                      } else {
                        setDocumentsRequis(documentsRequis.filter((d) => d !== doc));
                      }
                    }}
                    style={{ cursor: "pointer", width: "16px", height: "16px" }}
                  />
                  <span style={{ fontSize: "14px", fontWeight: 600, color: C.teal }}>{doc}</span>
                </label>
              ))}
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: "12px", paddingTop: "20px", borderTop: `1px solid ${C.arctic}` }}>
            <button type="button" onClick={() => setSejourEnEdition(null)} style={{ cursor: "pointer", background: "none", border: "none", color: C.gray, fontWeight: 700 }}>Annuler</button>
            <button type="submit" disabled={isSubmitting} style={{ background: C.yellow, color: C.teal, padding: "14px 28px", borderRadius: "999px", border: "none", fontWeight: 800, cursor: "pointer", boxShadow: "0 4px 16px rgba(255,200,1,0.3)" }}>
              {isSubmitting ? "Enregistrement..." : "Enregistrer le séjour"}
            </button>
          </div>

        </form>
      </div>
    </PagePleine>
  );
}

/* ── MODALE : ANIMATEUR ── */
function ModalAnimateur({ data, setEdition, isSubmitting, setIsSubmitting }) {
  const isEditing = data !== "nouveau";
  const [compressedImage, setCompressedImage] = useState(null);

  return (
    <PagePleine onClose={() => setEdition(null)} z={9999}>
      <div style={{ background: C.white, width: "100%", maxWidth: "760px", borderRadius: "24px", padding: "32px", position: "relative" }}>
        <h2 style={{ fontSize: "20px", fontWeight: 900, color: C.teal, marginBottom: "24px" }}>{isEditing ? "Modifier le membre" : "Ajouter à l'équipe"}</h2>
        
        <form action={async (formData) => {
          setIsSubmitting(true);
          if (compressedImage) formData.set("image", compressedImage);
          if (isEditing) await modifierAnimateur(data.id, formData);
          else await creerAnimateur(formData);
          setIsSubmitting(false);
          setEdition(null);
        }} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          
          <input type="text" name="nom" defaultValue={isEditing ? data.nom : ""} required placeholder="Prénom Nom" style={{ padding: "12px", borderRadius: "12px", border: `1px solid ${C.lightGray}` }} />
          <input type="text" name="role" defaultValue={isEditing ? data.role : "Animateur"} required placeholder="Rôle (ex: Directeur, Animateur...)" style={{ padding: "12px", borderRadius: "12px", border: `1px solid ${C.lightGray}` }} />
          <textarea name="bio" defaultValue={isEditing ? data.bio : ""} placeholder="Petite description, passions, diplômes..." rows="3" style={{ padding: "12px", borderRadius: "12px", border: `1px solid ${C.lightGray}`, resize: "none", fontFamily: "inherit" }} />
          
          <ImageUpload defaultValue={isEditing ? data.imageUrl : null} onImageCompressed={setCompressedImage} />
          
          <div style={{ display: "flex", justifyContent: "flex-end", gap: "12px", marginTop: "10px" }}>
            <button type="button" onClick={() => setEdition(null)} style={{ cursor: "pointer", background: "none", border: "none", color: C.gray, fontWeight: 600 }}>Annuler</button>
            <button type="submit" disabled={isSubmitting} style={{ background: C.yellow, color: C.teal, padding: "12px 24px", borderRadius: "12px", border: "none", fontWeight: 800, cursor: "pointer" }}>
              {isSubmitting ? "Enregistrement..." : "Sauvegarder"}
            </button>
          </div>
        </form>
      </div>
    </PagePleine>
  );
}

/* ── MODALE : ALBUM PHOTO (GALERIE) ── */
function ModalAlbum({ albumData, setAlbumEnEdition, sejours, isSubmitting, setIsSubmitting }) {
  const isEditing = albumData !== "nouveau";
  const [albumSejourId, setAlbumSejourId] = useState(isEditing ? (albumData.sejourId || "") : "");
  const [existingPhotos, setExistingPhotos] = useState(isEditing ? (albumData.photos || []) : []);
  const [newPreviews, setNewPreviews] = useState([]);
  const [newFiles, setNewFiles] = useState([]);
  const [isCompressing, setIsCompressing] = useState(false);
  const fileInputRef = useRef(null);

  const handleFilesChange = async (e) => {
    const files = Array.from(e.target.files);
    if (!files.length) return;
    setIsCompressing(true);
    const previews = [...newPreviews];
    const compressedFiles = [...newFiles];
    for (const file of files) {
      try {
        const { file: webpFile, preview } = await compressToWebP(file, 1000);
        previews.push(preview);
        compressedFiles.push(webpFile);
      } catch (err) { console.error(err); }
    }
    setNewPreviews(previews); setNewFiles(compressedFiles);
    setIsCompressing(false);
  };

  const removeNewFile = (idx) => {
    setNewPreviews(newPreviews.filter((_, i) => i !== idx));
    setNewFiles(newFiles.filter((_, i) => i !== idx));
  };

  const removeExistingPhoto = async (photoId) => {
    if (!window.confirm("Supprimer définitivement cette photo ?")) return;
    setExistingPhotos(existingPhotos.filter((p) => p.id !== photoId));
    await supprimerPhoto(photoId);
  };

  const toggleFeatured = async (photoId, current) => {
    setExistingPhotos(existingPhotos.map((p) => p.id === photoId ? { ...p, enAvant: !current } : p));
    await togglePhotoEnAvant(photoId, !current);
  };

  return (
    <PagePleine onClose={() => setAlbumEnEdition(null)} z={9999}>
      <div style={{ background: C.white, width: "100%", maxWidth: "760px", borderRadius: "24px", padding: "32px", position: "relative" }}>
        <h2 style={{ fontSize: "22px", fontWeight: 900, color: C.teal, marginBottom: "24px" }}>{isEditing ? "Modifier l'album" : "Créer un album photo"}</h2>

        <form action={async (formData) => {
          setIsSubmitting(true);
          newFiles.forEach((file) => { formData.append("photos", file); });
          if (isEditing) await modifierAlbum(albumData.id, formData);
          else await creerAlbum(formData);
          setIsSubmitting(false);
          setAlbumEnEdition(null);
        }} style={{ display: "flex", flexDirection: "column", gap: "20px" }}>

          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            <label style={{ fontSize: "11px", fontWeight: 700, color: C.gray, textTransform: "uppercase" }}>Nom de l'album</label>
            <input type="text" name="titre" defaultValue={isEditing ? albumData.titre : ""} required placeholder="Ex: Colonie Été 2026" style={{ padding: "12px", borderRadius: "12px", border: `1px solid ${C.lightGray}` }} />
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            <label style={{ fontSize: "11px", fontWeight: 700, color: C.gray, textTransform: "uppercase" }}>Séjour lié (optionnel)</label>
            <SejourSelect name="sejourId" sejours={sejours || []} value={albumSejourId} onChange={setAlbumSejourId} emptyLabel="Aucun séjour lié" placeholder="Aucun séjour lié" style={{ padding: "12px", borderRadius: "12px", background: C.arctic }} />
          </div>

          {existingPhotos.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <label style={{ fontSize: "11px", fontWeight: 700, color: C.gray, textTransform: "uppercase" }}>Photos actuelles ({existingPhotos.length})</label>
              <p style={{ fontSize: "11px", color: C.gray }}>Cliquez sur l'étoile pour mettre une photo "à l'affiche" sur la page d'accueil.</p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "12px" }}>
                {existingPhotos.map((p) => (
                  <div key={p.id} style={{ width: "80px", height: "80px", borderRadius: "12px", overflow: "hidden", position: "relative", border: `1px solid ${p.enAvant ? C.yellow : C.lightGray}` }}>
                    <img src={p.url} style={{ width: "100%", height: "100%", objectFit: "cover" }} alt="photo album" />
                    <button type="button" onClick={() => toggleFeatured(p.id, p.enAvant)} title={p.enAvant ? "Retirer de l'affiche" : "Mettre à l'affiche"} style={{ position: "absolute", bottom: "4px", left: "4px", background: "rgba(0,0,0,0.5)", border: "none", borderRadius: "50%", width: "20px", height: "20px", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}><Star size={12} color={p.enAvant ? C.yellow : "white"} fill={p.enAvant ? C.yellow : "transparent"} /></button>
                    <button type="button" onClick={() => removeExistingPhoto(p.id)} style={{ position: "absolute", top: "4px", right: "4px", background: "rgba(0,0,0,0.5)", border: "none", borderRadius: "50%", width: "20px", height: "20px", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "white" }}><X size={12} /></button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <label style={{ fontSize: "11px", fontWeight: 700, color: C.gray, textTransform: "uppercase" }}>Ajouter des photos</label>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "12px" }}>
              {newPreviews.map((src, i) => (
                <div key={i} style={{ width: "80px", height: "80px", borderRadius: "12px", overflow: "hidden", position: "relative", border: `1px solid ${C.lightGray}` }}>
                  <img src={src} style={{ width: "100%", height: "100%", objectFit: "cover" }} alt="nouvelle photo" />
                  <button type="button" onClick={() => removeNewFile(i)} style={{ position: "absolute", top: "4px", right: "4px", background: "rgba(0,0,0,0.5)", border: "none", borderRadius: "50%", width: "20px", height: "20px", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "white" }}><X size={12} /></button>
                </div>
              ))}
              <div onClick={() => fileInputRef.current?.click()} style={{ width: "80px", height: "80px", borderRadius: "12px", border: `2px dashed ${C.gray}`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", cursor: "pointer", background: C.arctic }}>
                <input type="file" multiple accept="image/*" ref={fileInputRef} onChange={handleFilesChange} style={{ display: "none" }} />
                {isCompressing ? <Clock size={20} color={C.saffron} className="animate-spin" /> : <UploadCloud size={20} color={C.gray} />}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: "12px", paddingTop: "20px", borderTop: `1px solid ${C.arctic}` }}>
            <button type="button" onClick={() => setAlbumEnEdition(null)} style={{ cursor: "pointer", background: "none", border: "none", color: C.gray, fontWeight: 700 }}>Annuler</button>
            <button type="submit" disabled={isSubmitting} style={{ background: C.yellow, color: C.teal, padding: "14px 28px", borderRadius: "999px", border: "none", fontWeight: 800, cursor: "pointer", boxShadow: "0 4px 16px rgba(255,200,1,0.3)" }}>
              {isSubmitting ? "Enregistrement..." : "Enregistrer l'album"}
            </button>
          </div>
        </form>
      </div>
    </PagePleine>
  );
}

/* ── LIGNE DOCUMENT AVEC DROPDOWN VALIDE / INVALIDE (admin) ── */
function DocumentValidationRow({ doc }) {
  const [saving, setSaving] = useState(false);
  const estValide = doc.statut === "VALIDE";

  const handleChange = async (e) => {
    setSaving(true);
    try {
      if (e.target.value === "VALIDE") {
        await validerDocument(doc.id);
      } else {
        await rejeterDocument(doc.id);
      }
      window.location.reload();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ display: "flex", alignItems: "center", gap: "12px", padding: "10px 12px", background: C.white, borderRadius: "10px", border: `1px solid ${C.lightGray}` }}>
      <div style={{ flex: 1 }}>
        <p style={{ fontSize: "13px", fontWeight: 700, color: C.teal }}>{doc.type}</p>
        {doc.url && (
          <a href={`/api/documents/${doc.id}`} target="_blank" rel="noreferrer" style={{ fontSize: "11px", color: C.saffron, fontWeight: 600 }}>
            Voir le fichier →
          </a>
        )}
      </div>
      <select
        value={estValide ? "VALIDE" : "INVALIDE"}
        onChange={handleChange}
        disabled={saving || !doc.url}
        title={!doc.url ? "Aucun fichier importé" : ""}
        style={{
          background: estValide ? "#d1fae5" : "#fee2e2",
          color: estValide ? "#065f46" : "#991b1b",
          padding: "6px 10px", borderRadius: "8px", fontSize: "12px", fontWeight: 700, border: "none", cursor: saving || !doc.url ? "not-allowed" : "pointer", outline: "none",
          opacity: !doc.url ? 0.5 : 1,
        }}
      >
        <option value="INVALIDE">Doc invalide</option>
        <option value="VALIDE">Doc valide</option>
      </select>
    </div>
  );
}

/* ── MODALE : LISTE DES INSCRITS D'UN SÉJOUR ── */
function ModalInscrits({ sejour, inscriptions, onClose, onChangerStatut, onDelete, onFicheEnfant, onCorrigerParticipant }) {
  const duSejour = (inscriptions || []).filter((ins) => ins.sejourId === sejour.id);
  const inscrits = duSejour.filter(estActive);
  const desinscrits = duSejour.filter((ins) => !estActive(ins));

  return (
    <PagePleine onClose={onClose} z={9999}>
      <div className="pp-wide" onClick={(e) => e.stopPropagation()} style={{ background: C.white, width: "100%", borderRadius: "24px", padding: "32px", position: "relative" }}>

        <h2 style={{ fontSize: "20px", fontWeight: 900, color: C.teal, marginBottom: "4px" }}>{sejour.titre}</h2>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap", marginBottom: "24px" }}>
          <p style={{ fontSize: "13px", color: C.gray, margin: 0 }}>{inscrits.length} inscrit{inscrits.length > 1 ? "s" : ""} · {sejour.places || 0} place{(sejour.places || 0) > 1 ? "s" : ""} au total</p>
          {inscrits.length > 0 && (
            <button onClick={() => exporterInscritsCSV(sejour, inscrits)} style={{ display: "inline-flex", alignItems: "center", gap: "6px", background: C.teal, color: C.white, border: "none", padding: "9px 16px", borderRadius: "10px", fontSize: "12px", fontWeight: 800, cursor: "pointer" }}>
              <Download size={14} /> Exporter (CSV)
            </button>
          )}
        </div>

        {inscrits.length === 0 ? (
          <div style={{ textAlign: "center", padding: "40px 0", color: C.gray }}>
            <Users size={40} style={{ opacity: 0.2, marginBottom: "16px", margin: "0 auto" }} />
            <p>Aucune inscription pour ce séjour pour le moment.</p>
          </div>
        ) : (
          <div className="wide-grid">
            {inscrits.map((ins) => {
              const docsManquants = (ins.enfant?.documents || []).filter((d) => d.statut === "MANQUANT").length;
              const dotColor = ins.enfant?.sexe === "M" ? "#3b82f6" : ins.enfant?.sexe === "F" ? "#ec4899" : C.gray;
              return (
                <div key={ins.id} style={{ background: C.arctic, borderRadius: "16px", overflow: "hidden" }}>
                  {demandeEnAttente(ins) && <DemandeDesinscription ins={ins} onChangerStatut={onChangerStatut} />}
                  <div
                    onClick={() => ins.enfant?.id && onFicheEnfant?.(ins.enfant.id)}
                    title="Voir la fiche complète"
                    style={{ padding: "16px 20px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "16px", flexWrap: "wrap", cursor: "pointer" }}
                  >
                    <div>
                      <p style={{ fontSize: "14px", fontWeight: 800, color: C.teal, display: "flex", alignItems: "center", gap: "8px" }}>
                        <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: dotColor, flexShrink: 0 }} />
                        {ins.enfant?.prenom} {ins.enfant?.nom}
                      </p>
                      <p style={{ fontSize: "12px", color: C.gray, marginTop: "2px" }}>
                        Parent : {ins.client?.prenom} {ins.client?.nom} {ins.client?.email ? `· ${ins.client.email}` : ""} {ins.client?.telephone ? `· ${ins.client.telephone}` : ""}
                      </p>
                      {trouverAdresseInscription(ins) && (
                        <p style={{ fontSize: "12px", color: C.gray, marginTop: "2px" }}>📍 {trouverAdresseInscription(ins)}</p>
                      )}
                      {docsManquants > 0 && (
                        <p style={{ fontSize: "11px", color: "#ef4444", fontWeight: 700, marginTop: "4px" }}>{docsManquants} document(s) manquant(s)</p>
                      )}
                      {ins.enfant?.allergies && (
                        <p style={{ fontSize: "11px", color: "#b45309", fontWeight: 700, marginTop: "4px" }}>⚠️ Allergies : {ins.enfant.allergies}</p>
                      )}
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", flexShrink: 0 }} onClick={(e) => e.stopPropagation()}>
                      <StatutDropdown value={ins.statut} onChange={(v) => onChangerStatut(ins.id, v)} />
                      <button
                        onClick={() => onDelete(ins)}
                        title={estActive(ins) ? "Désinscrire" : "Supprimer définitivement"}
                        style={{ background: "#fee2e2", border: "none", width: "32px", height: "32px", borderRadius: "8px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#991b1b" }}
                      >
                        <Trash2 size={14} />
                      </button>
                      {onCorrigerParticipant && (
                        <button
                          onClick={() => onCorrigerParticipant(ins)}
                          title="Corriger / séparer le participant de cette inscription"
                          style={{ background: C.white, border: "none", width: "32px", height: "32px", borderRadius: "8px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: C.teal }}
                        >
                          <User size={15} />
                        </button>
                      )}
                      <button
                        onClick={() => ins.enfant?.id && onFicheEnfant?.(ins.enfant.id)}
                        title="Voir la fiche complète"
                        style={{ background: C.white, border: "none", width: "32px", height: "32px", borderRadius: "8px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: C.teal }}
                      >
                        <Eye size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {desinscrits.length > 0 && (
          <div style={{ marginTop: "28px" }}>
            <p style={{ fontSize: "12px", fontWeight: 800, color: "#991b1b", textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: "10px" }}>Désinscriptions ({desinscrits.length})</p>
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {desinscrits.map((ins) => (
                <div key={ins.id} onClick={() => ins.enfant?.id && onFicheEnfant?.(ins.enfant.id)} style={{ background: "#fef2f2", borderRadius: "12px", padding: "12px 16px", cursor: "pointer" }}>
                  <p style={{ fontSize: "13px", fontWeight: 800, color: C.teal }}>{ins.enfant?.prenom} {ins.enfant?.nom} · {ins.client?.prenom} {ins.client?.nom}</p>
                  <p style={{ fontSize: "12px", color: "#991b1b", marginTop: "2px" }}>{ins.reponsesFormulaire?.[CLE_ANNULATION] || "Annulée"}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </PagePleine>
  );
}

/* ── MODALE : CORRIGER / SÉPARER LE PARTICIPANT D'UNE INSCRIPTION (admin) ──
   Quand une même personne a pris plusieurs inscriptions depuis son compte pour des
   proches (séjours séniors), toutes rattachées à sa propre fiche. On détache
   l'inscription sur une fiche dédiée (nouvelle ou existante de la même famille). */
function ModalCorrigerParticipant({ inscription, autresParticipants = [], onClose }) {
  const [mode, setMode] = useState("nouveau"); // "nouveau" | "existant"
  const [prenom, setPrenom] = useState("");
  const [nom, setNom] = useState("");
  const [dateNaissance, setDateNaissance] = useState("");
  const [enfantId, setEnfantId] = useState("");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const champ = { padding: "10px 12px", borderRadius: "10px", border: `1px solid ${C.lightGray}`, fontSize: "13px", width: "100%", fontFamily: "inherit", boxSizing: "border-box" };
  const lab = { fontSize: "11px", fontWeight: 700, color: C.gray, textTransform: "uppercase", display: "block", marginBottom: "4px" };
  const toggleBtn = (actif) => ({ flex: 1, padding: "9px", borderRadius: "10px", border: "none", fontSize: "12px", fontWeight: 800, cursor: "pointer", background: actif ? C.teal : C.arctic, color: actif ? C.white : C.teal });

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    setSaving(true);
    const payload = mode === "existant" ? { enfantId } : { prenom, nom, dateNaissance };
    const res = await reattribuerParticipantInscription(inscription.id, payload);
    setSaving(false);
    if (res?.error) setErr(res.error);
    else window.location.reload();
  };

  return (
    <PagePleine onClose={onClose} z={10001}>
      <form onClick={(e) => e.stopPropagation()} onSubmit={submit} style={{ background: C.white, width: "100%", maxWidth: "760px", borderRadius: "20px", padding: "28px", overflowY: "auto" }}>
        <h3 style={{ fontSize: "17px", fontWeight: 900, color: C.teal, marginBottom: "4px" }}>Corriger le participant</h3>
        <p style={{ fontSize: "12px", color: C.gray, marginBottom: "16px", lineHeight: 1.5 }}>
          Inscription actuellement au nom de <strong style={{ color: C.teal }}>{inscription.enfant?.prenom} {inscription.enfant?.nom}</strong>
          {inscription.sejour?.titre ? ` — ${inscription.sejour.titre}` : ""}. Elle sera déplacée sur la fiche ci-dessous ; les autres inscriptions de {inscription.enfant?.prenom} {inscription.enfant?.nom} ne sont pas touchées.
        </p>

        {err && <div style={{ background: "#fef2f2", color: "#991b1b", padding: "10px 12px", borderRadius: "10px", fontSize: "12px", fontWeight: 600, marginBottom: "12px" }}>{err}</div>}

        {autresParticipants.length > 0 && (
          <div style={{ display: "flex", gap: "8px", marginBottom: "14px" }}>
            <button type="button" onClick={() => setMode("nouveau")} style={toggleBtn(mode === "nouveau")}>Nouvelle fiche</button>
            <button type="button" onClick={() => setMode("existant")} style={toggleBtn(mode === "existant")}>Fiche existante</button>
          </div>
        )}

        {mode === "existant" ? (
          <div>
            <label style={lab}>Participant (même famille)</label>
            <select style={champ} value={enfantId} onChange={(e) => setEnfantId(e.target.value)} required>
              <option value="">-- Sélectionner --</option>
              {autresParticipants.map((p) => (
                <option key={p.id} value={p.id}>{p.prenom} {p.nom}</option>
              ))}
            </select>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <div style={{ display: "flex", gap: "10px" }}>
              <div style={{ flex: 1 }}>
                <label style={lab}>Prénom</label>
                <input style={champ} value={prenom} onChange={(e) => setPrenom(e.target.value)} required />
              </div>
              <div style={{ flex: 1 }}>
                <label style={lab}>Nom</label>
                <input style={champ} value={nom} onChange={(e) => setNom(e.target.value)} required />
              </div>
            </div>
            <div>
              <label style={lab}>Date de naissance (facultatif)</label>
              <input type="date" style={champ} value={dateNaissance} onChange={(e) => setDateNaissance(e.target.value)} />
            </div>
          </div>
        )}

        <div style={{ display: "flex", gap: "10px", marginTop: "20px" }}>
          <button type="button" onClick={onClose} style={{ flex: 1, padding: "12px", borderRadius: "12px", border: `1px solid ${C.lightGray}`, background: C.white, color: C.teal, fontWeight: 700, cursor: "pointer" }}>Annuler</button>
          <button type="submit" disabled={saving} style={{ flex: 2, padding: "12px", borderRadius: "12px", border: "none", background: C.yellow, color: C.teal, fontWeight: 800, cursor: saving ? "wait" : "pointer" }}>
            {saving ? "Correction..." : "Déplacer l'inscription"}
          </button>
        </div>
      </form>
    </PagePleine>
  );
}

/* ── MODALE : CHANGER LE SÉJOUR D'UNE INSCRIPTION (admin) ── */
// Cas d'usage : erreur d'inscription, on déplace l'inscription vers le bon séjour.
function ModalChangerSejour({ inscription, sejours = [], onClose }) {
  const [sejourId, setSejourId] = useState("");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const champ = { padding: "10px 12px", borderRadius: "10px", border: `1px solid ${C.lightGray}`, fontSize: "13px", width: "100%", fontFamily: "inherit", boxSizing: "border-box" };
  const lab = { fontSize: "11px", fontWeight: 700, color: C.gray, textTransform: "uppercase", display: "block", marginBottom: "4px" };

  const autresSejours = sejours.filter((s) => s.id !== inscription.sejourId);

  const submit = async (e) => {
    e.preventDefault();
    if (!sejourId) return;
    setErr("");
    setSaving(true);
    const res = await changerSejourInscription(inscription.id, sejourId);
    setSaving(false);
    if (res?.error) setErr(res.error);
    else window.location.reload();
  };

  return (
    <PagePleine onClose={onClose} z={10001}>
      <form onClick={(e) => e.stopPropagation()} onSubmit={submit} style={{ background: C.white, width: "100%", maxWidth: "760px", borderRadius: "20px", padding: "28px", overflowY: "auto" }}>
        <h3 style={{ fontSize: "17px", fontWeight: 900, color: C.teal, marginBottom: "4px" }}>Changer de séjour</h3>
        <p style={{ fontSize: "12px", color: C.gray, marginBottom: "16px", lineHeight: 1.5 }}>
          Inscription actuellement sur <strong style={{ color: C.teal }}>{inscription.sejour?.titre || "Séjour supprimé"}</strong>. Elle sera déplacée sur le séjour ci-dessous ; les documents déjà déposés ne sont pas touchés.
        </p>

        {err && <div style={{ background: "#fef2f2", color: "#991b1b", padding: "10px 12px", borderRadius: "10px", fontSize: "12px", fontWeight: 600, marginBottom: "12px" }}>{err}</div>}

        <div>
          <label style={lab}>Nouveau séjour</label>
          <SejourSelect sejours={autresSejours} value={sejourId} onChange={setSejourId} required />
        </div>

        <div style={{ display: "flex", gap: "10px", marginTop: "20px" }}>
          <button type="button" onClick={onClose} style={{ flex: 1, padding: "12px", borderRadius: "12px", border: `1px solid ${C.lightGray}`, background: C.white, color: C.teal, fontWeight: 700, cursor: "pointer" }}>Annuler</button>
          <button type="submit" disabled={saving || !sejourId} style={{ flex: 2, padding: "12px", borderRadius: "12px", border: "none", background: C.yellow, color: C.teal, fontWeight: 800, cursor: saving ? "wait" : "pointer" }}>
            {saving ? "Changement..." : "Changer de séjour"}
          </button>
        </div>
      </form>
    </PagePleine>
  );
}

/* ── MODALE : ÉDITER LES INFOS D'UNE PERSONNE (admin) ── */
function ModalEditerInfosEnfant({ enfant, estSenior, onClose }) {
  const [f, setF] = useState({
    prenom: enfant.prenom || "",
    nom: enfant.nom || "",
    dateNaissance: enfant.dateNaissance ? new Date(enfant.dateNaissance).toISOString().split("T")[0] : "",
    sexe: enfant.sexe || "",
    taille: enfant.taille ?? "",
    poids: enfant.poids ?? "",
    pointure: enfant.pointure ?? "",
    allergies: enfant.allergies || "",
    informationsComplementaires: enfant.informationsComplementaires || "",
  });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const champ = { padding: "10px 12px", borderRadius: "10px", border: `1px solid ${C.lightGray}`, fontSize: "13px", width: "100%", fontFamily: "inherit" };
  const lab = { fontSize: "11px", fontWeight: 700, color: C.gray, textTransform: "uppercase", display: "block", marginBottom: "4px" };

  const save = async () => {
    setSaving(true); setErr("");
    const res = await modifierEnfant(enfant.id, enfant.client?.id, { ...f, taille: String(f.taille), poids: String(f.poids), pointure: String(f.pointure) });
    setSaving(false);
    if (res?.error) setErr(res.error);
    else window.location.reload();
  };

  return (
    <PagePleine onClose={onClose} z={10000}>
      <form onClick={(e) => { e.stopPropagation(); }} onSubmit={(e) => { e.preventDefault(); save(); }} style={{ background: C.white, width: "100%", maxWidth: "760px", borderRadius: "20px", padding: "28px", overflowY: "auto" }}>
        <h3 style={{ fontSize: "17px", fontWeight: 900, color: C.teal, marginBottom: "16px" }}>Modifier {estSenior ? "le participant" : "l'enfant"}</h3>
        {err && <div style={{ background: "#fef2f2", color: "#991b1b", padding: "10px 12px", borderRadius: "10px", fontSize: "12px", fontWeight: 600, marginBottom: "12px" }}>{err}</div>}
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <div style={{ display: "flex", gap: "12px" }}>
            <div style={{ flex: 1 }}><label style={lab}>Prénom</label><input style={champ} value={f.prenom} onChange={(e) => set("prenom", e.target.value)} required /></div>
            <div style={{ flex: 1 }}><label style={lab}>Nom</label><input style={champ} value={f.nom} onChange={(e) => set("nom", e.target.value)} required /></div>
          </div>
          <div><label style={lab}>Date de naissance</label><input type="date" style={champ} value={f.dateNaissance} onChange={(e) => set("dateNaissance", e.target.value)} /></div>
          {!estSenior && (
            <>
              <div><label style={lab}>Sexe</label>
                <select style={champ} value={f.sexe} onChange={(e) => set("sexe", e.target.value)}>
                  <option value="">—</option><option value="M">Garçon</option><option value="F">Fille</option>
                </select>
              </div>
              <div style={{ display: "flex", gap: "12px" }}>
                <div style={{ flex: 1 }}><label style={lab}>Taille (cm)</label><input type="number" min="0" style={champ} value={f.taille} onChange={(e) => set("taille", e.target.value)} /></div>
                <div style={{ flex: 1 }}><label style={lab}>Poids (kg)</label><input type="number" min="0" style={champ} value={f.poids} onChange={(e) => set("poids", e.target.value)} /></div>
                <div style={{ flex: 1 }}><label style={lab}>Pointure</label><input type="number" min="0" style={champ} value={f.pointure} onChange={(e) => set("pointure", e.target.value)} /></div>
              </div>
            </>
          )}
          <div><label style={lab}>Allergies</label><textarea rows={2} style={champ} value={f.allergies} onChange={(e) => set("allergies", e.target.value)} /></div>
          <div><label style={lab}>Informations complémentaires</label><textarea rows={2} style={champ} value={f.informationsComplementaires} onChange={(e) => set("informationsComplementaires", e.target.value)} /></div>
        </div>
        <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end", marginTop: "18px" }}>
          <button type="button" onClick={onClose} style={{ background: "none", border: "none", color: C.gray, fontWeight: 700, cursor: "pointer" }}>Annuler</button>
          <button type="submit" disabled={saving} style={{ background: C.yellow, color: C.teal, border: "none", padding: "12px 22px", borderRadius: "10px", fontWeight: 800, fontSize: "13px", cursor: "pointer", opacity: saving ? 0.6 : 1 }}>{saving ? "Enregistrement..." : "Enregistrer"}</button>
        </div>
      </form>
    </PagePleine>
  );
}

/* ── MODALE : ÉDITER LES RÉPONSES AU FORMULAIRE D'UNE INSCRIPTION (admin) ── */
function ModalEditerReponses({ ins, onClose }) {
  let champs = [];
  try { champs = ins.sejour?.formSchema ? JSON.parse(ins.sejour.formSchema) : []; } catch (e) { champs = []; }
  const [rep, setRep] = useState(() => ({ ...(ins.reponsesFormulaire || {}) }));
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const set = (label, v) => setRep((p) => ({ ...p, [label]: v }));
  const champ = { padding: "10px 12px", borderRadius: "10px", border: `1px solid ${C.lightGray}`, fontSize: "13px", width: "100%", fontFamily: "inherit" };

  const save = async () => {
    setSaving(true); setErr("");
    const res = await modifierReponsesInscription(ins.id, ins.clientId || ins.client?.id, rep);
    setSaving(false);
    if (res?.error) setErr(res.error);
    else window.location.reload();
  };

  return (
    <PagePleine onClose={onClose} z={10000}>
      <form onClick={(e) => e.stopPropagation()} onSubmit={(e) => { e.preventDefault(); save(); }} style={{ background: C.white, width: "100%", maxWidth: "760px", borderRadius: "20px", padding: "28px", overflowY: "auto" }}>
        <h3 style={{ fontSize: "17px", fontWeight: 900, color: C.teal, marginBottom: "4px" }}>Modifier les réponses au formulaire</h3>
        <p style={{ fontSize: "12px", color: C.gray, marginBottom: "16px" }}>{ins.sejour?.titre}</p>
        {err && <div style={{ background: "#fef2f2", color: "#991b1b", padding: "10px 12px", borderRadius: "10px", fontSize: "12px", fontWeight: 600, marginBottom: "12px" }}>{err}</div>}
        {champs.length === 0 ? (
          <p style={{ fontSize: "13px", color: C.gray }}>Ce séjour n'a pas de formulaire configuré.</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {champs.map((field) => {
              if (field.type === "section") return <p key={field.id} style={{ fontSize: "14px", fontWeight: 900, color: C.teal, marginTop: "8px" }}>{field.label}</p>;
              if (field.type === "info") return null;
              if (field.type === "checkbox") return (
                <label key={field.id} style={{ display: "flex", gap: "8px", alignItems: "flex-start", fontSize: "13px", color: C.teal, fontWeight: 600, cursor: "pointer" }}>
                  <input type="checkbox" checked={!!rep[field.label]} onChange={(e) => set(field.label, e.target.checked)} style={{ marginTop: "3px" }} />
                  <span>{field.label}</span>
                </label>
              );
              const v = rep[field.label] ?? "";
              return (
                <div key={field.id}>
                  <label style={{ fontSize: "11px", fontWeight: 700, color: C.gray, textTransform: "uppercase", display: "block", marginBottom: "4px" }}>{field.label}</label>
                  {field.type === "textarea" ? (
                    <textarea rows={3} style={champ} value={v} onChange={(e) => set(field.label, e.target.value)} />
                  ) : field.type === "select" ? (
                    <select style={champ} value={v} onChange={(e) => set(field.label, e.target.value)}>
                      <option value="">Sélectionnez une option</option>
                      {(field.options || "").split(",").map((o, i) => <option key={i} value={o.trim()}>{o.trim()}</option>)}
                    </select>
                  ) : (
                    <input type={field.type} style={champ} value={v} onChange={(e) => set(field.label, e.target.value)} />
                  )}
                </div>
              );
            })}
          </div>
        )}
        <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end", marginTop: "18px" }}>
          <button type="button" onClick={onClose} style={{ background: "none", border: "none", color: C.gray, fontWeight: 700, cursor: "pointer" }}>Annuler</button>
          <button type="submit" disabled={saving} style={{ background: C.yellow, color: C.teal, border: "none", padding: "12px 22px", borderRadius: "10px", fontWeight: 800, fontSize: "13px", cursor: "pointer", opacity: saving ? 0.6 : 1 }}>{saving ? "Enregistrement..." : "Enregistrer"}</button>
        </div>
      </form>
    </PagePleine>
  );
}

/* ── MODALE : FICHE COMPLÈTE D'UN ENFANT ── */
function ModalFicheEnfant({ enfant, sejours = [], onClose, onDelete }) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [editInfos, setEditInfos] = useState(false);
  const [editInscription, setEditInscription] = useState(null);
  const [changerSejourIns, setChangerSejourIns] = useState(null);

  if (!enfant) return null;

  const age = calculerAge(enfant.dateNaissance);
  const sexeLabel = enfant.sexe === "M" ? "Garçon" : enfant.sexe === "F" ? "Fille" : "Non renseigné";
  const accent = enfant.sexe === "M" ? "#3b82f6" : enfant.sexe === "F" ? "#ec4899" : C.teal;
  const documents = enfant.documents || [];
  const docsValides = documents.filter((d) => d.statut === "VALIDE").length;
  const docsEnCours = documents.filter((d) => d.statut === "EN_COURS").length;
  const docsManquants = documents.filter((d) => d.statut === "MANQUANT").length;
  const inscriptions = enfant.inscriptions || [];

  const estSenior = inscriptions.some((ins) => /senior|sénior/i.test(ins.sejour?.tranchesAge || ""));
  const IconPerso = estSenior ? User : Baby;
  const motPersonne = estSenior ? "participant" : "enfant";

  const aCaracteristiques = !!(enfant.dateNaissance || enfant.taille || enfant.poids || enfant.pointure || enfant.sexe);
  const aSante = !!(enfant.allergies || enfant.informationsComplementaires);

  const physique = [
    { label: "Date de naissance", value: enfant.dateNaissance ? new Date(enfant.dateNaissance).toLocaleDateString("fr-FR") : null, icon: Cake },
    { label: "Âge", value: age != null ? `${age} ans` : null, icon: Cake },
    { label: "Taille", value: enfant.taille ? `${enfant.taille} cm` : null, icon: Ruler },
    { label: "Poids", value: enfant.poids ? `${enfant.poids} kg` : null, icon: Weight },
    { label: "Pointure", value: enfant.pointure ? `${enfant.pointure}` : null, icon: Footprints },
    { label: "Sexe", value: sexeLabel, icon: Baby },
  ];

  return (
    <PagePleine onClose={onClose} z={9999} variant="drawer">
      <div onClick={(e) => e.stopPropagation()} style={{ width: "100%", position: "relative" }}>

        {/* En-tête */}
        <div style={{ display: "flex", alignItems: "center", gap: "16px", marginBottom: "24px" }}>
          <div style={{ width: "56px", height: "56px", borderRadius: "18px", background: accent + "20", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <IconPerso size={28} style={{ color: accent }} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
              <h2 style={{ fontSize: "22px", fontWeight: 900, color: C.teal }}>{enfant.prenom} {enfant.nom}</h2>
              <button onClick={() => setEditInfos(true)} title="Modifier les infos" style={{ background: C.arctic, border: "none", borderRadius: "8px", padding: "5px 10px", fontSize: "11px", fontWeight: 700, color: C.teal, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: "5px" }}><Edit size={12} /> Modifier</button>
            </div>
            <p style={{ fontSize: "13px", color: C.gray, marginTop: "2px" }}>
              {estSenior ? "Participant" : `${sexeLabel}${age != null ? ` · ${age} ans` : ""}`}
            </p>
          </div>
        </div>

        {/* Caractéristiques physiques */}
        {aCaracteristiques && (
          <>
            <p style={{ fontSize: "12px", fontWeight: 800, color: C.teal, textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: "10px" }}>Caractéristiques</p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "10px", marginBottom: "24px" }}>
              {physique.map((p) => (
                <div key={p.label} style={{ background: C.arctic, borderRadius: "12px", padding: "12px 14px" }}>
                  <p style={{ fontSize: "10px", fontWeight: 700, color: C.gray, textTransform: "uppercase", display: "flex", alignItems: "center", gap: "6px" }}><p.icon size={12} /> {p.label}</p>
                  <p style={{ fontSize: "14px", fontWeight: 800, color: p.value ? C.teal : C.gray, marginTop: "4px" }}>{p.value || "—"}</p>
                </div>
              ))}
            </div>
          </>
        )}

        {/* Allergies & médical */}
        {aSante && (
          <>
            <p style={{ fontSize: "12px", fontWeight: 800, color: C.teal, textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: "10px" }}>Santé</p>
            <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginBottom: "24px" }}>
              {enfant.allergies && (
                <div style={{ background: "#fef3c7", borderRadius: "12px", padding: "12px 14px" }}>
                  <p style={{ fontSize: "10px", fontWeight: 700, color: "#b45309", textTransform: "uppercase", display: "flex", alignItems: "center", gap: "6px" }}>
                    <AlertTriangle size={12} /> Allergies
                  </p>
                  <p style={{ fontSize: "13px", fontWeight: 700, color: "#92400e", marginTop: "4px", whiteSpace: "pre-wrap" }}>
                    {enfant.allergies}
                  </p>
                </div>
              )}
              {enfant.informationsComplementaires && (
                <div style={{ background: C.arctic, borderRadius: "12px", padding: "12px 14px" }}>
                  <p style={{ fontSize: "10px", fontWeight: 700, color: C.gray, textTransform: "uppercase" }}>Informations complémentaires</p>
                  <p style={{ fontSize: "13px", color: C.teal, marginTop: "4px", whiteSpace: "pre-wrap" }}>
                    {enfant.informationsComplementaires}
                  </p>
                </div>
              )}
            </div>
          </>
        )}

        {/* Documents */}
        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "10px", flexWrap: "wrap" }}>
          <p style={{ fontSize: "12px", fontWeight: 800, color: C.teal, textTransform: "uppercase", letterSpacing: "0.5px" }}>Documents ({documents.length})</p>
          {docsValides > 0 && <span style={{ background: "#d1fae5", color: "#065f46", padding: "2px 8px", borderRadius: "6px", fontSize: "11px", fontWeight: 700 }}>{docsValides} validé{docsValides > 1 ? "s" : ""}</span>}
          {docsEnCours > 0 && <span style={{ background: "#fef3c7", color: "#92400e", padding: "2px 8px", borderRadius: "6px", fontSize: "11px", fontWeight: 700 }}>{docsEnCours} en vérif.</span>}
          {docsManquants > 0 && <span style={{ background: "#fee2e2", color: "#991b1b", padding: "2px 8px", borderRadius: "6px", fontSize: "11px", fontWeight: 700 }}>{docsManquants} manquant{docsManquants > 1 ? "s" : ""}</span>}
        </div>
        {documents.length === 0 ? (
          <p style={{ fontSize: "13px", color: C.gray, marginBottom: "24px" }}>Aucun document rattaché à ce {motPersonne}.</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "24px" }}>
            {documents.map((doc) => (
              <DocumentValidationRow key={doc.id} doc={doc} />
            ))}
          </div>
        )}

        {/* Inscriptions */}
        <p style={{ fontSize: "12px", fontWeight: 800, color: C.teal, textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: "10px" }}>Inscriptions ({inscriptions.length})</p>
        {inscriptions.length === 0 ? (
          <p style={{ fontSize: "13px", color: C.gray, marginBottom: "24px" }}>Aucune inscription.</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "24px" }}>
            {inscriptions.map((ins) => {
              const colors = STATUT_INSCRIPTION_COLORS[ins.statut] || STATUT_INSCRIPTION_COLORS["Inscription envoyée"];
              const rendu = construireReponsesFiche(ins);
              return (
                <div key={ins.id} style={{ background: C.arctic, borderRadius: "12px", padding: "12px 14px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                    <div>
                      <p style={{ fontSize: "13px", fontWeight: 800, color: C.teal }}>{ins.sejour?.titre || "Séjour supprimé"}</p>
                      <p style={{ fontSize: "11px", color: C.gray, marginTop: "2px" }}>Inscrit le {new Date(ins.createdAt).toLocaleDateString("fr-FR")}</p>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      {ins.sejour?.formSchema && (
                        <button onClick={() => setEditInscription(ins)} title="Modifier les réponses" style={{ background: C.white, border: `1px solid ${C.lightGray}`, borderRadius: "8px", padding: "5px 10px", fontSize: "11px", fontWeight: 700, color: C.teal, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: "5px" }}><Edit size={12} /> Modifier</button>
                      )}
                      <button onClick={() => setChangerSejourIns(ins)} title="Changer de séjour" style={{ background: C.white, border: `1px solid ${C.lightGray}`, borderRadius: "8px", padding: "5px 10px", fontSize: "11px", fontWeight: 700, color: C.teal, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: "5px" }}><Repeat size={12} /> Changer de séjour</button>
                      <span style={{ background: colors.bg, color: colors.color, padding: "4px 10px", borderRadius: "6px", fontSize: "11px", fontWeight: 700 }}>{ins.statut}</span>
                    </div>
                  </div>
                  {rendu.length > 0 && (
                    <div style={{ marginTop: "10px", borderTop: `1px solid ${C.lightGray}`, paddingTop: "12px", display: "flex", flexDirection: "column", gap: "10px" }}>
                      {rendu.map((item) =>
                        item.type === "section" ? (
                          <p key={item.id} style={{ fontSize: "15px", fontWeight: 900, color: C.teal, margin: "6px 0 0" }}>{item.label}</p>
                        ) : (
                          <div key={item.id}>
                            <span style={{ fontSize: "10px", fontWeight: 700, color: C.gray, textTransform: "uppercase", display: "block" }}>{item.label}</span>
                            <span style={{ fontSize: "13px", fontWeight: 600, color: C.teal, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
                              {item.value === true ? "Oui" : item.value === false ? "Non" : String(item.value)}
                            </span>
                          </div>
                        )
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Parent */}
        <p style={{ fontSize: "12px", fontWeight: 800, color: C.teal, textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: "10px" }}>{estSenior ? "Titulaire du compte" : "Représentant légal"}</p>
        <div style={{ background: C.arctic, borderRadius: "12px", padding: "14px 16px", display: "flex", flexDirection: "column", gap: "6px" }}>
          <p style={{ fontSize: "14px", fontWeight: 800, color: C.teal }}>{enfant.client?.prenom} {enfant.client?.nom}</p>
          <span style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", color: C.gray }}><Mail size={14} /> {enfant.client?.email || "Non renseigné"}</span>
          <span style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", color: C.gray }}><Phone size={14} /> {enfant.client?.telephone || "Non renseigné"}</span>
        </div>

        {/* Zone de suppression */}
        <div style={{ marginTop: "24px", paddingTop: "20px", borderTop: `1px solid ${C.arctic}`, display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
          <p style={{ fontSize: "12px", color: C.gray, flex: 1, minWidth: "200px" }}>
            {inscriptions.length > 0
              ? `Ce ${motPersonne} a des inscriptions : supprimez-les d'abord pour pouvoir le supprimer.`
              : "La suppression est définitive et retire aussi ses documents."}
          </p>
          <button
            onClick={async () => {
              if (inscriptions.length > 0) return;
              if (!window.confirm(`Supprimer définitivement la fiche de ${enfant.prenom} ${enfant.nom} ?`)) return;
              setIsDeleting(true);
              const res = await onDelete(enfant.id);
              setIsDeleting(false);
              if (res?.error) {
                alert(res.error);
              } else {
                onClose();
              }
            }}
            disabled={isDeleting || inscriptions.length > 0}
            style={{ display: "flex", alignItems: "center", gap: "8px", background: inscriptions.length > 0 ? C.arctic : "#fee2e2", color: inscriptions.length > 0 ? C.gray : "#991b1b", border: "none", padding: "12px 20px", borderRadius: "12px", fontWeight: 800, fontSize: "13px", cursor: isDeleting || inscriptions.length > 0 ? "not-allowed" : "pointer", flexShrink: 0 }}
          >
            <Trash2 size={15} /> {isDeleting ? "Suppression..." : (estSenior ? "Supprimer le participant" : "Supprimer l'enfant")}
          </button>
        </div>
      </div>

      {editInfos && <ModalEditerInfosEnfant enfant={enfant} estSenior={estSenior} onClose={() => setEditInfos(false)} />}
      {editInscription && <ModalEditerReponses ins={editInscription} onClose={() => setEditInscription(null)} />}
      {changerSejourIns && <ModalChangerSejour inscription={changerSejourIns} sejours={sejours} onClose={() => setChangerSejourIns(null)} />}
    </PagePleine>
  );
}

/* ── MODALE : QR CODE D'UN SÉJOUR ── */
function ModalQrCode({ sejour, onClose }) {
  const containerRef = useRef(null);
  const qrRef = useRef(null);
  const [pret, setPret] = useState(false);

  const url =
    typeof window !== "undefined"
      ? `${window.location.origin}/sejours-enfants-ados/${sejour.id}`
      : "";

  const slug = (sejour.titre || "sejour")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "sejour";

  useEffect(() => {
    let annule = false;
    (async () => {
      try {
        const mod = await import("qr-code-styling");
        if (annule) return;
        const QRCodeStyling = mod.default;
        const qr = new QRCodeStyling({
          width: 300,
          height: 300,
          type: "svg",
          data: url,
          margin: 6,
          qrOptions: { errorCorrectionLevel: "Q" },
          dotsOptions: { type: "dots", color: C.teal },
          backgroundOptions: { color: "#ffffff" },
          cornersSquareOptions: { type: "dot", color: C.teal },
          cornersDotOptions: { type: "dot", color: C.saffron },
        });
        qrRef.current = qr;
        const node = containerRef.current;
        if (node) {
          while (node.firstChild) node.removeChild(node.firstChild);
          qr.append(node);
          setPret(true);
        }
      } catch (e) {
        console.error("Erreur génération QR code", e);
      }
    })();
    return () => {
      annule = true;
      const node = containerRef.current;
      if (node) {
        while (node.firstChild) node.removeChild(node.firstChild);
      }
    };
  }, [url]);

  const telecharger = (extension) => {
    qrRef.current?.download({ name: `qr-${slug}`, extension });
  };

  return (
    <PagePleine onClose={onClose} z={9999}>
      <div onClick={(e) => e.stopPropagation()} style={{ background: C.white, width: "100%", maxWidth: "760px", borderRadius: "24px", padding: "32px", position: "relative", textAlign: "center" }}>

        <h2 style={{ fontSize: "18px", fontWeight: 900, color: C.teal, marginBottom: "4px" }}>QR code du séjour</h2>
        <p style={{ fontSize: "13px", color: C.gray, marginBottom: "20px" }}>{sejour.titre}</p>

        <div style={{ position: "relative", width: "300px", height: "300px", margin: "0 auto 16px" }}>
          {!pret && (
            <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "13px", color: C.gray }}>
              Génération...
            </span>
          )}
          {/* Conteneur piloté par qr-code-styling : React ne doit jamais y rendre d'enfants */}
          <div ref={containerRef} style={{ width: "300px", height: "300px" }} />
        </div>

        <p style={{ fontSize: "11px", color: C.gray, wordBreak: "break-all", marginBottom: "20px" }}>{url}</p>

        <div style={{ display: "flex", gap: "10px", justifyContent: "center" }}>
          <button onClick={() => telecharger("png")} disabled={!pret} style={{ background: C.yellow, color: C.teal, border: "none", padding: "12px 20px", borderRadius: "12px", fontWeight: 800, fontSize: "13px", cursor: pret ? "pointer" : "not-allowed", opacity: pret ? 1 : 0.5 }}>
            Télécharger PNG
          </button>
          <button onClick={() => telecharger("svg")} disabled={!pret} style={{ background: C.arctic, color: C.teal, border: "none", padding: "12px 20px", borderRadius: "12px", fontWeight: 800, fontSize: "13px", cursor: pret ? "pointer" : "not-allowed", opacity: pret ? 1 : 0.5 }}>
            SVG
          </button>
        </div>
      </div>
    </PagePleine>
  );
}

/* ── TABLEAUX / GRILLES ── */
function TableInscriptions({ data, onFicheEnfant, onChangerStatut }) {
  const PAS = 8;
  const [recherche, setRecherche] = useState("");
  const [limite, setLimite] = useState(PAS);
  // Recherche sans tenir compte des accents ni de la casse ("salome" trouve "Salomé")
  const normaliser = (t) => (t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const mots = normaliser(recherche).split(/\s+/).filter(Boolean);
  const trouvees = (data || []).filter((ins) => {
    const texte = normaliser([ins.enfant?.prenom, ins.enfant?.nom, ins.client?.prenom, ins.client?.nom, ins.sejour?.titre, ins.statut].join(" "));
    return mots.every((m) => texte.includes(m));
  });
  const recent = trouvees.slice(0, limite);
  return (
    <div style={{ background: C.white, borderRadius: "18px", padding: "32px", border: "1px solid #e6edef", boxShadow: "0 1px 2px rgba(17,76,90,0.04)" }}>
      <h2 style={{ fontSize: "18px", fontWeight: 800, color: C.teal, marginBottom: "16px" }}>Dernières Inscriptions</h2>
      <div style={{ position: "relative", marginBottom: "16px" }}>
        <Search size={16} color={C.gray} style={{ position: "absolute", left: "16px", top: "50%", transform: "translateY(-50%)" }} />
        <input
          type="search"
          value={recherche}
          onChange={(e) => { setRecherche(e.target.value); setLimite(PAS); }}
          placeholder="Rechercher un participant, un parent, un séjour..."
          aria-label="Rechercher dans les inscriptions"
          style={{ width: "100%", padding: "11px 18px 11px 42px", borderRadius: "999px", border: `1px solid ${C.lightGray}`, outline: "none", color: C.teal, fontWeight: 600, fontSize: "13px" }}
        />
      </div>
      {recent.length === 0 ? (
        <p style={{ fontSize: "13px", color: C.gray }}>{mots.length ? "Aucune inscription ne correspond à cette recherche." : "Aucune inscription pour le moment."}</p>
      ) : (
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr style={{ borderBottom: `2px solid ${C.arctic}`, textAlign: "left" }}>
            <th style={{ padding: "16px", fontSize: "12px", color: C.gray }}>PARTICIPANT</th>
            <th style={{ padding: "16px", fontSize: "12px", color: C.gray }}>SÉJOUR</th>
            <th style={{ padding: "16px", fontSize: "12px", color: C.gray }}>DATE</th>
            <th style={{ padding: "16px", fontSize: "12px", color: C.gray }}>STATUT</th>
          </tr></thead>
          <tbody>
            {recent.map(b => {
              const dotColor = b.enfant?.sexe === "M" ? "#3b82f6" : b.enfant?.sexe === "F" ? "#ec4899" : C.gray;
              return (
                <tr key={b.id} style={{ borderBottom: `1px solid ${C.arctic}` }}>
                  <td style={{ padding: "16px", fontSize: "13px", fontWeight: 700, color: C.teal }}>
                    <button
                      onClick={() => b.enfant?.id && onFicheEnfant(b.enfant.id)}
                      title="Voir la fiche complète de l'enfant"
                      style={{ display: "inline-flex", alignItems: "center", gap: "8px", background: "none", border: "none", padding: 0, cursor: "pointer", fontSize: "13px", fontWeight: 700, color: C.teal }}
                    >
                      <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: dotColor, flexShrink: 0 }} />
                      {b.enfant?.prenom} {b.enfant?.nom}
                    </button>
                  </td>
                  <td style={{ padding: "16px", fontSize: "13px" }}>{b.sejour?.titre}</td>
                  <td style={{ padding: "16px", fontSize: "13px", color: C.gray }}>{new Date(b.createdAt).toLocaleDateString("fr-FR")}</td>
                  <td style={{ padding: "16px" }}>
                    <StatutDropdown value={b.statut} onChange={(v) => onChangerStatut(b.id, v)} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      {trouvees.length > limite && (
        <div style={{ textAlign: "center", marginTop: "18px" }}>
          <button type="button" onClick={() => setLimite((l) => l + PAS)} style={{ background: C.arctic, color: C.teal, border: "none", padding: "11px 24px", borderRadius: "999px", fontWeight: 800, fontSize: "13px", cursor: "pointer" }}>
            Voir plus ({trouvees.length - limite} restante{trouvees.length - limite > 1 ? "s" : ""})
          </button>
        </div>
      )}
    </div>
  );
}

function TableSejours({ data, onEdit, onDelete, onToggleStatut, onToggleEnAvant, onDuplicate, onViewInscrits, onFormulaireTotemia, onShowQr, onShowChambres }) {
  const actionBtnStyle = { background: C.arctic, border: "none", width: "32px", height: "32px", borderRadius: "8px", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: C.teal, transition: "background 0.2s" };

  return (
    <div style={{ background: C.white, borderRadius: "18px", padding: "32px", border: "1px solid #e6edef", boxShadow: "0 1px 2px rgba(17,76,90,0.04)", overflowX: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse", minWidth: "800px" }}>
        <thead>
          <tr style={{ borderBottom: `2px solid ${C.arctic}`, textAlign: "left" }}>
            <th style={{ padding: "16px", width: "70px" }}></th>
            <th style={{ padding: "16px", fontSize: "12px", color: C.gray }}>SÉJOUR</th>
            <th style={{ padding: "16px", fontSize: "12px", color: C.gray }}>ÂGE</th>
            <th style={{ padding: "16px", fontSize: "12px", color: C.gray }}>REMPLISSAGE</th>
            <th style={{ padding: "16px", fontSize: "12px", color: C.gray }}>DATES</th>
            <th style={{ padding: "16px", fontSize: "12px", color: C.gray }}>PRIX</th>
            <th style={{ padding: "16px", fontSize: "12px", color: C.gray, textAlign: "right" }}>ACTIONS</th>
          </tr>
        </thead>
        <tbody>
          {data?.map(s => {
            const nbInscrits = s._count?.inscriptions || s.inscriptions?.length || 0;
            const places = s.places || 0;
            const pourcentage = places > 0 ? Math.min(100, Math.round((nbInscrits / places) * 100)) : 0;
            const jaugeColor = pourcentage >= 100 ? "#f63656" : pourcentage >= 80 ? C.saffron : "#10b981";
            const isPublie = s.statut === "Publié";
            const isEnAvant = s.enAvant;

            return (
              <tr key={s.id} className="hover-row" style={{ borderBottom: `1px solid ${C.arctic}`, transition: "all 0.2s", background: isPublie ? "transparent" : "#f8fafc", opacity: isPublie ? 1 : 0.6 }} onMouseOver={e => e.currentTarget.style.background = C.arctic} onMouseOut={e => e.currentTarget.style.background = isPublie ? "transparent" : "#f8fafc"}>
                <td style={{ padding: "16px" }}>
                  <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                    <button onClick={() => onToggleStatut(s.id, isPublie ? "Brouillon" : "Publié")} style={{ background: "none", border: "none", cursor: "pointer", display: "flex", opacity: 1 }} title={isPublie ? "Masquer" : "Publier"}><Eye size={18} color={isPublie ? "#10b981" : C.gray} /></button>
                    <button onClick={() => onToggleEnAvant(s.id, !isEnAvant)} style={{ background: "none", border: "none", cursor: "pointer", display: "flex", opacity: 1 }} title={isEnAvant ? "Retirer" : "Mettre à l'affiche"}><Star size={18} color={isEnAvant ? C.yellow : C.gray} fill={isEnAvant ? C.yellow : "transparent"} /></button>
                  </div>
                </td>
                <td style={{ padding: "16px", fontSize: "13px", fontWeight: 800, filter: isPublie ? "none" : "grayscale(100%)" }}>
                  <a href={`/sejours-enfants-ados/${s.id}`} target="_blank" rel="noreferrer" title="Ouvrir la page du séjour (même en brouillon)" style={{ color: C.teal, textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "6px" }} onMouseOver={e => e.currentTarget.style.textDecoration = "underline"} onMouseOut={e => e.currentTarget.style.textDecoration = "none"}>
                    {s.titre} <ExternalLink size={11} style={{ opacity: 0.5, flexShrink: 0 }} />
                  </a>
                  <div style={{ fontSize: "11px", fontWeight: 600, color: C.gray, marginTop: "4px" }}>{s.saison}</div>
                </td>
                <td style={{ padding: "16px", fontSize: "13px", color: C.gray, fontWeight: 600 }}>{formatAge(s.tranchesAge)}</td>
                <td style={{ padding: "16px", minWidth: "140px", filter: isPublie ? "none" : "grayscale(100%)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", fontWeight: 700, color: C.teal, marginBottom: "6px" }}>
                    <span>{nbInscrits} inscrit{nbInscrits > 1 ? 's' : ''}</span><span style={{ color: C.gray }}>/ {places}</span>
                  </div>
                  <div style={{ width: "100%", height: "6px", background: C.lightGray, borderRadius: "3px", overflow: "hidden" }}>
                    <div style={{ width: `${pourcentage}%`, height: "100%", background: jaugeColor, borderRadius: "3px", transition: "width 0.3s" }} />
                  </div>
                </td>
                <td style={{ padding: "16px", fontSize: "13px", color: C.gray }}>{formatSejourDates(s.dateDebut, s.dateFin)}</td>
                <td style={{ padding: "16px", fontSize: "13px", fontWeight: 800, color: C.teal }}>{s.prix || 0} €</td>
                <td style={{ padding: "16px", display: "flex", gap: "6px", justifyContent: "flex-end", alignItems: "center" }}>
                  <div className="extra-actions" style={{ display: "flex", gap: "6px" }}>
                    <button title="Voir les inscrits" onClick={() => onViewInscrits(s)} style={{...actionBtnStyle, opacity: 1}}><Users size={15} /></button>
                    {s.gestionChambres && <button title="Vue d'ensemble des chambres" onClick={() => onShowChambres(s)} style={{...actionBtnStyle, opacity: 1}}><BedDouble size={15} /></button>}
                    <button title="Télécharger le formulaire Totemia (PDF)" onClick={() => onFormulaireTotemia(s)} style={{...actionBtnStyle, opacity: 1}}><ClipboardList size={15} /></button>
                    <button title="QR code du séjour" onClick={() => onShowQr(s)} style={{...actionBtnStyle, opacity: 1}}><QrCode size={15} /></button>
                  </div>
                  <button title="Dupliquer" onClick={() => onDuplicate(s.id)} style={{...actionBtnStyle, opacity: 1}}><Copy size={15} /></button>
                  <button title="Éditer" onClick={() => onEdit(s)} style={{...actionBtnStyle, opacity: 1}}><Edit size={15} /></button>
                  <button title="Supprimer" onClick={() => onDelete(s.id)} style={{ ...actionBtnStyle, color: "#f63656", background: "#f6365615", opacity: 1 }}><Trash2 size={15} /></button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function GridSejours({ data, onEdit, onDelete, onToggleStatut, onToggleEnAvant, onDuplicate, onViewInscrits, onFormulaireTotemia, onShowQr, onShowChambres }) {
  const actionBtnStyle = { background: "transparent", border: "none", width: "32px", height: "32px", borderRadius: "8px", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: C.gray };

  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))", gap: "20px" }}>
      {data?.map(s => {
        const nbInscrits = s._count?.inscriptions || s.inscriptions?.length || 0;
        const places = s.places || 0;
        const pourcentage = places > 0 ? Math.min(100, Math.round((nbInscrits / places) * 100)) : 0;
        const jaugeColor = pourcentage >= 100 ? "#f63656" : pourcentage >= 80 ? C.saffron : "#10b981";
        const isPublie = s.statut === "Publié";
        const isEnAvant = s.enAvant;

        return (
          <div key={s.id} className="hover-row" style={{ background: isPublie ? C.white : "#f8fafc", borderRadius: "20px", overflow: "hidden", border: "1px solid #e6edef", boxShadow: "0 1px 2px rgba(17,76,90,0.04)", border: `1px solid ${C.lightGray}`, display: "flex", flexDirection: "column", opacity: isPublie ? 1 : 0.6, transition: "all 0.2s" }}>
            <div style={{ height: "130px", background: C.arctic, position: "relative", overflow: "hidden" }}>
              {s.imageUrl ? <img src={s.imageUrl} style={{width:'100%', height:'100%', objectFit:'cover', filter: isPublie ? "none" : "grayscale(100%)"}} /> : <ImageIcon size={32} color={C.gray} style={{opacity:0.3, position:'absolute', top:'50%', left:'50%', transform:'translate(-50%,-50%)'}} />}
              <div style={{ position: "absolute", top: "12px", left: "12px", display: "flex", gap: "8px" }}>
                <button onClick={() => onToggleStatut(s.id, isPublie ? "Brouillon" : "Publié")} style={{ background: "rgba(255,255,255,0.9)", border: "none", borderRadius: "8px", padding: "6px", cursor: "pointer", display: "flex", boxShadow: "0 2px 8px rgba(0,0,0,0.1)", opacity: 1 }}><Eye size={14} color={isPublie?"#10b981":C.gray} /></button>
                <button onClick={() => onToggleEnAvant(s.id, !isEnAvant)} style={{ background: "rgba(255,255,255,0.9)", border: "none", borderRadius: "8px", padding: "6px", cursor: "pointer", display: "flex", boxShadow: "0 2px 8px rgba(0,0,0,0.1)", opacity: 1 }}><Star size={14} color={isEnAvant ? C.yellow : C.gray} fill={isEnAvant ? C.yellow : "transparent"} /></button>
              </div>
              <div style={{ position: "absolute", top: "12px", right: "12px", background: C.white, padding: "6px 10px", borderRadius: "10px", fontSize: "12px", fontWeight: 800, color: C.teal, boxShadow: "0 2px 8px rgba(0,0,0,0.1)" }}>{s.prix || "0"} €</div>
            </div>
            
            <div style={{ padding: "16px", flex: 1, filter: isPublie ? "none" : "grayscale(100%)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "16px" }}>
                <h3 style={{ fontSize: "16px", fontWeight: 800, lineHeight: 1.3 }}>
                  <a href={`/sejours-enfants-ados/${s.id}`} target="_blank" rel="noreferrer" title="Ouvrir la page du séjour (même en brouillon)" style={{ color: C.teal, textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "6px" }} onMouseOver={e => e.currentTarget.style.textDecoration = "underline"} onMouseOut={e => e.currentTarget.style.textDecoration = "none"}>
                    {s.titre} <ExternalLink size={11} style={{ opacity: 0.5, flexShrink: 0 }} />
                  </a>
                </h3>
                <span style={{ background: C.arctic, padding: "4px 8px", borderRadius: "6px", fontSize: "10px", fontWeight: 800, color: C.teal, textTransform: "uppercase", flexShrink: 0 }}>{s.saison}</span>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginBottom: "20px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "12px", color: C.gray, fontWeight: 600 }}><CalendarDays size={16} color={C.saffron} /> {formatSejourDates(s.dateDebut, s.dateFin)}</div>
                <div style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "12px", color: C.gray, fontWeight: 600 }}><MapPin size={16} color={"#10b981"} /> {s.lieu || "Lieu à définir"}</div>
                <div style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "12px", color: C.gray, fontWeight: 600 }}><Users size={16} color={C.teal} /> {formatAge(s.tranchesAge)}</div>
              </div>
              <div style={{ background: C.arctic + "60", padding: "12px", borderRadius: "12px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", fontWeight: 700, color: C.teal, marginBottom: "6px" }}><span>{nbInscrits} inscrit{nbInscrits > 1 ? 's' : ''}</span><span style={{ color: C.gray }}>/ {places} max.</span></div>
                <div style={{ width: "100%", height: "6px", background: C.lightGray, borderRadius: "3px", overflow: "hidden" }}><div style={{ width: `${pourcentage}%`, height: "100%", background: jaugeColor, borderRadius: "3px" }} /></div>
              </div>
            </div>

            <div style={{ padding: "12px 16px", borderTop: `1px solid ${C.lightGray}`, display: "flex", justifyContent: "space-between", background: C.arctic + "40" }}>
              <div className="extra-actions" style={{ display: "flex", gap: "4px" }}><button title="Voir les inscrits" onClick={() => onViewInscrits(s)} style={{...actionBtnStyle, opacity: 1}}><Users size={16} /></button>{s.gestionChambres && <button title="Vue d'ensemble des chambres" onClick={() => onShowChambres(s)} style={{...actionBtnStyle, opacity: 1}}><BedDouble size={16} /></button>}<button title="Télécharger le formulaire Totemia (PDF)" onClick={() => onFormulaireTotemia(s)} style={{...actionBtnStyle, opacity: 1}}><ClipboardList size={16} /></button><button title="QR code du séjour" onClick={() => onShowQr(s)} style={{...actionBtnStyle, opacity: 1}}><QrCode size={16} /></button></div>
              <div style={{ display: "flex", gap: "4px" }}><button title="Dupliquer" onClick={() => onDuplicate(s.id)} style={{...actionBtnStyle, opacity: 1}}><Copy size={16} /></button><button title="Éditer" onClick={() => onEdit(s)} style={{...actionBtnStyle, opacity: 1}}><Edit size={16} /></button><button title="Supprimer" onClick={() => onDelete(s.id)} style={{...actionBtnStyle, color: "#f63656", opacity: 1}}><Trash2 size={16} /></button></div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function GridAlbums({ data, onEdit, onDelete }) {
  const actionBtnStyle = { background: "transparent", border: "none", width: "32px", height: "32px", borderRadius: "8px", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: C.gray };

  if (!data || data.length === 0) {
    return (
      <div style={{ background: C.white, borderRadius: "24px", padding: "48px", textAlign: "center", color: C.gray }}>
        <ImageIcon size={40} style={{ opacity: 0.2, marginBottom: "16px", margin: "0 auto" }} />
        <p>Aucun album photo pour le moment.</p>
      </div>
    );
  }

  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))", gap: "20px" }}>
      {data.map((album) => (
        <div key={album.id} style={{ background: C.white, borderRadius: "20px", overflow: "hidden", border: "1px solid #e6edef", boxShadow: "0 1px 2px rgba(17,76,90,0.04)", border: `1px solid ${C.lightGray}`, display: "flex", flexDirection: "column" }}>
          <div style={{ height: "150px", background: C.arctic, position: "relative", overflow: "hidden" }}>
            {album.photos?.[0] ? <img src={album.photos[0].url} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <ImageIcon size={32} color={C.gray} style={{ opacity: 0.3, position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-50%)" }} />}
            <div style={{ position: "absolute", top: "12px", right: "12px", background: C.white, padding: "6px 10px", borderRadius: "10px", fontSize: "12px", fontWeight: 800, color: C.teal, boxShadow: "0 2px 8px rgba(0,0,0,0.1)" }}>{album.photos?.length || 0} photo{(album.photos?.length || 0) > 1 ? "s" : ""}</div>
          </div>
          <div style={{ padding: "16px", flex: 1 }}>
            <h3 style={{ fontSize: "15px", fontWeight: 800, color: C.teal, marginBottom: "6px" }}>{album.titre}</h3>
            {album.sejour && <p style={{ fontSize: "12px", color: C.gray, fontWeight: 600 }}>Lié à : {album.sejour.titre}</p>}
          </div>
          <div style={{ padding: "12px 16px", borderTop: `1px solid ${C.lightGray}`, display: "flex", justifyContent: "flex-end", background: C.arctic + "40" }}>
            <div style={{ display: "flex", gap: "4px" }}>
              <button title="Éditer" onClick={() => onEdit(album)} style={{ ...actionBtnStyle }}><Edit size={16} /></button>
              <button title="Supprimer" onClick={() => onDelete(album.id)} style={{ ...actionBtnStyle, color: "#f63656" }}><Trash2 size={16} /></button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ── DASHBOARD PRINCIPAL ── */
/* Carte "Coordonnées" (onglet Paramètres) : adresse email, téléphone et adresse postale
   affichés partout sur le site (contact, mentions légales, footer, séjours...). Tant que
   rien n'est renseigné ici, le site garde ses valeurs historiques (voir lib/coordonnees.js). */
function ParametresCoordonneesCard({ parametres }) {
  const [form, setForm] = useState({
    emailContact: parametres?.emailContact || "",
    telephoneContact: parametres?.telephoneContact || "",
    adresseRue: parametres?.adresseRue || "",
    adresseVille: parametres?.adresseVille || "",
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const majChamp = (champ, valeur) => setForm((f) => ({ ...f, [champ]: valeur }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    const fd = new FormData();
    // On repart des paramètres existants pour ne pas écraser l'IBAN enregistré dans l'autre carte
    fd.set("ibanAsso", parametres?.ibanAsso || "");
    fd.set("bicAsso", parametres?.bicAsso || "");
    fd.set("titulaireIban", parametres?.titulaireIban || "");
    fd.set("emailContact", form.emailContact);
    fd.set("telephoneContact", form.telephoneContact);
    fd.set("adresseRue", form.adresseRue);
    fd.set("adresseVille", form.adresseVille);
    try {
      await modifierParametres(fd);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const champStyle = { width: "100%", padding: "12px 14px", borderRadius: "10px", border: `1px solid ${C.lightGray}`, fontSize: "14px", outline: "none", boxSizing: "border-box" };
  const labelStyle = { display: "block", fontSize: "11px", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.5px", color: C.gray, marginBottom: "6px" };

  return (
    <div style={{ background: C.white, borderRadius: "18px", padding: "28px", border: "1px solid #e6edef", boxShadow: "0 1px 2px rgba(17,76,90,0.04)", marginBottom: "32px" }}>
      <h2 style={{ fontSize: "20px", fontWeight: 900, color: C.teal, marginBottom: "6px" }}>📇 Coordonnées de l'association</h2>
      <p style={{ color: C.gray, fontSize: "14px", marginBottom: "20px", maxWidth: "680px", lineHeight: 1.6 }}>
        Email, téléphone et adresse affichés sur tout le site : page Contact, mentions légales, pied de page, fiches séjours… Un changement ici se répercute partout, sans avoir à modifier chaque page.
      </p>
      <form onSubmit={handleSubmit} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "16px", maxWidth: "820px" }}>
        <div>
          <label style={labelStyle}>Email de contact</label>
          <input type="email" style={champStyle} value={form.emailContact} onChange={(e) => majChamp("emailContact", e.target.value)} placeholder="contact@make-your-moment.com" />
        </div>
        <div>
          <label style={labelStyle}>Téléphone</label>
          <input style={champStyle} value={form.telephoneContact} onChange={(e) => majChamp("telephoneContact", e.target.value)} placeholder="+33 6 98 96 50 02" />
        </div>
        <div>
          <label style={labelStyle}>Adresse (rue)</label>
          <input style={champStyle} value={form.adresseRue} onChange={(e) => majChamp("adresseRue", e.target.value)} placeholder="16 avenue du Rond-Point" />
        </div>
        <div>
          <label style={labelStyle}>Code postal & ville</label>
          <input style={champStyle} value={form.adresseVille} onChange={(e) => majChamp("adresseVille", e.target.value)} placeholder="94370 Sucy-en-Brie" />
        </div>
        <div style={{ display: "flex", alignItems: "flex-end", gap: "12px" }}>
          <button type="submit" disabled={saving} style={{ background: C.yellow, color: C.teal, border: "none", padding: "12px 24px", borderRadius: "12px", fontWeight: 800, cursor: saving ? "wait" : "pointer", whiteSpace: "nowrap" }}>
            {saving ? "Enregistrement..." : "Enregistrer"}
          </button>
          {saved && <span style={{ color: "#10b981", fontWeight: 700, fontSize: "13px" }}>✓ Enregistré</span>}
        </div>
      </form>
    </div>
  );
}

/* Carte "Codes de réduction" (onglet Paramètres) : à partir d'un mot-clé, génère un code
   (lettres, chiffres, symboles) donnant droit au tarif « Habitant du Val-de-Marne & partenaires ». */
function ParametresCodesReductionCard({ codes }) {
  const [motCle, setMotCle] = useState("");
  const [liste, setListe] = useState(codes || []);
  const [erreur, setErreur] = useState("");
  const [copie, setCopie] = useState(null);
  const [loading, setLoading] = useState(false);

  const generer = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErreur("");
    const res = await genererCodeReduction(motCle);
    setLoading(false);
    if (res?.error) return setErreur(res.error);
    setListe((l) => [res.code, ...l]);
    setMotCle("");
  };

  const copier = async (c) => {
    try { await navigator.clipboard.writeText(c.code); setCopie(c.id); setTimeout(() => setCopie(null), 1500); } catch (err) { console.error(err); }
  };

  const basculer = async (c) => {
    setListe((l) => l.map((x) => (x.id === c.id ? { ...x, actif: !x.actif } : x)));
    await toggleCodeReduction(c.id);
  };

  const supprimer = async (c) => {
    if (!confirm(`Supprimer le code ${c.code} ?`)) return;
    setListe((l) => l.filter((x) => x.id !== c.id));
    await supprimerCodeReduction(c.id);
  };

  const champStyle = { flex: "1 1 220px", padding: "12px 14px", borderRadius: "10px", border: `1px solid ${C.lightGray}`, fontSize: "14px", outline: "none", boxSizing: "border-box" };
  const btn = { border: "none", padding: "8px 12px", borderRadius: "8px", fontWeight: 700, fontSize: "12px", cursor: "pointer" };

  return (
    <div style={{ background: C.white, borderRadius: "18px", padding: "28px", border: "1px solid #e6edef", boxShadow: "0 1px 2px rgba(17,76,90,0.04)", marginBottom: "32px" }}>
      <h2 style={{ fontSize: "20px", fontWeight: 900, color: C.teal, marginBottom: "6px" }}>🏷️ Codes de réduction Val-de-Marne</h2>
      <p style={{ color: C.gray, fontSize: "14px", marginBottom: "20px", maxWidth: "680px", lineHeight: 1.6 }}>
        Entrez le code exact souhaité (lettres, chiffres, symboles) : il est créé tel quel, en respectant majuscules et minuscules. Ce code donne la même réduction que le tarif « Habitant du Val-de-Marne &amp; partenaires » dans le formulaire d'inscription. Désactivez-le pour l'invalider.
      </p>
      <form onSubmit={generer} style={{ display: "flex", flexWrap: "wrap", gap: "12px", maxWidth: "620px", marginBottom: "8px" }}>
        <input style={champStyle} value={motCle} onChange={(e) => setMotCle(e.target.value)} placeholder="Code (ex : SUCY#2027!)" />
        <button type="submit" disabled={loading} style={{ background: C.yellow, color: C.teal, border: "none", padding: "12px 24px", borderRadius: "12px", fontWeight: 800, cursor: loading ? "wait" : "pointer" }}>
          {loading ? "Création..." : "Créer le code"}
        </button>
      </form>
      {erreur && <p style={{ color: "#dc2626", fontSize: "13px", fontWeight: 700, margin: "0 0 12px" }}>{erreur}</p>}
      <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginTop: "16px", maxWidth: "820px" }}>
        {liste.length === 0 && <p style={{ color: C.gray, fontSize: "13px" }}>Aucun code généré pour le moment.</p>}
        {liste.map((c) => (
          <div key={c.id} style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "10px", padding: "10px 14px", borderRadius: "12px", background: c.actif ? "#f0fdf4" : "#f3f4f6", opacity: c.actif ? 1 : 0.65 }}>
            <code style={{ fontSize: "15px", fontWeight: 800, color: C.teal, letterSpacing: "0.5px" }}>{c.code}</code>
            <span style={{ flex: 1 }} />
            <button type="button" onClick={() => copier(c)} style={{ ...btn, background: C.lightGray, color: C.teal }}>{copie === c.id ? "✓ Copié" : "Copier"}</button>
            <button type="button" onClick={() => basculer(c)} style={{ ...btn, background: C.lightGray, color: C.teal }}>{c.actif ? "Désactiver" : "Activer"}</button>
            <button type="button" onClick={() => supprimer(c)} style={{ ...btn, background: "#fee2e2", color: "#dc2626" }}>Supprimer</button>
          </div>
        ))}
      </div>
    </div>
  );
}

/* Carte "Paiement par virement" (onglet Paramètres) : configure l'IBAN de l'association.
   Une fois renseigné, il est ajouté automatiquement dans l'email de confirmation d'une
   famille qui choisit "Virement bancaire" comme moyen de paiement dans le formulaire. */
function ParametresVirementCard({ parametres }) {
  const [form, setForm] = useState({
    titulaireIban: parametres?.titulaireIban || "",
    ibanAsso: parametres?.ibanAsso || "",
    bicAsso: parametres?.bicAsso || "",
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const majChamp = (champ, valeur) => setForm((f) => ({ ...f, [champ]: valeur }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    const fd = new FormData();
    fd.set("titulaireIban", form.titulaireIban);
    fd.set("ibanAsso", form.ibanAsso);
    fd.set("bicAsso", form.bicAsso);
    // On repart des coordonnées existantes pour ne pas les écraser (autre carte du même formulaire)
    fd.set("emailContact", parametres?.emailContact || "");
    fd.set("telephoneContact", parametres?.telephoneContact || "");
    fd.set("adresseRue", parametres?.adresseRue || "");
    fd.set("adresseVille", parametres?.adresseVille || "");
    try {
      await modifierParametres(fd);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const champStyle = { width: "100%", padding: "12px 14px", borderRadius: "10px", border: `1px solid ${C.lightGray}`, fontSize: "14px", outline: "none", boxSizing: "border-box" };
  const labelStyle = { display: "block", fontSize: "11px", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.5px", color: C.gray, marginBottom: "6px" };

  return (
    <div style={{ background: C.white, borderRadius: "18px", padding: "28px", border: "1px solid #e6edef", boxShadow: "0 1px 2px rgba(17,76,90,0.04)", marginBottom: "32px" }}>
      <h2 style={{ fontSize: "20px", fontWeight: 900, color: C.teal, marginBottom: "6px" }}>💳 Paiement par virement</h2>
      <p style={{ color: C.gray, fontSize: "14px", marginBottom: "20px", maxWidth: "680px", lineHeight: 1.6 }}>
        Renseignez l'IBAN de l'association. Quand une famille choisit « Virement bancaire » comme moyen de paiement dans le formulaire d'inscription, ces informations sont ajoutées automatiquement dans son email de confirmation, sous forme d'un bloc avec les instructions de paiement.
      </p>
      <form onSubmit={handleSubmit} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "16px", maxWidth: "820px" }}>
        <div>
          <label style={labelStyle}>Titulaire du compte</label>
          <input style={champStyle} value={form.titulaireIban} onChange={(e) => majChamp("titulaireIban", e.target.value)} placeholder="Make Your Moment" />
        </div>
        <div>
          <label style={labelStyle}>IBAN</label>
          <input style={champStyle} value={form.ibanAsso} onChange={(e) => majChamp("ibanAsso", e.target.value)} placeholder="FR76 1027 8060 3600 0209 3910 120" />
        </div>
        <div>
          <label style={labelStyle}>BIC</label>
          <input style={champStyle} value={form.bicAsso} onChange={(e) => majChamp("bicAsso", e.target.value)} placeholder="CMCIFR2A" />
        </div>
        <div style={{ display: "flex", alignItems: "flex-end", gap: "12px" }}>
          <button type="submit" disabled={saving} style={{ background: C.yellow, color: C.teal, border: "none", padding: "12px 24px", borderRadius: "12px", fontWeight: 800, cursor: saving ? "wait" : "pointer", whiteSpace: "nowrap" }}>
            {saving ? "Enregistrement..." : "Enregistrer"}
          </button>
          {saved && <span style={{ color: "#10b981", fontWeight: 700, fontSize: "13px" }}>✓ Enregistré</span>}
        </div>
      </form>
    </div>
  );
}

export default function AdminDashboardClient({ stats, adminPrenom, parametres, inscriptions, sejours, enfants, animateurs, albums, prochainsDeparts, clients, codesReduction }) {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const [sejourEnEdition, setSejourEnEdition] = useState(null);
  const [animEnEdition, setAnimEnEdition] = useState(null);
  const [albumEnEdition, setAlbumEnEdition] = useState(null);
  const [sejourInscritsEnView, setSejourInscritsEnView] = useState(null);
  const [qrSejour, setQrSejour] = useState(null);
  const [chambresSejour, setChambresSejour] = useState(null);
  const [inscriptionACorriger, setInscriptionACorriger] = useState(null);
  const [inscriptionManuelleEnCours, setInscriptionManuelleEnCours] = useState(false);
  const [ficheEnfantId, setFicheEnfantId] = useState(null);
  const [rechercheEnfant, setRechercheEnfant] = useState("");
  const [filtreSejourId, setFiltreSejourId] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [viewMode, setViewMode] = useState("table");

  const [filterSaison, setFilterSaison] = useState("");
  const [filterAge, setFilterAge] = useState("");
  const [filterStatut, setFilterStatut] = useState("");
  const [sejoursSection, setSejoursSection] = useState("actifs"); // "actifs" | "archive"

  const today = new Date();
  const isSejourTermine = (s) => {
    const refDate = s.dateFin || s.dateDebut;
    return !!refDate && new Date(refDate) < today;
  };

  const sejoursTries = [...(sejours || [])].sort((a, b) => new Date(a.dateDebut) - new Date(b.dateDebut));
  const uniqueAges = [...new Set(sejoursTries.map(s => s.tranchesAge).filter(Boolean))];
  const sejoursArchives = sejoursTries.filter(isSejourTermine);
  const sejoursActifs = sejoursTries.filter(s => !isSejourTermine(s));

  const sejoursFiltres = (sejoursSection === "archive" ? sejoursArchives : sejoursActifs).filter(s => {
    if (filterSaison && s.saison !== filterSaison) return false;
    if (filterAge && s.tranchesAge !== filterAge) return false;
    if (filterStatut && s.statut !== filterStatut) return false;
    return true;
  });

  const handleDelete = async (id) => {
    if(window.confirm("Supprimer définitivement ce séjour ?")) { 
      await supprimerSejour(id); 
    }
  };

  const handleToggleStatut = async (id, nouveauStatut) => {
    await toggleStatut(id, nouveauStatut);
  };

  const handleToggleEnAvant = async (id, estEnAvant) => {
    await toggleEnAvant(id, estEnAvant);
  };

  const handleDuplicate = async (id) => {
    const copie = await dupliquerSejour(id);
    if (copie) setSejourEnEdition(copie);
  };

  const handleFormulaireTotemia = async (s) => {
    const res = await genererFormulaireTotemiaPdf(s.id);
    if (res?.error) return alert(res.error);
    const bytes = Uint8Array.from(atob(res.base64), (c) => c.charCodeAt(0));
    const blob = new Blob([bytes], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = res.filename || "formulaire-totemia.pdf";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  // ⚡ MàJ optimiste : l'UI change tout de suite, la revalidation serveur suit en arrière-plan
  const [statutsOptimistes, setStatutsOptimistes] = useState({});
  const [inscriptionsSupprimees, setInscriptionsSupprimees] = useState(() => new Set());

  const handleChangerStatutInscription = async (id, statut) => {
    setStatutsOptimistes((o) => ({ ...o, [id]: statut }));
    try {
      await changerStatutInscription(id, statut);
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteInscription = async (ins) => {
    const nom = ins.enfant ? `${ins.enfant.prenom} ${ins.enfant.nom}` : "cet inscrit";
    if (estActive(ins)) {
      if (!window.confirm(`Désinscrire ${nom} ? La famille reçoit un email et l'inscription reste visible comme « Annulée ».`)) return;
      return handleChangerStatutInscription(ins.id, "Annulée");
    }
    if (!window.confirm(`Supprimer définitivement l'inscription annulée de ${nom} ? La trace sera perdue.`)) return;
    setInscriptionsSupprimees((s) => new Set(s).add(ins.id));
    try {
      await supprimerInscription(ins.id);
    } catch (e) {
      console.error(e);
    }
  };

  const [renvoiEnCours, setRenvoiEnCours] = useState(null);
  const handleRenvoyerEmail = async (ins) => {
    const email = ins.client?.email;
    if (!email) return alert("Cette famille n'a pas d'adresse email renseignée.");
    if (!window.confirm(`Renvoyer l'email d'inscription à ${email} ?`)) return;
    setRenvoiEnCours(ins.id);
    const res = await renvoyerEmailInscription(ins.id);
    setRenvoiEnCours(null);
    alert(res?.error ? `Échec : ${res.error}` : `Email renvoyé à ${res.email}.`);
  };

  const handleDemanderReinfo = async (ins) => {
    const email = ins.client?.email;
    if (!email) return alert("Cette famille n'a pas d'adresse email renseignée.");
    if (!window.confirm(`Envoyer à ${email} une demande de re-remplissage du formulaire (prétexte : incident technique) ? Une copie part sur contact@make-your-moment.com.`)) return;
    setRenvoiEnCours(ins.id);
    const res = await demanderReinfoInscription(ins.id);
    setRenvoiEnCours(null);
    alert(res?.error ? `Échec : ${res.error}` : `Demande envoyée à ${res.email}.`);
  };

  const handleDeleteEnfant = async (id) => {
    const res = await supprimerEnfantAdmin(id);
    if (res?.success) setFicheEnfantId(null);
    return res;
  };

  const handleDeleteAlbum = async (id) => {
    if (window.confirm("Supprimer définitivement cet album et toutes ses photos ?")) {
      await supprimerAlbum(id);
    }
  };

  const featuredPhotos = (albums || []).flatMap(a => (a.photos || []).filter(p => p.enAvant));

  const handleUnfeaturePhoto = async (photoId) => {
    await togglePhotoEnAvant(photoId, false);
  };

  // ── Inscriptions & fiches enfants ──
  const ficheEnfant = (enfants || []).find((e) => e.id === ficheEnfantId) || null;

  // Vue des inscriptions avec les MàJ optimistes (statut / suppression) appliquées
  const inscriptionsVue = (inscriptions || [])
    .filter((ins) => !inscriptionsSupprimees.has(ins.id))
    .map((ins) => (statutsOptimistes[ins.id] ? { ...ins, statut: statutsOptimistes[ins.id] } : ins));

  // Couleur stable par séjour (assignée dans l'ordre de la liste des séjours)
  const sejourColorMap = {};
  (sejours || []).forEach((s, i) => { sejourColorMap[s.id] = SEJOUR_PALETTE[i % SEJOUR_PALETTE.length]; });
  const couleurSejour = (id) => sejourColorMap[id] || C.gray;

  // Séjours qui ont au moins une inscription (pour la barre de filtres)
  const sejoursAvecInscrits = (sejours || []).filter((s) =>
    inscriptionsVue.some((ins) => ins.sejourId === s.id)
  );

  const inscriptionsFiltrees = inscriptionsVue.filter((ins) => {
    if (filtreSejourId && ins.sejourId !== filtreSejourId) return false;
    const q = rechercheEnfant.trim().toLowerCase();
    if (!q) return true;
    const parent = `${ins.client?.prenom || ""} ${ins.client?.nom || ""}`.toLowerCase();
    return (
      `${ins.enfant?.prenom || ""} ${ins.enfant?.nom || ""}`.toLowerCase().includes(q) ||
      parent.includes(q) ||
      (ins.sejour?.titre || "").toLowerCase().includes(q)
    );
  });

  return (
    <AdminLayout sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} activeTab={activeTab} setActiveTab={setActiveTab} MENU={MENU} C={C} adminPrenom={adminPrenom} recherche={rechercheEnfant} onRecherche={(v) => { setRechercheEnfant(v); if (v.trim() && activeTab !== "inscriptions") setActiveTab("inscriptions"); }}>
      
      <style>{`
        .extra-actions { opacity: 0; transform: translateX(10px); transition: all 0.2s ease; }
        .hover-row:hover .extra-actions { opacity: 1; transform: translateX(0); }

        /* 🖥️ Grands écrans (ultrawide) : on exploite la largeur au lieu de laisser du vide */
        .admin-content table thead tr { background: #f6f9f8; }
        .admin-content table thead th { font-size: 11px !important; font-weight: 800 !important; text-transform: uppercase; letter-spacing: 0.6px; }
        .admin-content table thead th:first-child { border-radius: 10px 0 0 10px; }
        .admin-content table thead th:last-child { border-radius: 0 10px 10px 0; }
        .admin-content table tbody tr:hover { background: #f8fbfa; }
        .pp-wide { max-width: 760px; }
        .pp-mid { max-width: 760px; }
        .stack20 > * { margin-bottom: 20px; break-inside: avoid; }
        @media (min-width: 1200px) {
          .pp-wide, .pp-mid { max-width: 1100px; }
          .cols-2 { column-count: 2; column-gap: 48px; }
          .form-narrow { max-width: 900px; margin: 0 auto; width: 100%; }
        }
        @media (min-width: 1800px) {
          .pp-wide { max-width: 1560px; }
          .cols-3 { column-count: 3 !important; }
        }
        .wide-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 560px), 1fr)); gap: 12px; align-items: start; }
        @media (min-width: 1700px) {
          .dash-cols { display: grid !important; grid-template-columns: minmax(0, 1fr) minmax(0, 1.6fr); align-items: start; }
          .admin-cards { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 32px; align-items: start; }
          .admin-cards > .span-all { grid-column: 1 / -1; }
        }
      `}</style>

      <div className="admin-content" style={{ flex: 1, overflowY: "auto", padding: "32px 32px 40px" }}>
        <div style={{ maxWidth: "2400px", margin: "0 auto" }}>
          
          <div style={{ marginBottom: "28px" }}>
            <h1 style={{ fontSize: "26px", fontWeight: 900, color: C.teal, margin: 0 }}>
              {activeTab === "dashboard" && (
                <>Salut <span style={{ color: C.saffron }}>{adminPrenom || "l'équipe"}</span> 👋🏻</>
              )}
              {activeTab === "sejours" && "Séjours 🏕️"}
              {activeTab === "galerie" && "Galerie Photos 📸"}
              {activeTab === "inscriptions" && "Inscriptions 🧒"}
              {activeTab === "newsletter" && "Liste de diffusion 📧"}
              {activeTab === "modeles-newsletter" && "Modèles newsletter 📰"}
              {activeTab === "patinoire" && "Soirée patinoire ⛸️"}
              {activeTab === "statistiques" && "Statistiques 📊"}
              {activeTab === "settings" && "Paramètres & Équipe ⚙️"}
            </h1>
            {SOUS_TITRES[activeTab] && <p style={{ fontSize: "14px", color: C.gray, margin: "6px 0 0" }}>{SOUS_TITRES[activeTab]}</p>}
          </div>

          {activeTab === "dashboard" && (
            <>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "24px", marginBottom: "32px" }}>
                <StatCard title="Inscriptions" value={stats?.inscriptionsTotal || 0} icon={FileText} color={C.saffron} />
                <StatCard title="CA (validé)" value={`${stats?.ca || 0} €`} icon={Euro} color={"#10b981"} />
                <StatCard title="Séjours publiés" value={stats?.sejoursActifs || 0} icon={Tent} color={C.teal} />
                <StatCard title="Familles" value={stats?.familles || 0} icon={Users} color={C.yellow} />
                <StatCard title="Docs manquants" value={stats?.documentsManquants || 0} icon={AlertTriangle} color={"#ef4444"} />
              </div>

              <div className="dash-cols" style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
                <div style={{ background: C.white, borderRadius: "18px", padding: "32px", border: "1px solid #e6edef", boxShadow: "0 1px 2px rgba(17,76,90,0.04)" }}>
                  <h2 style={{ fontSize: "18px", fontWeight: 800, color: C.teal, marginBottom: "20px", display: "flex", alignItems: "center", gap: "8px" }}><CalendarDays size={18} color={C.saffron} /> Prochains départs</h2>
                  {(!prochainsDeparts || prochainsDeparts.length === 0) ? (
                    <p style={{ fontSize: "13px", color: C.gray }}>Aucun départ à venir.</p>
                  ) : (
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: "16px" }}>
                      {prochainsDeparts.map((s) => (
                        <div key={s.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", background: C.arctic, borderRadius: "14px", padding: "14px 16px" }}>
                          <div>
                            <p style={{ fontSize: "13px", fontWeight: 800, color: C.teal }}>{s.titre}</p>
                            <p style={{ fontSize: "12px", color: C.gray, marginTop: "2px" }}>{formatSejourDates(s.dateDebut, s.dateFin)}</p>
                          </div>
                          <div style={{ display: "flex", gap: "6px", flexShrink: 0 }}>
                            <button onClick={() => { setActiveTab("sejours"); setSejourInscritsEnView(s); }} style={{ background: C.white, border: "none", width: "32px", height: "32px", borderRadius: "8px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: C.teal }} title="Voir les inscrits"><Users size={14} /></button>
                            <button onClick={() => { setActiveTab("sejours"); setSejourEnEdition(s); }} style={{ background: C.white, border: "none", width: "32px", height: "32px", borderRadius: "8px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: C.teal }} title="Modifier le séjour"><Edit size={14} /></button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <TableInscriptions data={inscriptionsVue} onFicheEnfant={setFicheEnfantId} onChangerStatut={handleChangerStatutInscription} />
              </div>
            </>
          )}

          {activeTab === "sejours" && (
            <>
              <div style={{ display: "flex", background: C.white, borderRadius: "12px", padding: "4px", border: `1px solid ${C.lightGray}`, width: "fit-content", marginBottom: "20px" }}>
                <button onClick={() => setSejoursSection("actifs")} style={{ display: "flex", alignItems: "center", gap: "8px", padding: "10px 18px", borderRadius: "8px", border: "none", cursor: "pointer", background: sejoursSection === "actifs" ? C.teal : "transparent", color: sejoursSection === "actifs" ? C.white : C.gray, fontWeight: 800, fontSize: "13px", transition: "all 0.2s" }}>
                  <Tent size={15} /> Actifs
                  <span style={{ background: sejoursSection === "actifs" ? "rgba(255,255,255,0.2)" : C.arctic, padding: "2px 8px", borderRadius: "999px", fontSize: "11px" }}>{sejoursActifs.length}</span>
                </button>
                <button onClick={() => setSejoursSection("archive")} style={{ display: "flex", alignItems: "center", gap: "8px", padding: "10px 18px", borderRadius: "8px", border: "none", cursor: "pointer", background: sejoursSection === "archive" ? C.teal : "transparent", color: sejoursSection === "archive" ? C.white : C.gray, fontWeight: 800, fontSize: "13px", transition: "all 0.2s" }}>
                  <Archive size={15} /> Archive
                  <span style={{ background: sejoursSection === "archive" ? "rgba(255,255,255,0.2)" : C.arctic, padding: "2px 8px", borderRadius: "999px", fontSize: "11px" }}>{sejoursArchives.length}</span>
                </button>
              </div>

              {sejoursSection === "archive" && (
                <div style={{ background: C.lilac, borderRadius: "12px", padding: "14px 18px", marginBottom: "20px", fontSize: "13px", color: C.teal, fontWeight: 600 }}>
                  Les séjours dont la date de fin est passée arrivent automatiquement ici. Ils restent modifiables et supprimables ; pour les retirer du site public, pensez à les repasser en "Brouillon".
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "24px", alignItems: "center", flexWrap: "wrap", gap: "16px" }}>

                <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
                  <div style={{ fontSize: "14px", fontWeight: 700, color: C.gray }}>{sejoursFiltres.length} séjour(s)</div>
                  
                  <div style={{ display: "flex", alignItems: "center", gap: "12px", borderLeft: `1px solid ${C.lightGray}`, paddingLeft: "16px" }}>
                    <Filter size={16} color={C.gray} />
                    <FilterDropdown value={filterStatut} onChange={setFilterStatut} options={[{ value: "Publié", label: "Affichés" }, { value: "Brouillon", label: "Masqués" }]} defaultLabel="Tous statuts" />
                    <FilterDropdown value={filterSaison} onChange={setFilterSaison} options={[{ value: "Automne", label: "Automne" }, { value: "Hiver", label: "Hiver" }, { value: "Printemps", label: "Printemps" }, { value: "Été", label: "Été" }]} defaultLabel="Toutes saisons" />
                    <FilterDropdown value={filterAge} onChange={setFilterAge} options={uniqueAges.map(age => ({ value: age, label: formatAge(age) }))} defaultLabel="Tous âges" />
                  </div>
                </div>

                <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
                  <button onClick={() => setSejourEnEdition("nouveau")} style={{ background: C.yellow, color: C.teal, border: "none", padding: "10px 16px", borderRadius: "10px", fontWeight: 800, cursor: "pointer" }}>+ Séjour</button>
                  <button onClick={() => setSejourEnEdition("nouveau-senior")} style={{ background: C.lilac, color: C.teal, border: "none", padding: "10px 16px", borderRadius: "10px", fontWeight: 800, cursor: "pointer" }}>+ Sortie Sénior</button>
                  <div style={{ display: "flex", background: C.white, borderRadius: "10px", padding: "4px", border: `1px solid ${C.lightGray}` }}>
                    <button onClick={() => setViewMode("table")} style={{ background: viewMode === "table" ? C.arctic : "transparent", color: viewMode === "table" ? C.teal : C.gray, border:'none', padding:'8px', borderRadius:'8px', cursor:'pointer', transition: "all 0.2s" }}><List size={18} /></button>
                    <button onClick={() => setViewMode("grid")} style={{ background: viewMode === "grid" ? C.arctic : "transparent", color: viewMode === "grid" ? C.teal : C.gray, border:'none', padding:'8px', borderRadius:'8px', cursor:'pointer', transition: "all 0.2s" }}><LayoutGrid size={18} /></button>
                  </div>
                </div>
              </div>
              
              {viewMode === "table" ? 
                <TableSejours data={sejoursFiltres} onEdit={setSejourEnEdition} onDelete={handleDelete} onToggleStatut={handleToggleStatut} onToggleEnAvant={handleToggleEnAvant} onDuplicate={handleDuplicate} onViewInscrits={setSejourInscritsEnView} onFormulaireTotemia={handleFormulaireTotemia} onShowQr={setQrSejour} onShowChambres={setChambresSejour} /> :
                <GridSejours data={sejoursFiltres} onEdit={setSejourEnEdition} onDelete={handleDelete} onToggleStatut={handleToggleStatut} onToggleEnAvant={handleToggleEnAvant} onDuplicate={handleDuplicate} onViewInscrits={setSejourInscritsEnView} onFormulaireTotemia={handleFormulaireTotemia} onShowQr={setQrSejour} onShowChambres={setChambresSejour} />}
            </>
          )}

          {activeTab === "inscriptions" && (
            <>
              {/* Filtres par séjour + recherche */}
              <div style={{ marginBottom: "20px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px", marginBottom: "14px" }}>
                  <div style={{ fontSize: "14px", fontWeight: 700, color: C.gray }}>
                    {inscriptionsFiltrees.length} inscription{inscriptionsFiltrees.length > 1 ? "s" : ""}
                    {filtreSejourId ? ` · ${(sejours || []).find((s) => s.id === filtreSejourId)?.titre || ""}` : ""}
                  </div>
                  <button
                    onClick={() => setInscriptionManuelleEnCours(true)}
                    style={{ background: C.yellow, color: C.teal, border: "none", padding: "10px 18px", borderRadius: "999px", fontWeight: 800, fontSize: "13px", cursor: "pointer", display: "flex", alignItems: "center", gap: "8px" }}
                  >
                    <Plus size={15} /> Inscription manuelle
                  </button>
                </div>

                <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", alignItems: "center" }}>
                  {sejoursAvecInscrits.length > 0 && (
                    <>
                      <button
                        onClick={() => setFiltreSejourId("")}
                        style={{ fontSize: "12px", fontWeight: 800, padding: "8px 16px", borderRadius: "999px", cursor: "pointer", border: `1px solid ${filtreSejourId === "" ? C.teal : C.lightGray}`, background: filtreSejourId === "" ? C.teal : C.white, color: filtreSejourId === "" ? C.white : C.teal }}
                      >
                        Tous ({inscriptionsVue.length})
                      </button>
                      {sejoursAvecInscrits.map((s) => {
                        const col = couleurSejour(s.id);
                        const actif = filtreSejourId === s.id;
                        const n = inscriptionsVue.filter((ins) => ins.sejourId === s.id).length;
                        return (
                          <button
                            key={s.id}
                            onClick={() => setFiltreSejourId(actif ? "" : s.id)}
                            style={{ display: "flex", alignItems: "center", gap: "7px", fontSize: "12px", fontWeight: 800, padding: "8px 16px", borderRadius: "999px", cursor: "pointer", border: `1px solid ${actif ? col : C.lightGray}`, background: actif ? col : C.white, color: actif ? C.white : C.teal }}
                          >
                            <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: actif ? C.white : col, flexShrink: 0 }} />
                            {s.titre} ({n})
                          </button>
                        );
                      })}
                    </>
                  )}

                  <div style={{ position: "relative", flex: "1 1 280px", minWidth: "220px" }}>
                    <Search size={18} color={C.gray} style={{ position: "absolute", left: "20px", top: "50%", transform: "translateY(-50%)" }} />
                    <input
                      type="text"
                      value={rechercheEnfant}
                      onChange={(e) => setRechercheEnfant(e.target.value)}
                      placeholder="Rechercher un enfant, un parent, un séjour..."
                      style={{ width: "100%", padding: "13px 22px 13px 48px", borderRadius: "999px", border: `1px solid ${C.lightGray}`, background: C.white, outline: "none", color: C.teal, fontWeight: 600, fontSize: "14px" }}
                      onFocus={(e) => (e.target.style.borderColor = C.yellow)}
                      onBlur={(e) => (e.target.style.borderColor = C.lightGray)}
                    />
                  </div>
                </div>
              </div>

              {inscriptionsVue.some(demandeEnAttente) && (
                <div style={{ background: C.white, borderRadius: "20px", border: "2px solid #fdba74", padding: "18px", marginBottom: "16px", display: "flex", flexDirection: "column", gap: "12px" }}>
                  <p style={{ fontSize: "14px", fontWeight: 900, color: "#9a3412", margin: 0 }}>Désinscriptions à valider ({inscriptionsVue.filter(demandeEnAttente).length})</p>
                  {inscriptionsVue.filter(demandeEnAttente).map((ins) => (
                    <div key={ins.id}>
                      <p style={{ fontSize: "13px", fontWeight: 800, color: C.teal, marginBottom: "6px" }}>{ins.enfant?.prenom} {ins.enfant?.nom} · {ins.sejour?.titre} · {ins.client?.prenom} {ins.client?.nom}</p>
                      <DemandeDesinscription ins={ins} onChangerStatut={handleChangerStatutInscription} />
                    </div>
                  ))}
                </div>
              )}

              {inscriptionsVue.length === 0 ? (
                <div style={{ background: C.white, padding: "40px", borderRadius: "20px", textAlign: "center", color: C.gray }}>
                  <FileText size={40} style={{ opacity: 0.2, margin: "0 auto 16px" }} />
                  <p>Aucune inscription pour le moment.</p>
                </div>
              ) : inscriptionsFiltrees.length === 0 ? (
                <div style={{ background: C.white, padding: "40px", borderRadius: "20px", textAlign: "center", color: C.gray }}>
                  <p>Aucune inscription ne correspond à ces critères.</p>
                </div>
              ) : (
                <div style={{ background: C.white, borderRadius: "20px", overflow: "hidden", border: "1px solid #e6edef", boxShadow: "0 1px 2px rgba(17,76,90,0.04)" }}>
                  {inscriptionsFiltrees.map((ins, idx) => {
                    const col = couleurSejour(ins.sejourId);
                    const docs = ins.enfant?.documents || [];
                    const envoyes = docs.filter((d) => d.statut !== "MANQUANT").length;
                    const total = docs.length;
                    const docColor = total === 0 ? C.gray : envoyes === 0 ? "#991b1b" : envoyes < total ? "#92400e" : "#065f46";
                    const dotColor = ins.enfant?.sexe === "M" ? "#3b82f6" : ins.enfant?.sexe === "F" ? "#ec4899" : C.gray;
                    return (
                      <div
                        key={ins.id}
                        style={{ display: "flex", alignItems: "center", gap: "16px", padding: "14px 18px", borderLeft: `5px solid ${col}`, borderBottom: idx < inscriptionsFiltrees.length - 1 ? `1px solid ${C.arctic}` : "none", flexWrap: "wrap" }}
                      >
                        <div style={{ flex: "1 1 220px", minWidth: 0 }}>
                          <button
                            onClick={() => ins.enfant?.id && setFicheEnfantId(ins.enfant.id)}
                            title="Voir la fiche complète de l'enfant"
                            style={{ display: "inline-flex", alignItems: "center", gap: "8px", background: "none", border: "none", padding: 0, cursor: "pointer", fontSize: "14px", fontWeight: 800, color: C.teal }}
                          >
                            <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: dotColor, flexShrink: 0 }} />
                            {ins.enfant?.prenom} {ins.enfant?.nom}
                          </button>
                          <p style={{ fontSize: "12px", color: C.gray, marginTop: "3px", display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                            <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
                              <span style={{ width: "7px", height: "7px", borderRadius: "50%", background: col, flexShrink: 0 }} />
                              {ins.sejour?.titre || "Séjour supprimé"}
                            </span>
                            <span>· {ins.client?.prenom} {ins.client?.nom}</span>
                            {trouverAdresseInscription(ins) && <span>· 📍 {trouverAdresseInscription(ins)}</span>}
                          </p>
                          {!estActive(ins) && ins.reponsesFormulaire?.[CLE_ANNULATION] && (
                            <p style={{ fontSize: "12px", color: "#991b1b", fontWeight: 700, marginTop: "3px" }}>{ins.reponsesFormulaire[CLE_ANNULATION]}</p>
                          )}
                        </div>

                        <div style={{ flex: "0 0 auto", fontSize: "12px", fontWeight: 700, color: docColor }}>
                          {total === 0 ? "Aucun document requis" : `${envoyes} document${envoyes > 1 ? "s" : ""} sur ${total} envoyé${envoyes > 1 ? "s" : ""}`}
                        </div>

                        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexShrink: 0 }}>
                          <StatutDropdown value={ins.statut} onChange={(v) => handleChangerStatutInscription(ins.id, v)} />
                          <button
                            onClick={() => handleRenvoyerEmail(ins)}
                            disabled={renvoiEnCours === ins.id}
                            title="Renvoyer l'email d'inscription à la famille"
                            style={{ background: C.arctic, border: "none", width: "30px", height: "30px", borderRadius: "8px", cursor: renvoiEnCours === ins.id ? "wait" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: C.teal, opacity: renvoiEnCours === ins.id ? 0.5 : 1 }}
                          >
                            <Mail size={13} />
                          </button>
                          <button
                            onClick={() => handleDemanderReinfo(ins)}
                            disabled={renvoiEnCours === ins.id}
                            title="Demander à la famille de re-remplir le formulaire (incident technique)"
                            style={{ background: C.arctic, border: "none", width: "30px", height: "30px", borderRadius: "8px", cursor: renvoiEnCours === ins.id ? "wait" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: C.saffron, opacity: renvoiEnCours === ins.id ? 0.5 : 1 }}
                          >
                            <ClipboardList size={13} />
                          </button>
                          <button
                            onClick={() => handleDeleteInscription(ins)}
                            title={estActive(ins) ? "Désinscrire" : "Supprimer définitivement"}
                            style={{ background: "#fee2e2", border: "none", width: "30px", height: "30px", borderRadius: "8px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#991b1b" }}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {activeTab === "galerie" && (
            <>
              <div style={{ marginBottom: "40px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: "16px", flexWrap: "wrap", gap: "12px" }}>
                  <div>
                    <h2 style={{ fontSize: "18px", fontWeight: 800, color: C.teal, display: "flex", alignItems: "center", gap: "8px" }}><Star size={18} color={C.yellow} fill={C.yellow} /> Photos à l'affiche</h2>
                    <p style={{ fontSize: "13px", color: C.gray, marginTop: "4px" }}>Ces photos sont affichées dans la section "Nos plus beaux souvenirs" de la page d'accueil.</p>
                  </div>
                </div>
                {featuredPhotos.length === 0 ? (
                  <div style={{ background: C.white, borderRadius: "20px", padding: "32px", textAlign: "center", color: C.gray, border: `1px dashed ${C.lightGray}` }}>
                    <p style={{ fontSize: "13px" }}>Aucune photo à l'affiche. Ouvrez un album et cliquez sur l'étoile d'une photo pour l'ajouter ici.</p>
                  </div>
                ) : (
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: "16px" }}>
                    {featuredPhotos.map((p) => (
                      <div key={p.id} style={{ borderRadius: "16px", overflow: "hidden", position: "relative", aspectRatio: "1 / 1", border: `2px solid ${C.yellow}` }}>
                        <img src={p.url} style={{ width: "100%", height: "100%", objectFit: "cover" }} alt="photo à l'affiche" />
                        <button onClick={() => handleUnfeaturePhoto(p.id)} title="Retirer de l'affiche" style={{ position: "absolute", top: "8px", right: "8px", background: "rgba(0,0,0,0.5)", border: "none", borderRadius: "50%", width: "26px", height: "26px", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}><Star size={14} color={C.yellow} fill={C.yellow} /></button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "24px", alignItems: "center", flexWrap: "wrap", gap: "16px" }}>
                <div style={{ fontSize: "14px", fontWeight: 700, color: C.gray }}>{albums?.length || 0} album(s)</div>
                <button onClick={() => setAlbumEnEdition("nouveau")} style={{ background: C.yellow, color: C.teal, border: "none", padding: "10px 16px", borderRadius: "10px", fontWeight: 800, cursor: "pointer" }}>+ Album photo</button>
              </div>
              <GridAlbums data={albums} onEdit={setAlbumEnEdition} onDelete={handleDeleteAlbum} />
            </>
          )}

          {activeTab === "newsletter" && <NewsletterSection />}

          {activeTab === "modeles-newsletter" && <NewsletterModeles />}

          {activeTab === "patinoire" && <PatinoireSection />}

          {activeTab === "statistiques" && <StatistiquesSection />}

          {activeTab === "settings" && (
            <div>
              <div className="admin-cards">
              <ParametresCoordonneesCard parametres={parametres} />
              <ParametresVirementCard parametres={parametres} />
              <ParametresCodesReductionCard codes={codesReduction} />
              <div className="span-all"><SignatureMailCard parametres={parametres} /></div>
              <QrCodeCard
                titre="📱 QR code — Page d'accueil"
                description="Un QR code vers la page d'accueil du site, à utiliser sur vos flyers, affiches ou tout autre support imprimé."
                path=""
                fileName="qr-make-your-moment-accueil"
              />
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: "32px", flexWrap: "wrap", gap: "16px" }}>
                <div>
                  <h2 style={{ fontSize: "24px", fontWeight: 900, color: C.teal, marginBottom: "8px" }}>L'équipe d'encadrants</h2>
                  <p style={{ color: C.gray, fontSize: "14px" }}>Gérez les membres affichés sur la page "Qui sommes-nous".</p>
                </div>
                <button onClick={() => setAnimEnEdition("nouveau")} style={{ background: C.yellow, color: C.teal, border: "none", padding: "12px 24px", borderRadius: "12px", fontWeight: 800, cursor: "pointer", display: "flex", alignItems: "center", gap: "8px" }}>
                  + Ajouter un membre
                </button>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: "24px" }}>
                {animateurs?.map(anim => (
                  <div key={anim.id} style={{ background: C.white, borderRadius: "24px", padding: "24px", border: "1px solid #e6edef", boxShadow: "0 1px 2px rgba(17,76,90,0.04)", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", position: "relative" }}>
                    
                    <div style={{ position: "absolute", top: "16px", right: "16px", display: "flex", gap: "8px" }}>
                      <button onClick={() => setAnimEnEdition(anim)} style={{ background: C.arctic, border: "none", width: "32px", height: "32px", borderRadius: "8px", cursor: "pointer", color: C.teal, display: "flex", alignItems: "center", justifyContent: "center" }}><Edit size={14}/></button>
                      <button onClick={async () => { if(window.confirm("Supprimer ce membre ?")) await supprimerAnimateur(anim.id); }} style={{ background: "#fef2f2", border: "none", width: "32px", height: "32px", borderRadius: "8px", cursor: "pointer", color: "#ef4444", display: "flex", alignItems: "center", justifyContent: "center" }}><Trash2 size={14}/></button>
                    </div>

                    <div style={{ width: "90px", height: "90px", borderRadius: "50%", background: C.arctic, overflow: "hidden", marginBottom: "16px" }}>
                      {anim.imageUrl ? <img src={anim.imageUrl} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <Users size={32} color={C.gray} style={{ marginTop: "28px" }}/>}
                    </div>
                    <h3 style={{ fontSize: "16px", fontWeight: 800, color: C.teal, marginBottom: "4px" }}>{anim.nom}</h3>
                    <p style={{ fontSize: "12px", fontWeight: 700, color: C.saffron, textTransform: "uppercase", letterSpacing: "1px", marginBottom: "12px" }}>{anim.role}</p>
                    <p style={{ fontSize: "13px", color: C.gray, lineHeight: 1.6 }}>{anim.bio}</p>
                  </div>
                ))}
                
                {(!animateurs || animateurs.length === 0) && (
                  <div style={{ gridColumn: "1/-1", textAlign: "center", padding: "40px 0", color: C.gray }}>
                    <Users size={40} style={{ opacity: 0.2, marginBottom: "16px", margin: "0 auto" }} />
                    <p>Aucun membre dans l'équipe pour le moment.</p>
                  </div>
                )}
              </div>
            </div>
          )}
          
        </div>
      </div>

      {sejourEnEdition && <ModalSejour sejourData={sejourEnEdition} setSejourEnEdition={setSejourEnEdition} isSubmitting={isSubmitting} setIsSubmitting={setIsSubmitting} />}
      {animEnEdition && <ModalAnimateur data={animEnEdition} setEdition={setAnimEnEdition} isSubmitting={isSubmitting} setIsSubmitting={setIsSubmitting} />}
      {albumEnEdition && <ModalAlbum albumData={albumEnEdition} setAlbumEnEdition={setAlbumEnEdition} sejours={sejours} isSubmitting={isSubmitting} setIsSubmitting={setIsSubmitting} />}
      {sejourInscritsEnView && <ModalInscrits sejour={sejourInscritsEnView} inscriptions={inscriptionsVue} onClose={() => setSejourInscritsEnView(null)} onChangerStatut={handleChangerStatutInscription} onDelete={handleDeleteInscription} onFicheEnfant={setFicheEnfantId} onCorrigerParticipant={setInscriptionACorriger} />}

      {inscriptionACorriger && (
        <ModalCorrigerParticipant
          inscription={inscriptionACorriger}
          autresParticipants={(inscriptionsVue || [])
            .filter((i) => i.clientId === inscriptionACorriger.clientId && i.enfant?.id && i.enfant.id !== inscriptionACorriger.enfant?.id)
            .map((i) => i.enfant)
            .filter((e, idx, arr) => arr.findIndex((x) => x.id === e.id) === idx)}
          onClose={() => setInscriptionACorriger(null)}
        />
      )}
      {qrSejour && <ModalQrCode sejour={qrSejour} onClose={() => setQrSejour(null)} />}
      {chambresSejour && <ModalChambres sejour={chambresSejour} inscriptions={inscriptionsVue} onClose={() => setChambresSejour(null)} />}
      {inscriptionManuelleEnCours && <ModalInscriptionManuelle clients={clients} sejours={sejours} onClose={() => setInscriptionManuelleEnCours(false)} />}
      {ficheEnfant && <ModalFicheEnfant enfant={ficheEnfant} sejours={sejours} onClose={() => setFicheEnfantId(null)} onDelete={handleDeleteEnfant} />}
    </AdminLayout>
  );
}