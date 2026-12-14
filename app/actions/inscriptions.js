"use server";

import { prisma } from "@/lib/prisma";
import { sendInscriptionReceivedEmail, sendInscriptionConfirmationEmail, sendInscriptionCancelledEmail, sendNewInscriptionNotificationEmail, sendNewInscriptionSubmittedEmail, sendPreInscriptionEmail, sendDemandeReinfoEmail, sendInfosMisesAJourEmail, sendDemandeDesinscriptionEmails, sendDesinscriptionRefuseeEmail } from "@/lib/email";
import { generateInscriptionPdf } from "@/lib/inscriptionPdf";
import { CATALOGUE_DOCUMENTS } from "@/lib/documents";
import { revalidatePath } from "next/cache";
import { STATUTS_INSCRIPTION, CLE_DEMANDE, CLE_ANNULATION, ajouterDemande, ajouterTraceAnnulation, retirerCle } from "@/lib/inscriptions";
import { estChampAdresse, adresseComplete } from "@/lib/adresse";

// 🏦 Retrouve, si la famille a choisi de régler par virement, l'IBAN de l'association
// (configuré depuis Admin → Paramètres) à ajouter dans l'email de confirmation.
// `reponsesFormulaire` peut être passé directement (à la soumission du formulaire) ou
// relu depuis l'inscription enregistrée (changement de statut, renvoi d'email...).
async function recupererInfosVirement(reponsesFormulaire) {
  const paiementParVirement = reponsesFormulaire && typeof reponsesFormulaire === "object"
    ? Object.values(reponsesFormulaire).some((v) => String(v).trim() === "Virement bancaire")
    : false;
  if (!paiementParVirement) return null;

  const parametres = await prisma.parametres.findUnique({ where: { id: "main" } }).catch(() => null);
  if (!parametres?.ibanAsso) return null;

  return {
    iban: parametres.ibanAsso,
    bic: parametres.bicAsso,
    titulaire: parametres.titulaireIban,
  };
}

// 📮 Destinataire des chèques / chèques-vacances : titulaire + adresse de l'association
async function recupererCourrierPaiement() {
  const parametres = await prisma.parametres.findUnique({ where: { id: "main" } }).catch(() => null);
  return {
    titulaire: parametres?.titulaireIban || "",
    adresse: [parametres?.adresseRue, parametres?.adresseVille].filter(Boolean).join(", "),
  };
}

export async function getOrCreateClientForUser(userId) {
  let client = await prisma.client.findUnique({
    where: { userId },
  });

  if (client) return client;

  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) return null;

  // 🔗 On essaie de rattacher un client existant (ex : créé manuellement par un admin
  // avant que la personne n'ait de compte) via son email ou son téléphone. On ne fait
  // JAMAIS l'upsert sur un email vide : avec des comptes sans email (inscription par
  // téléphone), ça collisionnerait tous ces comptes sur la même clé "" et réattribuerait
  // le même client à des personnes différentes.
  if (user.email || user.telephone) {
    const existant = await prisma.client.findFirst({
      where: {
        userId: null,
        OR: [
          ...(user.email ? [{ email: user.email }] : []),
          ...(user.telephone ? [{ telephone: user.telephone }] : []),
        ],
      },
    });
    if (existant) {
      return prisma.client.update({ where: { id: existant.id }, data: { userId } });
    }
  }

  client = await prisma.client.create({
    data: {
      userId,
      nom: user.nom || "",
      prenom: user.prenom,
      email: user.email,
      telephone: user.telephone,
    },
  });

  return client;
}

// ✏️ MODIFIER LES INFORMATIONS DU REPRÉSENTANT LÉGAL (espace famille)
export async function modifierClient(clientId, data) {
  if (!clientId) {
    return { error: "Données incomplètes" };
  }

  try {
    const client = await prisma.client.update({
      where: { id: clientId },
      data: {
        nom: data.nom,
        prenom: data.prenom,
        email: data.email,
        telephone: data.telephone,
      },
    });

    revalidatePath("/espace-famille");
    revalidatePath("/admin");

    return { success: true, client };
  } catch (error) {
    console.error("Error updating client:", error);
    return { error: "Erreur lors de la mise à jour du représentant légal" };
  }
}

export async function creerEnfant(clientId, enfantData) {
  if (!clientId || !enfantData?.prenom || !enfantData?.nom) {
    return { error: "Données incomplètes" };
  }

  try {
    const enfant = await prisma.enfant.create({
      data: {
        clientId,
        prenom: enfantData.prenom,
        nom: enfantData.nom,
        dateNaissance: enfantData.dateNaissance
          ? new Date(enfantData.dateNaissance)
          : null,
        sexe: enfantData.sexe || null,
        taille: enfantData.taille ? parseInt(enfantData.taille, 10) : null,
        poids: enfantData.poids ? parseInt(enfantData.poids, 10) : null,
        pointure: enfantData.pointure ? parseInt(enfantData.pointure, 10) : null,
        allergies: enfantData.allergies || null,
        informationsComplementaires: enfantData.informationsComplementaires || null,
      },
    });

    return { success: true, enfant };
  } catch (error) {
    console.error("Error creating enfant:", error);
    return { error: "Erreur lors de la création de l'enfant" };
  }
}

// ✏️ MODIFIER LES INFORMATIONS D'UN ENFANT (espace famille)
export async function modifierEnfant(enfantId, clientId, enfantData) {
  if (!enfantId || !clientId) {
    return { error: "Données incomplètes" };
  }

  try {
    const enfant = await prisma.enfant.findUnique({ where: { id: enfantId } });
    if (!enfant || enfant.clientId !== clientId) {
      return { error: "Enfant introuvable" };
    }

    const updated = await prisma.enfant.update({
      where: { id: enfantId },
      data: {
        prenom: enfantData.prenom,
        nom: enfantData.nom,
        dateNaissance: enfantData.dateNaissance
          ? new Date(enfantData.dateNaissance)
          : null,
        sexe: enfantData.sexe || null,
        taille: enfantData.taille ? parseInt(enfantData.taille, 10) : null,
        poids: enfantData.poids ? parseInt(enfantData.poids, 10) : null,
        pointure: enfantData.pointure ? parseInt(enfantData.pointure, 10) : null,
        allergies: enfantData.allergies || null,
        informationsComplementaires: enfantData.informationsComplementaires || null,
      },
    });

    revalidatePath("/espace-famille");
    revalidatePath("/admin");

    return { success: true, enfant: updated };
  } catch (error) {
    console.error("Error updating enfant:", error);
    return { error: "Erreur lors de la mise à jour de l'enfant" };
  }
}

// 🗑️ SUPPRIMER UN ENFANT (espace famille — vérifie que le client est bien propriétaire)
export async function supprimerEnfant(enfantId, clientId) {
  if (!enfantId || !clientId) {
    return { error: "Données incomplètes" };
  }

  try {
    const enfant = await prisma.enfant.findUnique({
      where: { id: enfantId },
      include: { _count: { select: { inscriptions: true } } },
    });

    if (!enfant || enfant.clientId !== clientId) {
      return { error: "Enfant introuvable" };
    }

    if (enfant._count.inscriptions > 0) {
      return { error: "Impossible de supprimer un enfant ayant des inscriptions, même annulées. Contactez-nous." };
    }

    await prisma.enfant.delete({ where: { id: enfantId } });

    revalidatePath("/espace-famille");
    revalidatePath("/admin");

    return { success: true };
  } catch (error) {
    console.error("Error deleting enfant:", error);
    return { error: "Erreur lors de la suppression de l'enfant" };
  }
}

// 🗑️ SUPPRIMER UN ENFANT (admin — pas de vérification de propriétaire)
export async function supprimerEnfantAdmin(enfantId) {
  if (!enfantId) {
    return { error: "ID enfant manquant" };
  }

  try {
    const enfant = await prisma.enfant.findUnique({
      where: { id: enfantId },
      include: { _count: { select: { inscriptions: true } } },
    });

    if (!enfant) {
      return { error: "Enfant introuvable" };
    }

    if (enfant._count.inscriptions > 0) {
      return { error: "Impossible de supprimer un enfant ayant des inscriptions. Supprimez d'abord ses inscriptions." };
    }

    // Les documents liés sont supprimés en cascade (onDelete: Cascade dans le schéma)
    await prisma.enfant.delete({ where: { id: enfantId } });

    revalidatePath("/espace-famille");
    revalidatePath("/admin");

    return { success: true };
  } catch (error) {
    console.error("Error deleting enfant (admin):", error);
    return { error: "Erreur lors de la suppression de l'enfant" };
  }
}

export async function creerInscription(
  sejourId,
  enfantData,
  userId,
  paiementInfo = {},
  reponsesFormulaire = null
) {
  if (!sejourId || !enfantData || !userId) {
    return { error: "Données incomplètes" };
  }

  // On ne garde que les réponses non vides, dans un objet { libellé: valeur }
  let reponses = null;
  if (reponsesFormulaire && typeof reponsesFormulaire === "object") {
    const entries = Object.entries(reponsesFormulaire).filter(
      ([, v]) => v !== "" && v !== null && v !== undefined
    );
    if (entries.length) reponses = Object.fromEntries(entries);
  }

  const { moyenPaiement, lienPaiement, montantTotal } = paiementInfo;
  const paiementParCarte = moyenPaiement === "Carte bancaire";

  try {
    const sejour = await prisma.sejour.findUnique({
      where: { id: sejourId },
    });

    if (!sejour) {
      return { error: "Séjour introuvable" };
    }

    // 📮 L'adresse doit comporter rue, code postal et ville
    let champs = [];
    try { champs = JSON.parse(sejour.formSchema || "[]"); } catch {}
    if (champs.some((f) => estChampAdresse(f) && !adresseComplete(reponses?.[f.label]))) {
      return { error: "Merci d'indiquer l'adresse complète : rue, code postal et ville." };
    }

    const client = await getOrCreateClientForUser(userId);
    if (!client) {
      return { error: "Impossible de créer/retrouver le client" };
    }

    let enfant;
    if (enfantData.id) {
      enfant = await prisma.enfant.findUnique({
        where: { id: enfantData.id },
      });
    } else {
      const result = await creerEnfant(client.id, enfantData);
      if (result.error) return result;
      enfant = result.enfant;
    }

    const inscription = await prisma.inscription.create({
      data: {
        clientId: client.id,
        enfantId: enfant.id,
        sejourId,
        statut: "Inscription envoyée",
        ...(reponses ? { reponsesFormulaire: reponses } : {}),
      },
    });

    const documentsRequis = sejour.documentsRequis || [];
    const documentsManquants = [];

    for (const docType of documentsRequis) {
      const existing = await prisma.document.findUnique({
        where: { enfantId_type: { enfantId: enfant.id, type: docType } },
      });

      if (!existing || existing.statut === "MANQUANT") {
        if (!existing) {
          await prisma.document.create({
            data: {
              enfantId: enfant.id,
              type: docType,
              statut: "MANQUANT",
            },
          });
        }
        documentsManquants.push(docType);
      }
    }

    // 📧 Un email part toujours à la soumission, avec un récapitulatif PDF en pièce jointe :
    // - Email de "pré-inscription" pour tous les moyens de paiement, avec les modalités du moyen
    //   choisi (carte : bouton de paiement selon le tarif ; virement : IBAN ; chèque, chèques-vacances,
    //   espèces : instructions), avec la fiche sanitaire en pièce jointe (si activée sur le séjour).
    //   L'email "Inscription validée" part plus tard, quand l'admin constate le paiement reçu.
    // - Liste d'attente chambre double : email "Inscription validée" directement (paiement demandé plus tard).
    // Une notification interne (avec le même PDF) part également à l'organisation.
    let pdfBuffer;
    try {
      pdfBuffer = await generateInscriptionPdf({ enfant, client, sejour, documentsRequis, montantTotal });
    } catch (e) {
      console.error("Erreur génération PDF inscription", e);
    }

    // 🏦 Si la famille règle par virement, on récupère l'IBAN de l'association (configuré
    // depuis Admin → Paramètres) pour l'ajouter dans l'email de confirmation.
    const virementInfo = await recupererInfosVirement(reponses);

    if (client.email) {
      const enListeAttente = reponses?.["Liste d'attente chambre double"] === "Oui";
      if (!enListeAttente) {
        await sendPreInscriptionEmail({
          to: client.email,
          prenomEnfant: enfant.prenom,
          sejourTitre: sejour.titre,
          lienPaiement: paiementParCarte ? lienPaiement || sejour.lienPaiementCIC : undefined,
          montantTotal,
          documentsManquants,
          pdfBuffer,
          moyenPaiement,
          virement: virementInfo,
          courrier: await recupererCourrierPaiement(),
          nomComplet: [enfant.prenom, enfant.nom].filter(Boolean).join(" "),
          dateDebut: sejour.dateDebut,
          inclureFicheSanitaire: sejour.ficheSanitaireActive !== false,
        });
      } else {
        await sendInscriptionConfirmationEmail({
          to: client.email,
          prenomEnfant: enfant.prenom,
          nomEnfant: enfant.nom,
          sejourTitre: sejour.titre,
          dateDebut: sejour.dateDebut,
          dateFin: sejour.dateFin,
          documentsRequis: documentsManquants,
          montantARegler: montantTotal,
          virement: virementInfo,
          enListeAttenteChambre: reponses?.["Liste d'attente chambre double"] === "Oui",
          inclureFicheSanitaire: sejour.ficheSanitaireActive !== false,
        });
      }
    }

    await sendNewInscriptionSubmittedEmail({
      prenomEnfant: enfant.prenom,
      nomEnfant: enfant.nom,
      dateNaissanceEnfant: enfant.dateNaissance,
      sejourTitre: sejour.titre,
      clientNom: client.nom,
      clientPrenom: client.prenom,
      clientEmail: client.email,
      clientTelephone: client.telephone,
      pdfBuffer,
    });

    revalidatePath("/espace-famille");
    revalidatePath("/admin");

    return { success: true, inscription };
  } catch (error) {
    console.error("Error creating inscription:", error);
    return { error: "Erreur lors de la création de l'inscription" };
  }
}

// 👤 CRÉATION MANUELLE D'UNE INSCRIPTION PAR L'ADMIN — pour les personnes qui n'ont ni
// email ni accès à internet : pas de compte créé, pas d'email envoyé, juste le dossier
// enregistré directement par l'équipe (au téléphone, sur papier, etc.).
export async function creerInscriptionAdmin(formData) {
  const sejourId = formData.get("sejourId");
  const statut = formData.get("statut") || "Inscription envoyée";

  const clientId = formData.get("clientId") || null;
  const clientNom = (formData.get("clientNom") || "").toString().trim();
  const clientPrenom = (formData.get("clientPrenom") || "").toString().trim();
  const clientEmail = (formData.get("clientEmail") || "").toString().trim() || null;
  const clientTelephone = (formData.get("clientTelephone") || "").toString().trim() || null;

  const enfantId = formData.get("enfantId") || null;
  const enfantPrenom = (formData.get("enfantPrenom") || "").toString().trim();
  const enfantNom = (formData.get("enfantNom") || "").toString().trim();
  const enfantDateNaissance = formData.get("enfantDateNaissance") || null;

  if (!sejourId) return { error: "Séjour manquant" };
  if (!STATUTS_INSCRIPTION.includes(statut)) return { error: "Statut invalide" };
  if (!clientId && (!clientNom || !clientPrenom)) {
    return { error: "Merci de renseigner le nom et prénom du responsable, ou de sélectionner une famille existante." };
  }
  if (!enfantId && (!enfantPrenom || !enfantNom)) {
    return { error: "Merci de renseigner le nom et prénom du participant, ou d'en sélectionner un existant." };
  }

  try {
    const sejour = await prisma.sejour.findUnique({ where: { id: sejourId } });
    if (!sejour) return { error: "Séjour introuvable" };

    let client;
    if (clientId) {
      client = await prisma.client.findUnique({ where: { id: clientId } });
      if (!client) return { error: "Famille introuvable" };
    } else {
      client = await prisma.client.create({
        data: { nom: clientNom, prenom: clientPrenom, email: clientEmail, telephone: clientTelephone },
      });
    }

    let enfant;
    if (enfantId) {
      enfant = await prisma.enfant.findUnique({ where: { id: enfantId } });
      if (!enfant || enfant.clientId !== client.id) return { error: "Participant introuvable" };
    } else {
      enfant = await prisma.enfant.create({
        data: {
          clientId: client.id,
          prenom: enfantPrenom,
          nom: enfantNom,
          dateNaissance: enfantDateNaissance ? new Date(enfantDateNaissance) : null,
        },
      });
    }

    const inscription = await prisma.inscription.create({
      data: { clientId: client.id, enfantId: enfant.id, sejourId, statut },
    });

    // Documents requis : on prépare les lignes "manquant", comme pour une inscription classique
    for (const docType of sejour.documentsRequis || []) {
      const existing = await prisma.document.findUnique({
        where: { enfantId_type: { enfantId: enfant.id, type: docType } },
      }).catch(() => null);
      if (!existing) {
        await prisma.document.create({ data: { enfantId: enfant.id, type: docType, statut: "MANQUANT" } });
      }
    }

    revalidatePath("/admin");
    return { success: true, inscription };
  } catch (error) {
    console.error("Erreur création inscription manuelle (admin):", error);
    return { error: "Erreur lors de la création de l'inscription" };
  }
}

// 🔧 CORRIGER / SÉPARER LE PARTICIPANT D'UNE INSCRIPTION (admin).
// Cas d'usage : une personne s'inscrit depuis son compte pour elle-même ET pour un
// proche (séjours séniors) ; les deux inscriptions se retrouvent rattachées à sa
// propre fiche. On détache l'inscription visée sur une fiche participant dédiée
// (nouvelle, ou une fiche existante de la même famille) sans toucher aux autres
// inscriptions ni aux documents déjà déposés sur la fiche d'origine.
export async function reattribuerParticipantInscription(inscriptionId, data) {
  if (!inscriptionId) return { error: "Inscription introuvable" };

  const enfantIdExistant = data?.enfantId ? String(data.enfantId) : null;
  const prenom = (data?.prenom || "").toString().trim();
  const nom = (data?.nom || "").toString().trim();
  const dateNaissance = data?.dateNaissance || null;

  if (!enfantIdExistant && (!prenom || !nom)) {
    return { error: "Merci de renseigner le prénom et le nom du participant." };
  }

  try {
    const inscription = await prisma.inscription.findUnique({
      where: { id: inscriptionId },
      include: { sejour: true },
    });
    if (!inscription) return { error: "Inscription introuvable" };

    let nouvelEnfantId = enfantIdExistant;
    if (nouvelEnfantId) {
      const enfant = await prisma.enfant.findUnique({ where: { id: nouvelEnfantId } });
      if (!enfant || enfant.clientId !== inscription.clientId) {
        return { error: "Participant introuvable dans cette famille" };
      }
      if (nouvelEnfantId === inscription.enfantId) {
        return { error: "L'inscription est déjà rattachée à ce participant." };
      }
    } else {
      const enfant = await prisma.enfant.create({
        data: {
          clientId: inscription.clientId,
          prenom,
          nom,
          dateNaissance: dateNaissance ? new Date(dateNaissance) : null,
        },
      });
      nouvelEnfantId = enfant.id;
    }

    await prisma.inscription.update({
      where: { id: inscriptionId },
      data: { enfantId: nouvelEnfantId },
    });

    // Documents requis : on (re)crée les lignes "manquant" sur la nouvelle fiche, sans
    // retirer celles de la fiche d'origine (elles servent aux autres inscriptions).
    for (const docType of inscription.sejour?.documentsRequis || []) {
      const existing = await prisma.document
        .findUnique({ where: { enfantId_type: { enfantId: nouvelEnfantId, type: docType } } })
        .catch(() => null);
      if (!existing) {
        await prisma.document.create({ data: { enfantId: nouvelEnfantId, type: docType, statut: "MANQUANT" } });
      }
    }

    revalidatePath("/admin");
    revalidatePath("/espace-famille");
    return { success: true };
  } catch (error) {
    console.error("Erreur réattribution participant:", error);
    return { error: "Erreur lors de la correction du participant" };
  }
}

// 🔀 CHANGER LE SÉJOUR D'UNE INSCRIPTION (admin)
// Cas d'usage : erreur d'inscription, la famille (ou l'admin) s'est trompée de séjour.
export async function changerSejourInscription(inscriptionId, nouveauSejourId) {
  if (!inscriptionId || !nouveauSejourId) return { error: "Données incomplètes" };

  try {
    const inscription = await prisma.inscription.findUnique({ where: { id: inscriptionId } });
    if (!inscription) return { error: "Inscription introuvable" };
    if (inscription.sejourId === nouveauSejourId) {
      return { error: "L'inscription est déjà sur ce séjour." };
    }

    const nouveauSejour = await prisma.sejour.findUnique({ where: { id: nouveauSejourId } });
    if (!nouveauSejour) return { error: "Séjour introuvable" };

    await prisma.inscription.update({
      where: { id: inscriptionId },
      data: { sejourId: nouveauSejourId },
    });

    // Documents requis : on (re)crée les lignes "manquant" pour le nouveau séjour,
    // sans toucher aux documents déjà déposés.
    for (const docType of nouveauSejour.documentsRequis || []) {
      const existing = await prisma.document
        .findUnique({ where: { enfantId_type: { enfantId: inscription.enfantId, type: docType } } })
        .catch(() => null);
      if (!existing) {
        await prisma.document.create({ data: { enfantId: inscription.enfantId, type: docType, statut: "MANQUANT" } });
      }
    }

    revalidatePath("/admin");
    revalidatePath("/espace-famille");
    return { success: true };
  } catch (error) {
    console.error("Erreur changement de séjour:", error);
    return { error: "Erreur lors du changement de séjour" };
  }
}

// 🔄 CHANGER L'ÉTAT D'UNE INSCRIPTION (admin)
export async function changerStatutInscription(id, statut) {
  if (!STATUTS_INSCRIPTION.includes(statut)) {
    return { error: "Statut invalide" };
  }

  try {
    const inscriptionActuelle = await prisma.inscription.findUnique({
      where: { id },
    });

    const inscription = await prisma.inscription.update({
      where: { id },
      data: {
        statut,
        // 🧾 On note l'annulation, et on efface la note si l'inscription est réactivée
        ...(statut === "Annulée" && inscriptionActuelle?.statut !== "Annulée"
          ? { reponsesFormulaire: ajouterTraceAnnulation(inscriptionActuelle?.reponsesFormulaire) }
          : statut !== "Annulée" && inscriptionActuelle?.statut === "Annulée"
            ? { reponsesFormulaire: retirerCle(inscriptionActuelle.reponsesFormulaire, CLE_ANNULATION) }
            : {}),
      },
      include: { client: true, enfant: true, sejour: true },
    });

    // 📧 On envoie un email à la famille à chaque BASCULEMENT réel vers un nouveau statut
    const aChangeDeStatut = inscriptionActuelle?.statut !== statut;
    if (aChangeDeStatut && inscription.client?.email) {
      const { email: to } = inscription.client;
      const prenomEnfant = inscription.enfant?.prenom;
      const sejourTitre = inscription.sejour?.titre;

      // On ne renvoie "Inscription bien reçue" que si le statut précédent était vierge
      // (jamais lors d'un retour arrière depuis un statut plus avancé, pour éviter le spam).
      const statutPrecedentVierge = !inscriptionActuelle?.statut || inscriptionActuelle.statut === "En attente";
      if (statut === "Inscription envoyée" && statutPrecedentVierge) {
        await sendInscriptionReceivedEmail({ to, prenomEnfant, sejourTitre, lienPaiementCIC: inscription.sejour?.lienPaiementCIC });
      } else if (statut === "Paiement validé") {
        await sendInscriptionConfirmationEmail({
          to,
          prenomEnfant,
          nomEnfant: inscription.enfant?.nom,
          sejourTitre,
          dateDebut: inscription.sejour?.dateDebut,
          dateFin: inscription.sejour?.dateFin,
          lienPaiementCIC: inscription.sejour?.lienPaiementCIC,
          documentsRequis: inscription.sejour?.documentsRequis,
          inclureFicheSanitaire: inscription.sejour?.ficheSanitaireActive !== false,
          virement: await recupererInfosVirement(inscription.reponsesFormulaire),
          enListeAttenteChambre: inscription.reponsesFormulaire?.["Liste d'attente chambre double"] === "Oui",
        });
        await sendNewInscriptionNotificationEmail({
          prenomEnfant,
          nomEnfant: inscription.enfant?.nom,
          sejourTitre,
          clientNom: inscription.client?.nom,
          clientPrenom: inscription.client?.prenom,
          clientEmail: inscription.client?.email,
          clientTelephone: inscription.client?.telephone,
        });
      } else if (statut === "Annulée") {
        await sendInscriptionCancelledEmail({ to, prenomEnfant, sejourTitre });
      }
    }

    revalidatePath("/espace-famille");
    revalidatePath("/admin");

    return { success: true, inscription };
  } catch (error) {
    console.error("Error updating inscription status:", error);
    return { error: "Erreur lors de la mise à jour du statut" };
  }
}

// 📧 RENVOYER l'email à la famille pour une inscription (admin).
// Utile quand l'envoi automatique a échoué (ex: fournisseur d'emails mal configuré).
// Renvoie l'email correspondant au statut actuel, sans rien modifier en base.
export async function renvoyerEmailInscription(id) {
  try {
    const inscription = await prisma.inscription.findUnique({
      where: { id },
      include: { client: true, enfant: true, sejour: true },
    });

    if (!inscription) return { error: "Inscription introuvable" };
    if (!inscription.client?.email) {
      return { error: "Cette famille n'a pas d'adresse email renseignée." };
    }

    const to = inscription.client.email;
    const prenomEnfant = inscription.enfant?.prenom;
    const sejourTitre = inscription.sejour?.titre;
    const lienPaiementCIC = inscription.sejour?.lienPaiementCIC;

    let result;
    if (inscription.statut === "Paiement validé") {
      result = await sendInscriptionConfirmationEmail({
        to,
        prenomEnfant,
        nomEnfant: inscription.enfant?.nom,
        sejourTitre,
        dateDebut: inscription.sejour?.dateDebut,
        dateFin: inscription.sejour?.dateFin,
        lienPaiementCIC,
        documentsRequis: inscription.sejour?.documentsRequis,
        inclureFicheSanitaire: inscription.sejour?.ficheSanitaireActive !== false,
        virement: await recupererInfosVirement(inscription.reponsesFormulaire),
        enListeAttenteChambre: inscription.reponsesFormulaire?.["Liste d'attente chambre double"] === "Oui",
      });
    } else if (inscription.statut === "Annulée") {
      result = await sendInscriptionCancelledEmail({ to, prenomEnfant, sejourTitre });
    } else {
      result = await sendInscriptionReceivedEmail({ to, prenomEnfant, sejourTitre, lienPaiementCIC });
    }

    if (result && result.success === false) {
      return { error: result.error || "L'envoi de l'email a échoué." };
    }

    return { success: true, email: to };
  } catch (error) {
    console.error("Error resending inscription email:", error);
    return { error: "Erreur lors du renvoi de l'email" };
  }
}

// 🗑️ SUPPRIMER UNE INSCRIPTION (admin — pas de vérification de propriétaire)
export async function supprimerInscription(id) {
  try {
    const inscription = await prisma.inscription.findUnique({
      where: { id },
      include: { client: true, enfant: true, sejour: true },
    });

    await prisma.inscription.delete({ where: { id } });

    if (inscription?.statut !== "Annulée" && inscription?.client?.email) {
      try {
        await sendInscriptionCancelledEmail({
          to: inscription.client.email,
          prenomEnfant: inscription.enfant?.prenom,
          sejourTitre: inscription.sejour?.titre,
        });
      } catch (e) {
        console.error("Erreur envoi email annulation inscription", e);
      }
    }

    revalidatePath("/espace-famille");
    revalidatePath("/admin");

    return { success: true };
  } catch (error) {
    console.error("Error deleting inscription:", error);
    return { error: "Erreur lors de la suppression de l'inscription" };
  }
}

// ✋ DEMANDER UNE DÉSINSCRIPTION (espace famille — vérifie que le client est bien propriétaire)
// Rien n'est annulé ici : l'association valide ou refuse depuis l'admin.
export async function demanderDesinscriptionFamille(id, clientId, motif) {
  if (!id || !clientId) {
    return { error: "Données incomplètes" };
  }

  try {
    const inscription = await prisma.inscription.findUnique({
      where: { id },
      include: { client: true, enfant: true, sejour: true },
    });
    if (!inscription || inscription.clientId !== clientId) {
      return { error: "Inscription introuvable" };
    }
    if (inscription.statut === "Annulée") {
      return { error: "Cette inscription est déjà annulée." };
    }
    if (inscription.reponsesFormulaire?.[CLE_DEMANDE]) {
      return { error: "Une demande est déjà en attente pour cette inscription." };
    }

    const reponsesFormulaire = ajouterDemande(inscription.reponsesFormulaire, motif);
    await prisma.inscription.update({ where: { id }, data: { reponsesFormulaire } });

    try {
      await sendDemandeDesinscriptionEmails({
        to: inscription.client?.email,
        prenomEnfant: inscription.enfant?.prenom,
        nomEnfant: inscription.enfant?.nom,
        sejourTitre: inscription.sejour?.titre,
        demande: reponsesFormulaire[CLE_DEMANDE],
      });
    } catch (e) {
      console.error("Erreur envoi emails demande de désinscription", e);
    }

    revalidatePath("/espace-famille");
    revalidatePath("/admin");

    return { success: true, trace: reponsesFormulaire[CLE_DEMANDE] };
  } catch (error) {
    console.error("Error requesting cancellation (famille):", error);
    return { error: "Erreur lors de l'envoi de la demande" };
  }
}

// 🙅 REFUSER UNE DEMANDE DE DÉSINSCRIPTION (admin) — la validation, elle, passe
// par changerStatutInscription(id, "Annulée").
export async function refuserDesinscription(id) {
  try {
    const inscription = await prisma.inscription.findUnique({
      where: { id },
      include: { client: true, enfant: true, sejour: true },
    });
    if (!inscription?.reponsesFormulaire?.[CLE_DEMANDE]) return { error: "Aucune demande en attente." };

    await prisma.inscription.update({
      where: { id },
      data: { reponsesFormulaire: retirerCle(inscription.reponsesFormulaire, CLE_DEMANDE) },
    });

    try {
      await sendDesinscriptionRefuseeEmail({
        to: inscription.client?.email,
        prenomEnfant: inscription.enfant?.prenom,
        sejourTitre: inscription.sejour?.titre,
      });
    } catch (e) {
      console.error("Erreur envoi email refus de désinscription", e);
    }

    revalidatePath("/espace-famille");
    revalidatePath("/admin");

    return { success: true };
  } catch (error) {
    console.error("Error refusing cancellation:", error);
    return { error: "Erreur lors du refus de la demande" };
  }
}

// ✏️ MODIFIER LES RÉPONSES AU FORMULAIRE D'UNE INSCRIPTION (espace famille)
export async function modifierReponsesInscription(inscriptionId, clientId, reponses) {
  if (!inscriptionId || !clientId) return { error: "Données incomplètes" };

  try {
    const inscription = await prisma.inscription.findUnique({
      where: { id: inscriptionId },
      include: { client: true, enfant: true, sejour: true },
    });
    if (!inscription || inscription.clientId !== clientId) {
      return { error: "Inscription introuvable" };
    }

    let clean = null;
    if (reponses && typeof reponses === "object") {
      const entries = Object.entries(reponses).filter(([, v]) => v !== "" && v !== null && v !== undefined);
      if (entries.length) clean = Object.fromEntries(entries);
    }

    // 🧾 La demande et la trace d'annulation ne se modifient pas depuis ce formulaire
    for (const cle of [CLE_DEMANDE, CLE_ANNULATION]) {
      const enBase = inscription.reponsesFormulaire?.[cle];
      if (enBase) clean = { ...(clean || {}), [cle]: enBase };
      else if (clean) delete clean[cle];
    }

    await prisma.inscription.update({
      where: { id: inscriptionId },
      data: { reponsesFormulaire: clean },
    });

    // 📧 Confirmation "informations mises à jour" (+ récapitulatif) — remplace tout renvoi d'e-mail d'inscription
    if (inscription.client?.email) {
      try {
        await sendInfosMisesAJourEmail({
          to: inscription.client.email,
          prenomEnfant: inscription.enfant?.prenom,
          sejourTitre: inscription.sejour?.titre,
          reponses: clean,
        });
      } catch (e) {
        console.error("Erreur envoi email informations mises à jour", e);
      }
    }

    revalidatePath("/espace-famille");
    revalidatePath("/admin");
    return { success: true };
  } catch (error) {
    console.error("Error updating inscription responses:", error);
    return { error: "Erreur lors de l'enregistrement" };
  }
}

// 📧 DEMANDER À LA FAMILLE DE RE-REMPLIR LE FORMULAIRE (admin) — prétexte : incident technique
export async function demanderReinfoInscription(id) {
  try {
    const inscription = await prisma.inscription.findUnique({
      where: { id },
      include: { client: true, enfant: true, sejour: true },
    });
    if (!inscription) return { error: "Inscription introuvable" };
    if (!inscription.client?.email) return { error: "Cette famille n'a pas d'adresse email renseignée." };

    const res = await sendDemandeReinfoEmail({
      to: inscription.client.email,
      prenomEnfant: inscription.enfant?.prenom,
      sejourTitre: inscription.sejour?.titre,
    });
    if (res && res.success === false) {
      return { error: res.error || "L'envoi de l'email a échoué." };
    }
    return { success: true, email: inscription.client.email };
  } catch (error) {
    console.error("Error requesting inscription re-info:", error);
    return { error: "Erreur lors de l'envoi de l'email" };
  }
}
