import { useEffect, useState } from 'react';
import { api } from '../api.js';

const EMPTY_FORM = {
  reference: '',
  nom: '',
  description: '',
  prix: '',
  stock: '',
  categorie: '',
};

const DEFAULT_CATEGORIES = ['Livre', 'Sport', 'Électronique', 'Maison'];

const money = (value) =>
  `${new Intl.NumberFormat('fr-FR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value || 0))} DT`;

export default function ProduitsPanel() {
  const [produits, setProduits] = useState([]);
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [filter, setFilter] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const load = async (categorie = filter) => {
    setLoading(true);
    try {
      const list = await api.produits.list(categorie);
      setProduits(list);
      if (!categorie) {
        setCategories([...new Set([...DEFAULT_CATEGORIES, ...list.map((p) => p.categorie).filter(Boolean)])]);
      }
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(filter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  const change = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const reset = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    const payload = {
      ...form,
      prix: Number(form.prix),
      stock: Number(form.stock),
    };

    try {
      if (editingId) {
        await api.produits.update(editingId, payload);
      } else {
        await api.produits.create(payload);
      }
      reset();
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const edit = (produit) => {
    setEditingId(produit.id);
    setForm({
      reference: produit.reference,
      nom: produit.nom,
      description: produit.description || '',
      prix: String(produit.prix),
      stock: String(produit.stock),
      categorie: produit.categorie || '',
    });
  };

  const remove = async (produit) => {
    if (!window.confirm(`Supprimer le produit ${produit.nom} ?`)) return;
    setError('');
    try {
      await api.produits.remove(produit.id);
      if (editingId === produit.id) reset();
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <h1>Produits</h1>
          <p>Catalogue, prix, stock et filtre par catégorie.</p>
        </div>
        <span className="count-pill">{produits.length} produit(s)</span>
      </div>

      {error && <div className="alert">{error}</div>}

      <div className="layout">
        <form className="card form" onSubmit={submit}>
          <h2>{editingId ? `Modifier le produit #${editingId}` : 'Nouveau produit'}</h2>

          <label>
            Référence
            <input
              name="reference"
              value={form.reference}
              onChange={change}
              required
              maxLength={30}
              placeholder="LIV-003"
            />
          </label>

          <label>
            Nom
            <input name="nom" value={form.nom} onChange={change} required maxLength={150} />
          </label>

          <label>
            Description
            <textarea
              name="description"
              value={form.description}
              onChange={change}
              maxLength={500}
              rows={2}
            />
          </label>

          <div className="row">
            <label>
              Prix (DT)
              <input
                name="prix"
                type="number"
                min="0.01"
                step="0.01"
                value={form.prix}
                onChange={change}
                required
              />
            </label>

            <label>
              Stock
              <input
                name="stock"
                type="number"
                min="0"
                step="1"
                value={form.stock}
                onChange={change}
                required
              />
            </label>
          </div>

          <label>
            Catégorie
            <input
              name="categorie"
              value={form.categorie}
              onChange={change}
              maxLength={50}
              list="categories-list"
              placeholder="Livre, Sport…"
            />
            <datalist id="categories-list">
              {categories.map((categorie) => (
                <option key={categorie} value={categorie} />
              ))}
            </datalist>
          </label>

          <div className="form-actions">
            <button className="btn primary" type="submit" disabled={loading}>
              {editingId ? 'Enregistrer' : 'Ajouter le produit'}
            </button>
            {editingId && (
              <button className="btn ghost" type="button" onClick={reset}>
                Annuler
              </button>
            )}
          </div>
        </form>

        <div className="card table-card">
          <div className="table-toolbar">
            <span className="muted">Filtrer le catalogue</span>
            <select value={filter} onChange={(event) => setFilter(event.target.value)}>
              <option value="">Toutes les catégories</option>
              {categories.map((categorie) => (
                <option key={categorie} value={categorie}>
                  {categorie}
                </option>
              ))}
            </select>
          </div>

          <table>
            <thead>
              <tr>
                <th>Référence</th>
                <th>Nom</th>
                <th>Catégorie</th>
                <th className="right">Prix</th>
                <th className="right">Stock</th>
                <th className="right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {produits.map((produit) => (
                <tr key={produit.id}>
                  <td className="mono">{produit.reference}</td>
                  <td>
                    <div className="strong">{produit.nom}</div>
                    {produit.description && (
                      <div className="muted small-text">{produit.description}</div>
                    )}
                  </td>
                  <td>{produit.categorie || <span className="muted">—</span>}</td>
                  <td className="right">{money(produit.prix)}</td>
                  <td className="right">
                    <span className={produit.stock < 5 ? 'stock low' : 'stock'}>{produit.stock}</span>
                  </td>
                  <td className="right actions-cell">
                    <button className="btn small" type="button" onClick={() => edit(produit)}>
                      Modifier
                    </button>
                    <button
                      className="btn small danger"
                      type="button"
                      onClick={() => remove(produit)}
                    >
                      Supprimer
                    </button>
                  </td>
                </tr>
              ))}
              {produits.length === 0 && !loading && (
                <tr>
                  <td colSpan={6} className="empty">
                    Aucun produit dans cette catégorie.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
