import { Link, useParams } from 'react-router-dom';
import html2pdf from 'html2pdf.js/dist/html2pdf.bundle.min.js';
import { PDFDocument } from 'pdf-lib';
import { api } from '../api.js';
import { useLoad, Loading, ErrorBox, Badge, Empty, DataTable } from '../components/ui.jsx';
import FicheStagiairePDF from '../components/FicheStagiairePDF';
import FichePortePDF from '../components/FichePortePDF';
import { SEXE, STATUT_STAGIAIRE, TYPE_CHAMBRE, fmtDate, label } from '../constants.js';

const initiales = (p) => `${(p.prenom || '?')[0]}${(p.nom || '')[0] || ''}`.toUpperCase();
const lits = (n) => `${n} lit${n > 1 ? 's' : ''}`;

function Info({ titre, valeur }) {
  return (
    <div className="info">
      <span>{titre}</span>
      <strong>{valeur || '—'}</strong>
    </div>
  );
}

export default function StagiaireDetail() {
  const { id } = useParams();
  const { data, loading, error, reload } = useLoad(() => api.get(`/stagiaires/${id}/historique`), [id]);

  if (loading) return <Loading />;
  if (error) {
    return (
      <>
        <Link className="back-link" to="/stagiaires">← Retour aux stagiaires</Link>
        <ErrorBox message={error} onRetry={reload} />
      </>
    );
  }

  const { stagiaire: s, logement_actuel: log, precedentes, nb_chambres } = data;

  const telechargerFiche = async () => {
    const el1 = document.getElementById('fiche-pdf');
    const el2 = document.getElementById('fiche-porte-pdf');
    if (!el1 || !el2) {
      alert('Erreur : impossible de trouver les fiches à générer.');
      return;
    }

    const baseOpt = {
      margin: 0,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, scrollY: 0 },
      pagebreak: { mode: ['css', 'legacy'] }
    };

    // 1. Page 1 — portrait A4
    const pdf1 = await html2pdf().set({
      ...baseOpt,
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    }).from(el1).outputPdf('arraybuffer');

    // 2. Page 2 — paysage A4
    const pdf2 = await html2pdf().set({
      ...baseOpt,
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'landscape' }
    }).from(el2).outputPdf('arraybuffer');

    // 3. Fusionner les deux PDF
    const doc1 = await PDFDocument.load(pdf1);
    const doc2 = await PDFDocument.load(pdf2);
    const final = await PDFDocument.create();

    const pages1 = await final.copyPages(doc1, doc1.getPageIndices());
    pages1.forEach((p) => final.addPage(p));

    const pages2 = await final.copyPages(doc2, doc2.getPageIndices());
    pages2.forEach((p) => final.addPage(p));

    const bytes = await final.save();
    const blob = new Blob([bytes], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Fiche_Chambre_${s.nom}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <Link className="back-link" to="/stagiaires">← Retour aux stagiaires</Link>

      <div className="page-head">
        <div>
          <h1>
            {s.grade && (
              <span style={{ color: '#b8860b', fontSize: '0.65em', marginRight: '0.5rem' }}>
                {s.grade}
              </span>
            )}
            {s.nom} {s.prenom}
          </h1>
          <p className="muted">Matricule {s.matricule}</p>
        </div>
        <div className="page-actions">
          {s.nationalite && <Badge value="info" text={s.nationalite} />}
          <Badge value={s.statut} text={label(STATUT_STAGIAIRE, s.statut)} />
          <button className="btn btn-primary" onClick={telechargerFiche}>
            📄 Générer la fiche PDF
          </button>
        </div>
      </div>

      <div className="card" style={{ marginBottom: '1rem' }}>
        <h2>Informations</h2>
        <div className="info-grid">
          <Info titre="Grade" valeur={s.grade} />
          <Info titre="Nationalité" valeur={s.nationalite} />
          <Info titre="Sexe" valeur={s.sexe ? label(SEXE, s.sexe) : ''} />
          <Info titre="Date de naissance" valeur={s.date_naissance ? fmtDate(s.date_naissance) : ''} />
          <Info titre="Téléphone" valeur={s.telephone} />
          <Info titre="E-mail" valeur={s.email} />
          <Info titre="Promotion" valeur={s.promotion} />
          <Info titre="Spécialité" valeur={s.specialite} />
          <Info titre="Chambres utilisées" valeur={String(nb_chambres)} />
        </div>
      </div>

      <div className="card" style={{ marginBottom: '1rem' }}>
        <h2>Logement actuel</h2>
        {!log ? (
          <Empty>Ce stagiaire n'est logé dans aucune chambre actuellement.</Empty>
        ) : (
          <>
            <div className="logement">
              <div>
                <strong className="logement-bat">{log.batiment?.nom ?? '—'}</strong>
                <span className="logement-ch"> · Chambre {log.chambre?.numero}</span>
              </div>
              <div className="pills">
                <span className="pill">{label(TYPE_CHAMBRE, log.chambre?.type)}</span>
                {log.chambre?.etage != null && <span className="pill">Étage {log.chambre.etage}</span>}
                <span className="pill">{lits(log.chambre?.capacite_lits ?? log.occupants.length)}</span>
                <span className="pill">Depuis le {fmtDate(log.date_debut)}</span>
              </div>
            </div>

            <h3 className="sous-titre">
              Occupants de la chambre
              <span> · {log.occupants.length} sur {lits(log.chambre?.capacite_lits ?? log.occupants.length)}</span>
            </h3>
            <div className="occupants">
              {log.occupants.map((o) => {
                const contenu = (
                  <>
                    <span className="avatar" aria-hidden="true">{initiales(o)}</span>
                    <span className="occ-texte">
                      <strong>{o.grade ? `${o.grade} ` : ''}{o.prenom} {o.nom}</strong>
                      {o.est_lui && <span className="occ-badge"><Badge value="info" text="Ce stagiaire" /></span>}
                      <small>{o.matricule}{o.nationalite ? ` · ${o.nationalite}` : ''}</small>
                      <small>Dans la chambre depuis le {fmtDate(o.date_debut)}</small>
                    </span>
                  </>
                );
                return o.est_lui
                  ? <div key={o.id} className="occupant occupant-lui">{contenu}</div>
                  : <Link key={o.id} to={`/stagiaires/${o.id}`} className="occupant">{contenu}</Link>;
              })}
              {Array.from({ length: log.lits_libres }).map((_, i) => (
                <div key={`libre-${i}`} className="occupant occupant-libre">
                  <span className="avatar avatar-vide" aria-hidden="true">+</span>
                  <span className="occ-texte"><strong>Lit libre</strong></span>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      <div className="card">
        <h2>Chambres précédentes</h2>
        <DataTable
          rows={precedentes.map((p) => ({ ...p, id: p.affectation_id }))}
          empty="Aucune chambre précédente."
          columns={[
            { label: 'Bâtiment', render: (p) => <strong>{p.batiment?.nom ?? '—'}</strong> },
            { label: 'Chambre', render: (p) => p.chambre?.numero ?? '—' },
            { label: 'Type', render: (p) => label(TYPE_CHAMBRE, p.chambre?.type) },
            { label: 'Du', render: (p) => fmtDate(p.date_debut) },
            { label: 'Au', render: (p) => fmtDate(p.date_fin) },
            { label: 'Durée', render: (p) => (p.duree_jours ? `${p.duree_jours} jour${p.duree_jours > 1 ? 's' : ''}` : '—') },
          ]}
        />
      </div>

      {/* Fiches cachées pour la génération PDF */}
      <div style={{ position: 'absolute', top: 0, left: '-9999px', zIndex: -9999 }}>
        <FicheStagiairePDF stagiaire={s} logement={log} />
      </div>
      <div style={{ position: 'absolute', top: 0, left: '-9999px', zIndex: -9999 }}>
        <FichePortePDF stagiaire={s} logement={log} />
      </div>
    </>
  );
}