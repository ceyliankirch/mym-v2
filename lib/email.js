import fs from "fs";
import path from "path";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

// 📮 Emails transactionnels via l'API Brevo (https://api.brevo.com/v3/smtp/email).
// Un seul point de contact avec le fournisseur : la fonction send() ci-dessous.
const BREVO_API_URL = "https://api.brevo.com/v3/smtp/email";
const FROM = { name: "Make Your Moment", email: "noreply@make-your-moment.com" };
const SITE_URL = process.env.NEXT_PUBLIC_APP_URL || "https://mym-v2.vercel.app";

const C = {
  teal: "#114C5A",
  yellow: "#FFC801",
  saffron: "#FF9932",
  arctic: "#F1F6F4",
  red: "#e5484d",
  green: "#10b981",
};

function formatDate(dateStr) {
  if (!dateStr) return null;
  return new Date(dateStr).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
}

function formatPeriode(dateDebut, dateFin) {
  const d1 = formatDate(dateDebut);
  const d2 = formatDate(dateFin);
  if (!d1) return "";
  if (!d2 || d1 === d2) return `le ${d1}`;
  return `du ${d1} au ${d2}`;
}

/* ─── ICÔNES (documents) ──────────────────────────────────────────
   Outlook desktop (moteur Word) ne supporte pas le SVG inline : on
   utilise des emoji, qui s'affichent partout sans dépendance externe. */
const ICONS = {
  sante: "🩺",
  assurance: "🛡️",
  natation: "🏊",
  carte: "💳",
  document: "📄",
};

function iconForDocument(type) {
  const t = (type || "").toLowerCase();
  if (t.includes("sanitaire") || t.includes("médic")) return ICONS.sante;
  if (t.includes("assurance")) return ICONS.assurance;
  if (t.includes("natation") || t.includes("nage")) return ICONS.natation;
  if (t.includes("mutuelle") || t.includes("vitale") || t.includes("carte")) return ICONS.carte;
  return ICONS.document;
}

/* ─── GABARIT COMMUN (logo + habillage) ──────────────────────────── */
function emailShell({ title, emoji, bodyHtml }) {
  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <style>
          body { margin: 0; padding: 0; background: ${C.arctic}; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
          a { color: ${C.teal}; }
        </style>
      </head>
      <body style="margin:0; padding:0; background:${C.arctic};">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.arctic}; padding: 32px 16px;">
          <tr>
            <td align="center">
              <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px; width:100%;">
                <tr>
                  <td align="center" style="padding-bottom: 20px;">
                    <img src="${SITE_URL}/mym-logo-192.png" alt="Make Your Moment" width="56" height="56" style="border-radius: 14px; display:block;" />
                  </td>
                </tr>
                <tr>
                  <td bgcolor="${C.teal}" style="background-color: ${C.teal}; border-radius: 24px 24px 0 0; padding: 32px 32px 28px;" align="center">
                    <p style="margin:0 0 8px; font-size:11px; font-weight:800; letter-spacing:1.5px; text-transform:uppercase; color:${C.yellow};">Make Your Moment</p>
                    <h1 style="margin:0; font-size: 24px; font-weight: 900; color: #ffffff !important;">${emoji ? emoji + " " : ""}${title}</h1>
                  </td>
                </tr>
                <tr>
                  <td bgcolor="#ffffff" style="background-color: #ffffff; border-radius: 0 0 24px 24px; padding: 32px;">
                    ${bodyHtml}
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding: 24px 16px 0;">
                    <p style="margin:0; font-size:12px; color:#8aaa; line-height:1.6;">
                      Make Your Moment — Association loi 1901<br />
                      <a href="${SITE_URL}" style="color:#8aaa; text-decoration:underline;">make-your-moment.com</a>
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
    </html>
  `;
}

function paragraph(text) {
  return `<p style="margin:0 0 16px; font-size:15px; line-height:1.7; color:#41545c;">${text}</p>`;
}

function ctaButton(label, href, color = C.yellow, textColor = C.teal) {
  return `
    <table role="presentation" cellpadding="0" cellspacing="0" style="margin: 8px 0 24px;">
      <tr>
        <td style="border-radius: 999px; background: ${color};">
          <a href="${href}" style="display:inline-block; padding: 14px 28px; font-size:14px; font-weight:800; color:${textColor}; text-decoration:none;">${label}</a>
        </td>
      </tr>
    </table>
  `;
}

function documentsBox({ title, documents }) {
  if (!documents || documents.length === 0) return "";
  const rows = documents
    .map(
      (doc) => `
      <tr>
        <td style="padding: 10px 0;">
          <table role="presentation" cellpadding="0" cellspacing="0"><tr>
            <td style="width:36px; height:36px; border-radius:10px; background:${C.saffron}; font-size:18px; line-height:36px;" align="center" valign="middle">${iconForDocument(doc)}</td>
            <td style="padding-left:12px; font-size:14px; font-weight:700; color:${C.teal};">${doc}</td>
          </tr></table>
        </td>
      </tr>`
    )
    .join("");

  return `
    <div style="background:${C.arctic}; border-radius:16px; padding:20px 24px; margin: 8px 0 24px;">
      <p style="margin:0 0 8px; font-size:12px; font-weight:800; text-transform:uppercase; letter-spacing:1px; color:${C.teal};">${title}</p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}</table>
    </div>
  `;
}

// 🏦 Bloc "Instructions de paiement par virement", affiché quand la famille a choisi
// ce moyen de paiement et que l'IBAN de l'association est configuré (Admin → Paramètres)
function virementBox({ iban, bic, titulaire, reference, montant }) {
  if (!iban) return "";
  const ligne = (label, value) =>
    value
      ? `<tr><td style="padding: 5px 0; font-size:14px; color:${C.teal};"><strong>${label} :</strong> ${value}</td></tr>`
      : "";

  return `
    <div style="background:${C.arctic}; border-radius:16px; padding:20px 24px; margin: 8px 0 24px;">
      <p style="margin:0 0 8px; font-size:12px; font-weight:800; text-transform:uppercase; letter-spacing:1px; color:${C.teal};">Instructions de paiement par virement</p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        ${ligne("Titulaire du compte", titulaire)}
        ${ligne("IBAN", iban)}
        ${ligne("BIC", bic)}
        ${ligne("Référence à indiquer", reference)}
      </table>
      ${montant ? `<p style="margin:12px 0 0; font-size:13px; color:#41545c; line-height:1.6;">Merci d'indiquer la référence ci-dessus dans le libellé de votre virement de <strong>${montant}</strong>.</p>` : ""}
    </div>
  `;
}

// 💶 Modalités de paiement selon le moyen choisi par la famille (email de pré-inscription)
function modalitesPaiementBox({ moyenPaiement, virement, courrier, reference, montant }) {
  const moyen = String(moyenPaiement || "").trim().toLowerCase();
  const destinataire = [courrier?.titulaire, courrier?.adresse].filter(Boolean).join(" - ");
  let titre = "";
  let corps = "";

  if (moyen.includes("virement")) {
    return virementBox({ ...(virement || {}), reference, montant });
  } else if (moyen.includes("carte")) {
    titre = "Paiement par carte bancaire";
    corps = "Le paiement s'effectue en ligne via la plateforme sécurisée du Crédit Mutuel (5 € de frais bancaires inclus dans le montant ci-dessus). Utilisez le bouton de paiement ci-dessous.";
  } else if (moyen.includes("ancv") || moyen.includes("vacances")) {
    titre = "Paiement par chèques-vacances (ANCV)";
    corps = `Merci d'envoyer vos chèques-vacances${destinataire ? ` à : <strong>${destinataire}</strong>` : " à l'association"}, en précisant le nom et le prénom du participant.`;
  } else if (moyen.includes("chèque") || moyen.includes("cheque")) {
    titre = "Paiement par chèque";
    corps = `Merci d'établir votre chèque à l'ordre de <strong>${courrier?.titulaire || "l'association"}</strong> et de l'envoyer${courrier?.adresse ? ` à : <strong>${destinataire}</strong>` : ""}. Le paiement en 3 fois est autorisé.`;
  } else if (moyen.includes("espèce") || moyen.includes("espece") || moyen.includes("liquide")) {
    titre = "Paiement en espèces";
    corps = "Le règlement en espèces se fait directement auprès de notre équipe : merci de nous contacter pour convenir d'un rendez-vous de remise.";
  } else {
    return "";
  }

  return `
    <div style="background:${C.arctic}; border-radius:16px; padding:20px 24px; margin: 8px 0 24px;">
      <p style="margin:0 0 8px; font-size:12px; font-weight:800; text-transform:uppercase; letter-spacing:1px; color:${C.teal};">${titre}</p>
      <p style="margin:0; font-size:14px; color:#41545c; line-height:1.6;">${corps}</p>
    </div>
  `;
}

// 🪜 Bloc "Prochaines étapes" réutilisable (paiement + documents à fournir)
function prochainesEtapes({ lienPaiementCIC, documents, documentsTitle = "Documents à fournir" }) {
  const aDesDocuments = documents && documents.length > 0;
  if (!lienPaiementCIC && !aDesDocuments) return "";

  let etape = 1;
  return `
    <p style="margin:0 0 12px; font-size:12px; font-weight:800; text-transform:uppercase; letter-spacing:1px; color:${C.teal};">Prochaines étapes</p>
    ${lienPaiementCIC ? `
      ${paragraph(`${etape++}. Régler le séjour en ligne, en toute sécurité :`)}
      ${ctaButton("Procéder au paiement →", lienPaiementCIC, C.yellow, C.teal)}
    ` : ""}
    ${aDesDocuments ? `
      ${paragraph(`${etape++}. Nous transmettre les documents suivants :`)}
      ${documentsBox({ title: documentsTitle, documents })}
    ` : ""}
  `;
}

function footNote(text) {
  return `<p style="margin: 24px 0 0; font-size:13px; color:#8aaa; line-height:1.6;">${text}</p>`;
}

async function send({ to, subject, html, attachments, bcc }) {
  if (!process.env.BREVO_API_KEY) {
    console.warn("BREVO_API_KEY not configured, skipping email send");
    return { success: false, error: "BREVO_API_KEY not configured" };
  }
  const bccList = bcc ? (Array.isArray(bcc) ? bcc : [bcc]).filter(Boolean).map((e) => ({ email: e })) : null;
  try {
    const res = await fetch(BREVO_API_URL, {
      method: "POST",
      headers: {
        "api-key": process.env.BREVO_API_KEY,
        "content-type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify({
        sender: FROM,
        to: [{ email: to }],
        subject,
        htmlContent: html,
        ...(bccList && bccList.length > 0 ? { bcc: bccList } : {}),
        ...(attachments && attachments.length > 0 ? { attachment: attachments } : {}),
      }),
    });

    if (!res.ok) {
      const detail = await res.text();
      console.error("Error sending email (Brevo):", res.status, detail);
      return { success: false, error: `Brevo ${res.status}: ${detail}` };
    }

    const data = await res.json().catch(() => ({}));
    return { success: true, messageId: data.messageId };
  } catch (error) {
    console.error("Error sending email:", error);
    return { success: false, error: error.message };
  }
}

// Format de pièce jointe attendu par Brevo : { name, content (base64) }
function pdfAttachment(pdfBuffer, filename) {
  if (!pdfBuffer) return [];
  return [
    {
      name: filename,
      content: pdfBuffer.toString("base64"),
    },
  ];
}

// 🩺 Fiche sanitaire de liaison (document CERFA fourni par l'association).
// Le titre porte l'année du séjour (ex. "ANNEE 2026") : on recouvre la mention d'origine
// et on la réécrit à chaque envoi à partir de la date de début du séjour.
export async function ficheSanitaireAttachment(dateDebut) {
  try {
    const filePath = path.join(process.cwd(), "public", "fiche-sanitaire-de-liaison.pdf");
    const annee = (dateDebut ? new Date(dateDebut) : new Date()).getFullYear();
    let source;
    try {
      source = fs.readFileSync(filePath);
    } catch {
      // En production (Vercel), public/ n'est pas toujours présent dans la fonction serverless :
      // on récupère alors le PDF via l'URL publique du site.
      const res = await fetch(`${SITE_URL}/fiche-sanitaire-de-liaison.pdf`);
      if (!res.ok) throw new Error(`Téléchargement impossible (${res.status})`);
      source = Buffer.from(await res.arrayBuffer());
    }
    const pdf = await PDFDocument.load(source);
    const page = pdf.getPage(0);
    const font = await pdf.embedFont(StandardFonts.HelveticaBold);
    page.drawRectangle({ x: 50, y: 658, width: 230, height: 24, color: rgb(1, 1, 1) });
    page.drawText(`ANNEE ${annee}`, { x: 54.4, y: 665, size: 18, font, color: rgb(0, 0, 0) });
    const buffer = Buffer.from(await pdf.save());
    return pdfAttachment(buffer, "fiche-sanitaire-de-liaison.pdf");
  } catch (e) {
    console.error("Erreur génération fiche sanitaire de liaison", e);
    return [];
  }
}

function formatMontant(montant) {
  if (montant === undefined || montant === null) return null;
  return `${Number(montant).toFixed(2).replace(".", ",")} €`;
}

// 💳 Pré-inscription envoyée à la soumission, avec les modalités du moyen de paiement choisi.
// Par carte : bouton vers le bon lien (standard ou Val-de-Marne). La famille doit payer avant
// de recevoir l'email "Inscription validée". La fiche sanitaire est jointe dès cet email.
export async function sendPreInscriptionEmail({
  to,
  prenomEnfant,
  sejourTitre,
  lienPaiement,
  montantTotal,
  documentsManquants,
  pdfBuffer,
  moyenPaiement,
  virement, // { iban, bic, titulaire } — pour le virement
  courrier, // { titulaire, adresse } — destinataire des chèques / chèques-vacances
  nomComplet,
  dateDebut, // année affichée sur la fiche sanitaire
  inclureFicheSanitaire = false, // configurable par séjour (Admin → édition du séjour)
}) {
  if (!to) return { success: false, error: "No email address" };

  const montant = formatMontant(montantTotal);

  const html = emailShell({
    title: "Pré-inscription enregistrée",
    emoji: "📝",
    bodyHtml: `
      ${paragraph("Bonjour,")}
      ${paragraph(`Nous avons bien reçu la pré-inscription de <strong>${prenomEnfant}</strong> pour le séjour <strong>${sejourTitre}</strong>. Vous trouverez en pièce jointe un récapitulatif.`)}
      ${inclureFicheSanitaire ? paragraph("Vous trouverez également la fiche sanitaire de liaison : merci de la remplir et de l'uploader dans votre espace famille.") : ""}
      ${montant ? paragraph(`Pour rappel, le montant de votre inscription est de <strong>${montant}</strong>. Votre inscription sera validée une fois le paiement effectué.`) : ""}
      ${modalitesPaiementBox({ moyenPaiement, virement, courrier, reference: nomComplet || prenomEnfant, montant })}
      ${lienPaiement || documentsManquants?.length ? paragraph("Pour finaliser le dossier, il ne reste plus qu'à :") : ""}
      ${prochainesEtapes({
        lienPaiementCIC: lienPaiement,
        documents: documentsManquants,
      })}
      ${montant && lienPaiement ? footNote("Si vous avez déjà réglé le séjour, vous pouvez ignorer le bouton de paiement ci-dessus.") : ""}
    `,
  });

  return send({
    to,
    subject: `Pré-inscription de ${prenomEnfant} - ${sejourTitre}`,
    html,
    attachments: [
      ...pdfAttachment(pdfBuffer, "recapitulatif-inscription.pdf"),
      ...(inclureFicheSanitaire ? await ficheSanitaireAttachment(dateDebut) : []),
    ],
  });
}

// 📩 Accusé de réception envoyé dès qu'une inscription est soumise (aucun document à fournir)
export async function sendInscriptionReceivedEmail({ to, prenomEnfant, sejourTitre, lienPaiementCIC, pdfBuffer }) {
  if (!to) return { success: false, error: "No email address" };

  const html = emailShell({
    title: "Inscription bien reçue",
    emoji: "📩",
    bodyHtml: `
      ${paragraph("Bonjour,")}
      ${paragraph(`Nous avons le plaisir de vous confirmer la bonne réception de l'inscription de <strong>${prenomEnfant}</strong> au séjour <strong>${sejourTitre}</strong>.`)}
      ${paragraph("Vous trouverez en pièce jointe un récapitulatif de votre inscription. Votre dossier est en cours de traitement par notre équipe, vous recevrez un nouvel email dès qu'il sera validé.")}
      ${prochainesEtapes({ lienPaiementCIC })}
      ${ctaButton("Accéder à mon espace famille →", `${SITE_URL}/espace-famille`)}
      ${footNote("Une question en attendant ? N'hésitez pas à nous contacter, notre équipe se fera un plaisir de vous répondre.")}
    `,
  });

  return send({
    to,
    subject: `Inscription bien reçue pour ${prenomEnfant} - ${sejourTitre}`,
    html,
    attachments: pdfAttachment(pdfBuffer, "recapitulatif-inscription.pdf"),
  });
}

// 📋 Demande de documents envoyée après l'inscription
export async function sendDocumentsRequestEmail({ to, prenomEnfant, sejourTitre, documentsManquants, lienPaiementCIC, pdfBuffer }) {
  if (!to) return { success: false, error: "No email address" };

  const html = emailShell({
    title: "Confirmation d'inscription",
    emoji: "✅",
    bodyHtml: `
      ${paragraph("Bonjour,")}
      ${paragraph(`Nous avons bien reçu l'inscription de <strong>${prenomEnfant}</strong> pour le séjour <strong>${sejourTitre}</strong>. Vous trouverez en pièce jointe un récapitulatif de votre inscription.`)}
      ${paragraph("Pour finaliser le dossier, il ne reste plus qu'à :")}
      ${prochainesEtapes({ lienPaiementCIC, documents: documentsManquants })}
      ${ctaButton("Déposer mes documents →", `${SITE_URL}/espace-famille?tab=documents`)}
      ${footNote("Une question sur l'un de ces documents ? N'hésitez pas à nous contacter.")}
    `,
  });

  return send({
    to,
    subject: `Confirmation d'inscription de ${prenomEnfant} - ${sejourTitre}`,
    html,
    attachments: pdfAttachment(pdfBuffer, "recapitulatif-inscription.pdf"),
  });
}

// ✅ Confirmation envoyée à la famille quand l'inscription est validée (paiement reçu)
export async function sendInscriptionConfirmationEmail({
  to,
  prenomEnfant,
  nomEnfant,
  sejourTitre,
  dateDebut,
  dateFin,
  lienPaiementCIC,
  documentsRequis,
  montantARegler,
  virement, // { iban, bic, titulaire } — renseigné quand la famille a choisi de payer par virement
  enListeAttenteChambre, // séniors : en attente d'un binôme pour la chambre double
  inclureFicheSanitaire = true, // configurable par séjour (Admin → édition du séjour)
}) {
  if (!to) return { success: false, error: "No email address" };

  const periode = formatPeriode(dateDebut, dateFin);
  const nomComplet = [prenomEnfant, nomEnfant].filter(Boolean).join(" ");
  const montant = formatMontant(montantARegler);

  const html = emailShell({
    title: "Inscription validée !",
    emoji: "🎉",
    bodyHtml: `
      ${paragraph("Bonjour,")}
      ${paragraph(`Nous avons le plaisir de vous annoncer que l'inscription de <strong>${nomComplet || prenomEnfant}</strong> au séjour <strong>${sejourTitre}</strong>${periode ? ` ${periode}` : ""} a été validée !`)}
      ${enListeAttenteChambre
        ? paragraph("Vous avez choisi la chambre double en recherche d'un binôme : le paiement du séjour vous sera demandé plus tard, une fois la répartition des chambres finalisée.")
        : montant ? paragraph(`Pour rappel, le montant à régler pour ce séjour est de <strong>${montant}</strong>.`) : ""}
      ${!enListeAttenteChambre && virement?.iban ? virementBox({ ...virement, reference: nomComplet || prenomEnfant, montant }) : ""}
      ${inclureFicheSanitaire ? paragraph("Vous trouverez ci-joint la fiche sanitaire de liaison : merci de la remplir et de l'uploader dans votre espace famille.") : ""}
      ${prochainesEtapes({ lienPaiementCIC, documents: documentsRequis })}
      ${ctaButton("Accéder à mon espace famille →", `${SITE_URL}/espace-famille?tab=documents`)}
      ${footNote("Si vous avez la moindre question sur la suite, notre équipe reste à votre disposition.")}
    `,
  });

  return send({
    to,
    subject: `Inscription confirmée pour ${prenomEnfant} - ${sejourTitre}`,
    html,
    attachments: inclureFicheSanitaire ? await ficheSanitaireAttachment(dateDebut) : [],
  });
}

// ❌ Notification envoyée à la famille quand l'inscription est annulée
export async function sendInscriptionCancelledEmail({ to, prenomEnfant, sejourTitre }) {
  if (!to) return { success: false, error: "No email address" };

  const html = emailShell({
    title: "Inscription annulée",
    emoji: "❌",
    bodyHtml: `
      ${paragraph("Bonjour,")}
      ${paragraph(`L'inscription de <strong>${prenomEnfant}</strong> au séjour <strong>${sejourTitre}</strong> a été annulée.`)}
      ${footNote("Si vous pensez qu'il s'agit d'une erreur, ou pour toute question, n'hésitez pas à nous contacter — nous serons ravis de vous aider.")}
    `,
  });

  return send({ to, subject: `Inscription annulée pour ${prenomEnfant} - ${sejourTitre}`, html });
}

// 📝 Demande à la famille de re-compléter le formulaire d'inscription (prétexte : incident technique)
export async function sendDemandeReinfoEmail({ to, prenomEnfant, sejourTitre }) {
  if (!to) return { success: false, error: "No email address" };

  const pour = prenomEnfant ? ` de <strong>${prenomEnfant}</strong>` : "";
  const html = emailShell({
    title: "Informations à recompléter",
    emoji: "📝",
    bodyHtml: `
      ${paragraph("Bonjour,")}
      ${paragraph(`Suite à un incident technique survenu sur nos serveurs, les informations que vous aviez renseignées pour l'inscription${pour} au séjour <strong>${sejourTitre}</strong> n'ont pas pu être enregistrées correctement.`)}
      ${paragraph("Merci de bien vouloir vous reconnecter à votre espace famille et de compléter à nouveau le formulaire d'inscription — cela ne prend que quelques minutes.")}
      ${ctaButton("Compléter mes informations →", `${SITE_URL}/espace-famille`)}
      ${footNote("Toutes nos excuses pour la gêne occasionnée. Notre équipe reste à votre disposition pour toute question.")}
    `,
  });

  return send({
    to,
    bcc: "contact@make-your-moment.com",
    subject: `Informations à recompléter — ${sejourTitre}`,
    html,
  });
}

const NOTIF_INFO_ROW = (label, value) => `
  <tr>
    <td style="padding: 6px 0; font-size:13px; color:#8aaa; font-weight:700; width:140px;">${label}</td>
    <td style="padding: 6px 0; font-size:13px; color:${C.teal}; font-weight:700;">${value || "Non renseigné"}</td>
  </tr>
`;

// ✅ Confirmation à la famille que ses informations d'inscription ont été mises à jour
export async function sendInfosMisesAJourEmail({ to, prenomEnfant, sejourTitre, reponses }) {
  if (!to) return { success: false, error: "No email address" };

  const pour = prenomEnfant ? ` de <strong>${prenomEnfant}</strong>` : "";
  const lignes = reponses && typeof reponses === "object"
    ? Object.entries(reponses)
        .map(([k, v]) => `
          <tr>
            <td style="padding:8px 0; font-size:13px; color:#8aaa; font-weight:700; vertical-align:top; width:45%;">${k}</td>
            <td style="padding:8px 0; font-size:13px; color:${C.teal}; font-weight:700;">${v === true ? "Oui" : v === false ? "Non" : String(v)}</td>
          </tr>`)
        .join("")
    : "";
  const recap = lignes
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.arctic}; border-radius:16px; padding:8px 24px; margin:8px 0 24px;">${lignes}</table>`
    : "";

  const html = emailShell({
    title: "Informations mises à jour",
    emoji: "✅",
    bodyHtml: `
      ${paragraph("Bonjour,")}
      ${paragraph(`Vos informations pour l'inscription${pour} au séjour <strong>${sejourTitre}</strong> ont bien été mises à jour. Voici le récapitulatif :`)}
      ${recap}
      ${footNote("Si une information est incorrecte, connectez-vous à votre espace famille pour la corriger, ou contactez-nous.")}
    `,
  });

  return send({
    to,
    bcc: "contact@make-your-moment.com",
    subject: `Informations mises à jour — ${sejourTitre}`,
    html,
  });
}

// 🔔 Notification interne envoyée à l'organisation dès qu'une nouvelle inscription est soumise
export async function sendNewInscriptionSubmittedEmail({
  prenomEnfant,
  nomEnfant,
  dateNaissanceEnfant,
  sejourTitre,
  clientNom,
  clientPrenom,
  clientEmail,
  clientTelephone,
  pdfBuffer,
}) {
  const html = emailShell({
    title: "Nouvelle inscription reçue",
    emoji: "📥",
    bodyHtml: `
      ${paragraph(`Une nouvelle inscription vient d'être soumise pour le séjour <strong>${sejourTitre}</strong>. Le récapitulatif complet est joint en pièce jointe (PDF).`)}
      <div style="background:${C.arctic}; border-radius:16px; padding:20px 24px; margin: 8px 0 24px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          ${NOTIF_INFO_ROW("Enfant", `${prenomEnfant} ${nomEnfant}`)}
          ${NOTIF_INFO_ROW("Né(e) le", formatDate(dateNaissanceEnfant) || "Non renseigné")}
          ${NOTIF_INFO_ROW("Représentant légal", `${clientPrenom || ""} ${clientNom || ""}`)}
          ${NOTIF_INFO_ROW("Email", clientEmail)}
          ${NOTIF_INFO_ROW("Téléphone", clientTelephone)}
        </table>
      </div>
      ${ctaButton("Ouvrir le tableau de bord →", `${SITE_URL}/admin`)}
    `,
  });

  return send({
    to: "contact@make-your-moment.com",
    subject: `Nouvelle inscription reçue - ${sejourTitre}`,
    html,
    attachments: pdfAttachment(pdfBuffer, "recapitulatif-inscription.pdf"),
  });
}

// 🔔 Notification interne envoyée à l'organisation quand une inscription est validée
export async function sendNewInscriptionNotificationEmail({
  prenomEnfant,
  nomEnfant,
  sejourTitre,
  clientNom,
  clientPrenom,
  clientEmail,
  clientTelephone,
}) {
  const html = emailShell({
    title: "Nouvelle inscription validée",
    emoji: "✅",
    bodyHtml: `
      ${paragraph(`Une inscription vient d'être validée (paiement confirmé) pour le séjour <strong>${sejourTitre}</strong>.`)}
      <div style="background:${C.arctic}; border-radius:16px; padding:20px 24px; margin: 8px 0 24px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          ${NOTIF_INFO_ROW("Enfant", `${prenomEnfant} ${nomEnfant}`)}
          ${NOTIF_INFO_ROW("Représentant légal", `${clientPrenom || ""} ${clientNom || ""}`)}
          ${NOTIF_INFO_ROW("Email", clientEmail)}
          ${NOTIF_INFO_ROW("Téléphone", clientTelephone)}
        </table>
      </div>
      ${ctaButton("Ouvrir le tableau de bord →", `${SITE_URL}/admin`)}
    `,
  });

  return send({ to: "contact@make-your-moment.com", subject: `Nouvelle inscription validée - ${sejourTitre}`, html });
}

// Liste lisible des participants (email patinoire)
function participantsHtml(participants, esc) {
  if (!Array.isArray(participants) || participants.length === 0) return "";
  const lignes = participants.map((p) => {
    const role = p.role === "accompagnant" ? "accompagnant" : "invité";
    const mail = p.email ? ` · ${esc(p.email)}` : "";
    return `<li style="margin:0 0 4px;">${esc(p.prenom)} ${esc(p.nom)} (${role}${mail})</li>`;
  });
  return `<ul style="margin:0 0 16px; padding-left:20px; color:#41545c; font-size:15px; line-height:1.6;">${lignes.join("")}</ul>`;
}

// ⛸️ Confirmation d'inscription à la soirée patinoire (envoyée seulement si l'email a été renseigné).
// listeAttente : la soirée est complète, l'inscription est en liste d'attente.
// depuisAttente : une place s'est libérée pour une inscription qui était en liste d'attente.
export async function sendPatinoireInscriptionEmail({ to, prenom, patineurs, participants, listeAttente = false, depuisAttente = false }) {
  if (!to) return { success: false, error: "No email address" };

  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const soiree = "la soirée patinoire du <strong>vendredi 11 décembre</strong>, de <strong>19 h 30 à 22 h</strong>, à la patinoire de Sucy-en-Brie (avenue Winston Churchill, parc Chaumoncel)";
  const intro = listeAttente
    ? `La soirée patinoire du <strong>vendredi 11 décembre</strong> est complète : votre inscription est enregistrée sur <strong>liste d'attente</strong>. Nous vous écrirons dès qu'une place se libère.`
    : depuisAttente
      ? `Bonne nouvelle : une place s'est libérée ! Votre inscription à ${soiree} est confirmée.`
      : `Nous avons bien enregistré votre inscription à ${soiree}.`;
  const html = emailShell({
    title: listeAttente ? "Soirée patinoire : liste d'attente" : depuisAttente ? "Soirée patinoire : votre place est confirmée !" : "Soirée patinoire : c'est noté !",
    emoji: listeAttente ? "⏳" : "⛸️",
    bodyHtml: `
      ${paragraph(`Bonjour ${esc(prenom)},`)}
      ${paragraph(intro)}
      ${paragraph(`Nombre de personnes (vous compris) : <strong>${Number(patineurs) || 1}</strong>.`)}
      ${participantsHtml(participants, esc)}
      ${listeAttente ? "" : paragraph("La soirée est gratuite et chaque participant peut inviter un ou deux amis. Nous avons hâte de vous retrouver !")}
      ${footNote("Un changement ? Répondez simplement à ce message ou contactez-nous.")}
    `,
  });

  const subject = listeAttente
    ? "Soirée patinoire du 11 décembre - inscription en liste d'attente"
    : depuisAttente
      ? "Soirée patinoire du 11 décembre - votre place est confirmée"
      : "Soirée patinoire du 11 décembre - inscription enregistrée";
  return send({ to, subject, html });
}

// 🔔 Notification interne envoyée à l'organisation à chaque inscription à la soirée patinoire
export async function sendPatinoireNotificationEmail({ prenom, nom, email, patineurs, participants, listeAttente = false, totalInscriptions, totalPatineurs, totalAttente = 0, capacite }) {
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const html = emailShell({
    title: listeAttente ? "Nouvelle inscription en liste d'attente (patinoire)" : "Nouvelle inscription à la soirée patinoire",
    emoji: listeAttente ? "⏳" : "⛸️",
    bodyHtml: `
      ${paragraph(listeAttente
        ? "La soirée patinoire du <strong>vendredi 11 décembre</strong> est complète : une nouvelle inscription vient d'être placée en <strong>liste d'attente</strong>."
        : "Une nouvelle inscription vient d'être enregistrée pour la soirée patinoire du <strong>vendredi 11 décembre</strong>.")}
      <div style="background:${C.arctic}; border-radius:16px; padding:20px 24px; margin: 8px 0 24px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          ${NOTIF_INFO_ROW("Nom", `${esc(prenom)} ${esc(nom)}`)}
          ${NOTIF_INFO_ROW("Email", email ? esc(email) : "Non renseigné")}
          ${NOTIF_INFO_ROW("Personnes", String(patineurs))}
          ${NOTIF_INFO_ROW("Total à ce jour", `${totalPatineurs}${capacite ? ` / ${capacite}` : ""} personnes (${totalInscriptions} inscriptions)`)}
          ${totalAttente ? NOTIF_INFO_ROW("Liste d'attente", `${totalAttente} inscription(s)`) : ""}
        </table>
      </div>
      ${participantsHtml(participants, esc)}
      ${ctaButton("Voir les inscrits →", `${SITE_URL}/admin`)}
    `,
  });

  const subject = `Soirée patinoire - ${listeAttente ? "liste d'attente" : "nouvelle inscription"} (${prenom} ${nom}, ${patineurs})`;
  return send({ to: "contact@make-your-moment.com", subject, html });
}

// 👋 Email de bienvenue envoyé à la création d'un compte
export async function sendWelcomeEmail({ to, prenom }) {
  if (!to) return { success: false, error: "No email address" };

  const html = emailShell({
    title: "Bienvenue chez Make Your Moment !",
    emoji: "👋",
    bodyHtml: `
      ${paragraph(`Bonjour ${prenom || ""},`)}
      ${paragraph("Votre compte a bien été créé. Vous pouvez dès maintenant ajouter vos proches et les inscrire à nos séjours et sorties.")}
      ${ctaButton("Accéder à mon espace famille →", `${SITE_URL}/espace-famille`)}
      ${footNote("Une question ? Notre équipe se fera un plaisir de vous répondre.")}
    `,
  });

  return send({ to, subject: "Bienvenue chez Make Your Moment", html });
}

// 🔑 Email de réinitialisation de mot de passe
export async function sendPasswordResetEmail({ to, prenom, resetLink }) {
  if (!to) return { success: false, error: "No email address" };

  const html = emailShell({
    title: "Réinitialisation de mot de passe",
    emoji: "🔑",
    bodyHtml: `
      ${paragraph(`Bonjour ${prenom || ""},`)}
      ${paragraph("Vous avez demandé la réinitialisation de votre mot de passe. Cliquez sur le bouton ci-dessous pour en choisir un nouveau. Ce lien est valable 1 heure.")}
      ${ctaButton("Réinitialiser mon mot de passe →", resetLink)}
      ${footNote("Si vous n'êtes pas à l'origine de cette demande, vous pouvez ignorer cet email en toute sécurité.")}
    `,
  });

  return send({ to, subject: "Réinitialisation de votre mot de passe", html });
}

// ✅ Email envoyé à la famille quand un document est validé par l'équipe
export async function sendDocumentValidatedEmail({ to, prenomEnfant, docType }) {
  if (!to) return { success: false, error: "No email address" };

  const html = emailShell({
    title: "Document validé",
    emoji: "✅",
    bodyHtml: `
      ${paragraph("Bonjour,")}
      ${paragraph(`Le document <strong>${docType}</strong> transmis pour <strong>${prenomEnfant}</strong> a bien été vérifié et validé par notre équipe.`)}
      ${ctaButton("Voir mes documents →", `${SITE_URL}/espace-famille?tab=documents`)}
      ${footNote("Merci pour votre réactivité !")}
    `,
  });

  return send({ to, subject: `Document validé — ${docType}`, html });
}

// ⚠️ Email envoyé à la famille quand un document est rejeté par l'équipe
export async function sendDocumentRejectedEmail({ to, prenomEnfant, docType }) {
  if (!to) return { success: false, error: "No email address" };

  const html = emailShell({
    title: "Document à renvoyer",
    emoji: "⚠️",
    bodyHtml: `
      ${paragraph("Bonjour,")}
      ${paragraph(`Le document <strong>${docType}</strong> transmis pour <strong>${prenomEnfant}</strong> n'a pas pu être validé par notre équipe et doit être renvoyé.`)}
      ${ctaButton("Renvoyer ce document →", `${SITE_URL}/espace-famille?tab=documents`)}
      ${footNote("Une question sur ce document ? N'hésitez pas à nous contacter.")}
    `,
  });

  return send({ to, subject: `Document à renvoyer — ${docType}`, html });
}

/* ─── NEWSLETTER / LISTE DE DIFFUSION ─────────────────────────────
   Les campagnes ne sont pas envoyées par l'application : la liste de
   contacts est gérée dans l'admin (import/export CSV, tags) puis
   exportée vers Brevo, où l'emailing est composé et envoyé manuellement.
   Seuls les emails transactionnels ci-dessus partent via l'API Brevo. */

// ✋ Demande de désinscription : accusé à la famille + alerte à l'organisation
export async function sendDemandeDesinscriptionEmails({ to, prenomEnfant, nomEnfant, sejourTitre, demande }) {
  // La demande contient le motif saisi par la famille : on neutralise le HTML
  const texte = String(demande || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  await send({
    to: "contact@make-your-moment.com",
    subject: `Désinscription à valider - ${prenomEnfant} ${nomEnfant} - ${sejourTitre}`,
    html: emailShell({
      title: "Désinscription à valider",
      emoji: "✋",
      bodyHtml: `
        ${paragraph(`Une famille demande la désinscription de <strong>${prenomEnfant} ${nomEnfant}</strong> au séjour <strong>${sejourTitre}</strong>.`)}
        ${paragraph(texte)}
        ${ctaButton("Ouvrir le tableau de bord →", `${SITE_URL}/admin`)}
      `,
    }),
  });

  if (!to) return { success: true };
  return send({
    to,
    subject: `Demande de désinscription reçue pour ${prenomEnfant} - ${sejourTitre}`,
    html: emailShell({
      title: "Demande reçue",
      emoji: "✋",
      bodyHtml: `
        ${paragraph("Bonjour,")}
        ${paragraph(`Nous avons bien reçu votre demande de désinscription de <strong>${prenomEnfant}</strong> au séjour <strong>${sejourTitre}</strong>.`)}
        ${paragraph("L'inscription reste enregistrée tant que notre équipe n'a pas validé la demande. Vous recevrez un email dès que ce sera fait.")}
      `,
    }),
  });
}

export async function sendDesinscriptionRefuseeEmail({ to, prenomEnfant, sejourTitre }) {
  if (!to) return { success: false, error: "No email address" };
  return send({
    to,
    subject: `Inscription maintenue pour ${prenomEnfant} - ${sejourTitre}`,
    html: emailShell({
      title: "Inscription maintenue",
      emoji: "ℹ️",
      bodyHtml: `
        ${paragraph("Bonjour,")}
        ${paragraph(`Votre demande de désinscription n'a pas été validée : <strong>${prenomEnfant}</strong> reste inscrit(e) au séjour <strong>${sejourTitre}</strong>.`)}
        ${footNote("Pour toute question, n'hésitez pas à nous contacter.")}
      `,
    }),
  });
}
