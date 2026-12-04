import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { TONE } from '../constants.js';

/* ---------- Notifications ---------- */
const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const push = useCallback((message, tone = 'ok') => {
    const id = Date.now() + Math.random();
    setItems((l) => [...l, { id, message, tone }]);
    setTimeout(() => setItems((l) => l.filter((i) => i.id !== id)), 4500);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" aria-live="polite">
        {items.map((i) => (
          <div key={i.id} className={`toast toast-${i.tone}`}>{i.message}</div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

/* ---------- Chargement de données ---------- */
export function useLoad(loader, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    loader()
      .then((data) => alive && setState({ data, loading: false, error: null }))
      .catch((e) => alive && setState({ data: null, loading: false, error: e.message }));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick, ...deps]);
  return { ...state, reload: () => setTick((t) => t + 1) };
}

/* ---------- Éléments simples ---------- */
export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="page-head">
      <div>
        <h1>{title}</h1>
        {subtitle && <p className="muted">{subtitle}</p>}
      </div>
      <div className="page-actions">{children}</div>
    </div>
  );
}

export const Loading = () => <div className="state">Chargement…</div>;

export function ErrorBox({ message, onRetry }) {
  return (
    <div className="state state-error">
      <p>{message}</p>
      {onRetry && <button className="btn btn-ghost" onClick={onRetry}>Réessayer</button>}
    </div>
  );
}

export const Empty = ({ children }) => <div className="state">{children}</div>;

export function Badge({ value, text }) {
  return <span className={`badge badge-${TONE[value] || 'neutral'}`}>{text ?? value}</span>;
}

export function DataTable({ columns, rows, empty = 'Aucun élément.' }) {
  if (!rows?.length) return <Empty>{empty}</Empty>;
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>{columns.map((c) => <th key={c.label}>{c.label}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              {columns.map((c) => <td key={c.label} data-label={c.label}>{c.render(r)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ---------- Fenêtres et formulaires ---------- */
export function Modal({ title, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Fermer">×</button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

/**
 * Formulaire en fenêtre, piloté par une liste de champs :
 * { name, label, type: text|number|date|email|tel|textarea|select|checkbox, options: [[valeur, libellé]], required, wide, placeholder }
 * onSubmit(valeurs) doit renvoyer une promesse ; en cas d'erreur le message s'affiche.
 */
export function FormModal({ title, fields, initial = {}, submitLabel = 'Enregistrer', onSubmit, onClose, intro }) {
  const [v, setV] = useState(() => ({ ...initial }));
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const set = (name, val) => setV((s) => ({ ...s, [name]: val }));

  async function handle(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await onSubmit(v);
    } catch (err) {
      toast(err.message, 'bad');
      setBusy(false);
    }
  }

  return (
    <Modal title={title} onClose={onClose}>
      {intro}
      <form onSubmit={handle} className="form-grid">
        {fields.map((f) => {
          if (f.type === 'checkbox') {
            return (
              <label key={f.name} className="check">
                <input type="checkbox" checked={!!v[f.name]} onChange={(e) => set(f.name, e.target.checked)} />
                {f.label}
              </label>
            );
          }
          if (f.type === 'file') {
            return (
              <label key={f.name} className="field wide">
                <span>{f.label}</span>
                {initial[f.current] && !v[f.name] && (
                  <img className="current-photo" src={initial[f.current]} alt="Photo actuelle" />
                )}
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => set(f.name, e.target.files[0] || null)} />
                <small>JPG, PNG ou WEBP — 5 Mo maximum.</small>
              </label>
            );
          }
          const common = {
            value: v[f.name] ?? '',
            required: f.required,
            onChange: (e) => set(f.name, e.target.value)
          };
          return (
            <label key={f.name} className={`field ${f.wide ? 'wide' : ''}`}>
              <span>{f.label}{f.required && ' *'}</span>
              {f.type === 'select' ? (
                <select {...common}>
                  {f.placeholder !== undefined && <option value="">{f.placeholder}</option>}
                  {f.options.map(([val, lab]) => <option key={val} value={val}>{lab}</option>)}
                </select>
              ) : f.type === 'textarea' ? (
                <textarea rows={3} {...common} />
              ) : (
                <>
                  <input type={f.type || 'text'} placeholder={f.placeholder} list={f.suggestions ? `liste-${f.name}` : undefined} {...common} />
                  {f.suggestions && (
                    <datalist id={`liste-${f.name}`}>
                      {f.suggestions.map((x) => <option key={x} value={x} />)}
                    </datalist>
                  )}
                </>
              )}
            </label>
          );
        })}
        <div className="form-actions wide">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Annuler</button>
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Enregistrement…' : submitLabel}</button>
        </div>
      </form>
    </Modal>
  );
}