import { useState } from "react";
import { useToast } from "./ui.jsx";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const getToken = () =>
  localStorage.getItem("token") || sessionStorage.getItem("token") || "";

const MAX_SIZE = 5 * 1024 * 1024; // 5 MB
const MIMES_OK = ["image/jpeg", "image/png", "image/webp"];

export default function PhotoPair({ renovation, onUpdate }) {
  // 🛡️ useToast tolérant (fonction OU objet { show, notify, push })
  const toastCtx = useToast();
  const toast =
    typeof toastCtx === "function"
      ? toastCtx
      : toastCtx?.show || toastCtx?.notify || toastCtx?.push || (() => {});

  const [busy, setBusy] = useState({ avant: false, apres: false });
  const [preview, setPreview] = useState(null);

  // 🛡️ Si renovation n'est pas fournie, on n'affiche rien (ou un message)
  if (!renovation || !renovation.id) {
    return (
      <div className="text-sm text-slate-500 italic p-4 border border-dashed rounded-lg">
        Aucune rénovation sélectionnée.
      </div>
    );
  }

  const upload = (kind) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/jpeg,image/png,image/webp";

    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;

      if (!MIMES_OK.includes(file.type)) {
        return toast("Format accepté : JPG, PNG ou WEBP", "error");
      }
      if (file.size > MAX_SIZE) {
        return toast("La photo dépasse 5 MB", "error");
      }

      setBusy((b) => ({ ...b, [kind]: true }));
      try {
        // 1️⃣ Upload Storage + table photos
        const fd = new FormData();
        fd.append("photo", file);
        fd.append("entite_type", "renovation");
        fd.append("entite_id", renovation.id);
        fd.append("legende", kind === "avant" ? "Avant travaux" : "Après travaux");

        const upRes = await fetch(`${API_URL}/api/photos`, {
          method: "POST",
          headers: { Authorization: `Bearer ${getToken()}` },
          body: fd,
        });
        if (!upRes.ok) {
          const err = await upRes.json().catch(() => ({}));
          throw new Error(err.error || "Upload échoué");
        }
        const photo = await upRes.json();

        // 2️⃣ Lier l'URL à la rénovation
        const field = kind === "avant" ? "photo_avant" : "photo_apres";
        const patchRes = await fetch(`${API_URL}/api/renovations/${renovation.id}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${getToken()}`,
          },
          body: JSON.stringify({ [field]: photo.url }),
        });
        if (!patchRes.ok) throw new Error("Mise à jour échouée");
        const updated = await patchRes.json();

        toast("Photo ajoutée ✅", "success");
        onUpdate?.(updated);
      } catch (e) {
        toast(e.message, "error");
      } finally {
        setBusy((b) => ({ ...b, [kind]: false }));
      }
    };

    input.click();
  };

  const remove = async (kind) => {
    const labelTxt = kind === "avant" ? "avant" : "après";
    if (!confirm(`Supprimer la photo ${labelTxt} ?`)) return;

    setBusy((b) => ({ ...b, [kind]: true }));
    try {
      const field = kind === "avant" ? "photo_avant" : "photo_apres";
      const res = await fetch(`${API_URL}/api/renovations/${renovation.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({ [field]: null }),
      });
      if (!res.ok) throw new Error("Suppression échouée");
      const updated = await res.json();
      toast("Photo supprimée");
      onUpdate?.(updated);
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBusy((b) => ({ ...b, [kind]: false }));
    }
  };

  const Panel = ({ kind, label, url }) => (
    <div className="flex-1 min-w-0">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
        {label}
      </p>

      {url ? (
        <div className="relative group">
          <img
            src={url}
            alt={label}
            className="w-full h-44 object-cover rounded-lg border border-slate-200 cursor-zoom-in"
            onClick={() => setPreview(url)}
          />
          <div className="absolute inset-x-0 top-0 p-2 flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              type="button"
              onClick={() => upload(kind)}
              disabled={busy[kind]}
              className="bg-white/95 hover:bg-white text-slate-700 text-xs px-2 py-1 rounded shadow disabled:opacity-50"
            >
              Changer
            </button>
            <button
              type="button"
              onClick={() => remove(kind)}
              disabled={busy[kind]}
              className="bg-red-600 hover:bg-red-700 text-white text-xs px-2 py-1 rounded shadow disabled:opacity-50"
            >
              Suppr.
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => upload(kind)}
          disabled={busy[kind]}
          className="w-full h-44 rounded-lg border-2 border-dashed border-slate-300 hover:border-indigo-400 hover:bg-indigo-50/50 transition flex flex-col items-center justify-center text-slate-500 disabled:opacity-60"
        >
          <span className="text-3xl mb-1">📷</span>
          <span className="text-sm font-medium">
            {busy[kind] ? "Envoi..." : "Ajouter une photo"}
          </span>
        </button>
      )}
    </div>
  );

  return (
    <>
      <div className="flex flex-col sm:flex-row gap-4">
        <Panel kind="avant" label="Avant travaux" url={renovation.photo_avant} />
        <Panel kind="apres" label="Après travaux" url={renovation.photo_apres} />
      </div>

      {preview && (
        <div
          className="fixed inset-0 z-[100] bg-black/85 flex items-center justify-center p-4 cursor-zoom-out"
          onClick={() => setPreview(null)}
        >
          <img
            src={preview}
            alt="Aperçu"
            className="max-w-full max-h-full rounded-lg shadow-2xl"
          />
        </div>
      )}
    </>
  );
}