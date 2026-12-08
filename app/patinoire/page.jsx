import PatinoireClient from "./PatinoireClient";
import { placesRestantesPatinoire } from "@/app/actions/patinoire";

// Le nombre de places restantes doit être à jour à chaque visite.
export const dynamic = "force-dynamic";

export const metadata = {
  title: "Soirée patinoire",
  description:
    "Vendredi 11 décembre, de 19 h 30 à 22 h : Make Your Moment privatise la patinoire de Sucy-en-Brie pour une soirée gratuite entre familles, au parc Chaumoncel.",
};

export default async function Page() {
  let placesRestantes = null;
  try {
    placesRestantes = await placesRestantesPatinoire();
  } catch (e) {
    console.error("Erreur calcul places patinoire :", e);
  }
  return <PatinoireClient placesRestantes={placesRestantes} />;
}
