import { useEffect, useState } from 'react';
import { api } from '../api.js';

const EMPTY_LINE = { produitId: '', quantite: 1 };
const EMPTY_FORM = { clientId: '', lignes: [{ ...EMPTY_LINE }] };

const STATUT_LABELS = {
  EN_ATTENTE: 'En attente',
  VALIDEE: 'Validée',
  EXPEDIEE: 'Expédiée',
  LIVREE: 'Livrée',
  ANNULEE: 'Annulée',
};

const TRANSITIONS = {
  EN_ATTENTE: ['VALIDEE', 'ANNULEE'],
  VALIDEE: ['EXPEDIEE', 'ANNULEE'],
  EXPEDIEE: ['LIVREE'],
  LIVREE: [],
  ANNULEE: [],
};

const money = (value) =>
  `${new Intl.NumberFormat('fr-FR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value || 0))} DT`;

const formatDate = (value) =>
  new Date(value).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });

export default function CommandesPanel() {
  const [commandes, setCommandes] = useState([]);
  const [clients, setClients] = useState([]);
  const [produits, setProduits] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [commandesData, clientsData, produitsData] = await Promise.all([
        api.commandes.list(),
        api.clients.list(),
        api.produits.list(),
      ]);
      setCommandes(commandesData);
      setClients(clientsData);
      setProduits(produitsData);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const changeClient = (event) => {
    setForm((current) => ({ ...current, clientId: event.target.value }));
  };

  const changeLine = (index, field, value) => {
    setForm((current) => ({
      ...current,
      lignes: current.lignes.map((line, lineIndex) =>
        lineIndex === index ? { ...line, [field]: value } : line,
      ),
    }));
  };

  const addLine = () => {
    setForm((current) => ({ ...current, lignes: [...current.lignes, { ...EMPTY_LINE }] }));
  };

  const removeLine = (index) => {
    setForm((current) => ({
      ...current,
      lignes:
        current.lignes.length === 1
          ? current.lignes
          : current.lignes.filter((_, lineIndex) => lineIndex !== index),
    }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');

    const payload = {
      clientId: Number(form.clientId),
      lignes: form.lignes.map((line) => ({
        produitId: Number(line.produitId),
        quantite: Number(line.quantite),
      })),
    };

    try {
      await api.commandes.create(payload);
      setForm(EMPTY_FORM);
      setNotice('Commande créée : le stock des produits a été décrémenté.');
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const changerStatut = async (commande, statut) => {
    setError('');
    setNotice('');
    try {
      await api.commandes.changerStatut(commande.id, statut);
      setNotice(`Commande #${commande.id} : ${STATUT_LABELS[statut]}.`);
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <h1>Commandes</h1>
          <p>Passer une commande, suivre son cycle de vie et restituer le stock à l’annulation.</p>
        </div>
        <span className="count-pill">{commandes.length} commande(s)</span>
      </div>

      {error && <div className="alert">{error}</div>}
      {notice && <div className="notice">{notice}</div>}

      <div className="layout">
        <form className="card form" onSubmit={submit}>
          <h2>Nouvelle commande</h2>

          <label>
            Client
            <select value={form.clientId} onChange={changeClient} required>
              <option value="">Choisir un client…</option>
              {clients.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.prenom} {client.nom} ({client.email})
                </option>
              ))}
            </select>
          </label>

          <div className="lines-head">
            <span>Lignes</span>
            <button className="btn small ghost" type="button" onClick={addLine}>
              + Ligne
            </button>
          </div>

          {form.lignes.map((line, index) => {
            const produit = produits.find((item) => item.id === Number(line.produitId));
            return (
              <div className="line-editor" key={index}>
                <label>
                  Produit
                  <select
                    value={line.produitId}
                    onChange={(event) => changeLine(index, 'produitId', event.target.value)}
                    required
                  >
                    <option value="">Choisir un produit…</option>
                    {produits.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.nom} — {money(item.prix)} (stock {item.stock})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="qty">
                  Qté
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={line.quantite}
                    onChange={(event) => changeLine(index, 'quantite', event.target.value)}
                    required
                  />
                </label>

                <button
                  className="btn small danger icon"
                  type="button"
                  onClick={() => removeLine(index)}
                  disabled={form.lignes.length === 1}
                  title="Retirer la ligne"
                >
                  ×
                </button>

                {produit && Number(line.quantite) > produit.stock && (
                  <div className="line-warning">
                    Stock insuffisant : {produit.stock} disponible(s).
                  </div>
                )}
              </div>
            );
          })}

          <div className="form-actions">
            <button className="btn primary" type="submit" disabled={loading}>
              Passer la commande
            </button>
          </div>
        </form>

        <div className="orders">
          {commandes.map((commande) => (
            <article className="card order" key={commande.id}>
              <header className="order-head">
                <div>
                  <div className="order-title">
                    <strong>Commande #{commande.id}</strong>
                    <span className={`badge statut-${commande.statut.toLowerCase()}`}>
                      {STATUT_LABELS[commande.statut]}
                    </span>
                  </div>
                  <div className="muted">
                    {formatDate(commande.dateCommande)} · {commande.clientNom}
                  </div>
                </div>
                <div className="order-total">
                  <span className="muted">Total</span>
                  <strong>{money(commande.total)}</strong>
                </div>
              </header>

              <table className="order-lines">
                <thead>
                  <tr>
                    <th>Produit</th>
                    <th className="right">Qté</th>
                    <th className="right">Prix unitaire</th>
                    <th className="right">Sous-total</th>
                  </tr>
                </thead>
                <tbody>
                  {commande.lignes.map((ligne, index) => (
                    <tr key={`${commande.id}-${ligne.produitId}-${index}`}>
                      <td>{ligne.produitNom}</td>
                      <td className="right">{ligne.quantite}</td>
                      <td className="right">{money(ligne.prixUnitaire)}</td>
                      <td className="right strong">{money(ligne.sousTotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <footer className="order-actions">
                {TRANSITIONS[commande.statut].length === 0 ? (
                  <span className="muted">Cycle de vie terminé.</span>
                ) : (
                  TRANSITIONS[commande.statut].map((statut) => (
                    <button
                      key={statut}
                      className={statut === 'ANNULEE' ? 'btn small danger' : 'btn small primary'}
                      type="button"
                      onClick={() => changerStatut(commande, statut)}
                    >
                      {statut === 'ANNULEE'
                        ? 'Annuler la commande'
                        : `Marquer ${STATUT_LABELS[statut].toLowerCase()}`}
                    </button>
                  ))
                )}
              </footer>
            </article>
          ))}

          {commandes.length === 0 && !loading && (
            <div className="card empty">Aucune commande pour le moment.</div>
          )}
        </div>
      </div>
    </section>
  );
}
