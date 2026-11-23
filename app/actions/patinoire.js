"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { sendPatinoireInscriptionEmail, sendPatinoireNotificationEmail } from "@/lib/email";
import { validerParticipants, nomAleatoire } from "@/lib/patinoire";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// 🛡️ Vérifie le jeton Cloudflare Turnstile. Sans clé secrète configurée (TURNSTILE_SECRET_KEY),
// la vérification est ignorée pour ne pas bloquer le site : les autres filtres anti-robots restent actifs.
async function turnstileValide(token) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  if (!token) return false;
  try {
    const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim();
    const body = new URLSearchParams({ secret, response: token.toString() });
    if (ip) body.set("remoteip", ip);
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body });
    const data = await res.json();
    return data?.success === true;
  } catch (e) {
    console.error("Erreur vérification Turnstile :", e);
    return false;
  }
}

async function estAdmin() {
  const session = await auth();
  const role = String(session?.user?.role || "").toUpperCase();
  return role === "ADMIN" || role === "ADMINISTRATEUR";
}

// ⛸️ Inscription publique à la soirée patinoire (page /patinoire).
// Renvoie { success } ou { error } — le formulaire est géré côté client.
export async function inscrirePatinoire({ nom, prenom, email, participants: participantsBruts, siteWeb, delaiMs, turnstileToken }) {
  // Anti-robots : champ piège rempli, formulaire envoyé en moins de 3 s, ou noms générés au hasard.
  // On répond « succès » sans rien enregistrer pour ne pas aider le robot à s'adapter.
  const noms = [nom, prenom, ...(Array.isArray(participantsBruts) ? participantsBruts.flatMap((p) => [p?.nom, p?.prenom]) : [])];
  if ((siteWeb || "").toString().trim() || !(Number(delaiMs) >= 3000) || noms.some(nomAleatoire)) {
    return { success: true };
  }

  if (!(await turnstileValide(turnstileToken))) {
    return { error: "La vérification anti-robot a échoué. Merci de recharger la page et de réessayer." };
  }
  const nomClean = (nom || "").toString().trim().slice(0, 100);
  const prenomClean = (prenom || "").toString().trim().slice(0, 100);
  const emailClean = (email || "").toString().trim().toLowerCase().slice(0, 200) || null;

  if (!nomClean || !prenomClean) return { error: "Merci d'indiquer votre nom et votre prénom." };
  if (!emailClean || !EMAIL_REGEX.test(emailClean)) return { error: "Merci de saisir une adresse email valide." };
  const validation = validerParticipants(participantsBruts);
  if (validation.error) return { error: validation.error };
  // La personne qui s'inscrit compte pour une place, en plus de ses invités.
  const { participants, invites } = validation;
  const nb = 1 + invites;

  try {
    await prisma.patinoireInscription.create({
      data: { nom: nomClean, prenom: prenomClean, email: emailClean, patineurs: nb, participants },
    });
  } catch (error) {
    console.error("Erreur inscription patinoire :", error);
    return { error: "Une erreur est survenue. Merci de réessayer dans un instant." };
  }

  // Les emails ne doivent jamais faire échouer l'inscription. Sur Vercel, on les attend
  // (une promesse non attendue peut être interrompue à la fin de la requête).
  try {
    const agregat = await prisma.patinoireInscription.aggregate({ _count: true, _sum: { patineurs: true } });
    await Promise.allSettled([
      emailClean
        ? sendPatinoireInscriptionEmail({ to: emailClean, prenom: prenomClean, patineurs: nb, participants })
        : Promise.resolve(),
      sendPatinoireNotificationEmail({
        prenom: prenomClean,
        nom: nomClean,
        email: emailClean,
        patineurs: nb,
        participants,
        totalInscriptions: agregat._count,
        totalPatineurs: agregat._sum.patineurs || 0,
      }),
    ]);
  } catch (e) {
    console.error("Erreur emails patinoire :", e);
  }

  revalidatePath("/admin");
  return { success: true };
}

// 📋 Liste des inscrits (admin)
export async function listerInscriptionsPatinoire() {
  if (!(await estAdmin())) return { error: "Accès refusé" };
  const inscriptions = await prisma.patinoireInscription.findMany({ orderBy: { createdAt: "desc" } });
  return { success: true, inscriptions: inscriptions.map((i) => ({ ...i, createdAt: i.createdAt.toISOString() })) };
}

// 🗑️ Suppression d'une inscription (admin)
export async function supprimerInscriptionPatinoire(id) {
  if (!(await estAdmin())) return { error: "Accès refusé" };
  try {
    await prisma.patinoireInscription.delete({ where: { id } });
    return { success: true };
  } catch (error) {
    console.error("Erreur suppression inscription patinoire :", error);
    return { error: "Erreur lors de la suppression" };
  }
}
