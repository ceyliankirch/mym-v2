"use client";
import { useState } from "react";
import { X, Loader, CheckCircle2 } from "lucide-react";
import { demanderDesinscriptionFamille } from "@/app/actions/inscriptions";

// ✋ Demande de désinscription : confirmation, puis accusé. L'association valide ensuite.
export default function ModalDesinscription({ sejour, onClose }) {
  const [confirme, setConfirme] = useState(false);
  const [motif, setMotif] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");
  const [trace, setTrace] = useState("");

  const fermer = () => (trace ? window.location.reload() : onClose());

  const handleSubmit = async (e) => {
    e.preventDefault();
    setEnvoi(true);
    setErreur("");
    try {
      const res = await demanderDesinscriptionFamille(sejour.id, sejour.clientId, motif);
      if (res.error) setErreur(res.error);
      else setTrace(res.trace);
    } catch {
      setErreur("La demande n'a pas abouti. Réessayez.");
    } finally {
      setEnvoi(false);
    }
  };

  return (
    <div onClick={envoi ? undefined : fermer} className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4">
      <div onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" className="bg-white rounded-3xl w-full max-w-md max-h-[85vh] overflow-y-auto p-6 md:p-8">
        {trace ? (
          <div className="text-center">
            <CheckCircle2 size={48} className="mx-auto mb-3 text-emerald-500" />
            <h2 className="text-xl font-black text-slate-900 mb-2">Demande envoyée</h2>
            <p className="text-sm text-slate-600">{sejour.enfant} — {sejour.titre}</p>
            <p className="text-sm text-slate-500 bg-slate-50 rounded-xl p-3 my-4">{trace}</p>
            <p className="text-sm text-slate-600 mb-4">L&apos;inscription reste enregistrée jusqu&apos;à la validation par notre équipe.</p>
            <button onClick={fermer} className="w-full bg-[#FFC801] text-[#114C5A] font-black rounded-2xl py-3">Fermer</button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex items-start justify-between gap-4">
              <h2 className="text-xl font-black text-slate-900">Demander la désinscription</h2>
              <button type="button" onClick={fermer} disabled={envoi} aria-label="Fermer" className="p-2 rounded-full hover:bg-slate-100 shrink-0"><X size={18} /></button>
            </div>
            <p className="text-sm text-slate-600">
              Vous demandez à désinscrire <strong>{sejour.enfant}</strong> du séjour <strong>{sejour.titre}</strong>. La désinscription sera effective après validation par notre équipe.
            </p>
            <label className="flex flex-col gap-2 text-[13px] font-bold text-slate-700">
              Motif (facultatif)
              <textarea value={motif} onChange={(e) => setMotif(e.target.value)} rows={3} maxLength={500} className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-sm font-normal" />
            </label>
            <label className="flex items-start gap-2.5 text-sm text-slate-700 font-medium cursor-pointer">
              <input type="checkbox" required checked={confirme} onChange={(e) => setConfirme(e.target.checked)} className="mt-0.5" />
              <span>Je confirme vouloir demander la désinscription de {sejour.enfant}.</span>
            </label>
            {erreur && <div className="bg-red-50 text-red-700 text-sm font-semibold rounded-xl p-3">{erreur}</div>}
            <button type="submit" disabled={!confirme || envoi} className="flex items-center justify-center gap-2 w-full bg-red-600 text-white font-black rounded-2xl py-3 disabled:opacity-40">
              {envoi && <Loader size={16} className="animate-spin" />}
              Envoyer la demande
            </button>
            <button type="button" onClick={fermer} disabled={envoi} className="text-sm font-bold text-slate-500">Garder l&apos;inscription</button>
          </form>
        )}
      </div>
    </div>
  );
}
