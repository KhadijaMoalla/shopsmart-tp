import { useEffect, useState } from 'react';
import { api } from '../api.js';

const EMPTY_FORM = { nom: '', prenom: '', email: '', telephone: '' };

export default function ClientsPanel() {
  const [clients, setClients] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      setClients(await api.clients.list());
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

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
    try {
      if (editingId) {
        await api.clients.update(editingId, form);
      } else {
        await api.clients.create(form);
      }
      reset();
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const edit = (client) => {
    setEditingId(client.id);
    setForm({
      nom: client.nom,
      prenom: client.prenom,
      email: client.email,
      telephone: client.telephone || '',
    });
  };

  const remove = async (client) => {
    if (!window.confirm(`Supprimer le client ${client.prenom} ${client.nom} ?`)) return;
    setError('');
    try {
      await api.clients.remove(client.id);
      if (editingId === client.id) reset();
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <h1>Clients</h1>
          <p>Créer, modifier et supprimer les clients de la plateforme.</p>
        </div>
        <span className="count-pill">{clients.length} client(s)</span>
      </div>

      {error && <div className="alert">{error}</div>}

      <div className="layout">
        <form className="card form" onSubmit={submit}>
          <h2>{editingId ? `Modifier le client #${editingId}` : 'Nouveau client'}</h2>

          <label>
            Nom
            <input name="nom" value={form.nom} onChange={change} required maxLength={100} />
          </label>

          <label>
            Prénom
            <input name="prenom" value={form.prenom} onChange={change} required maxLength={100} />
          </label>

          <label>
            Email
            <input
              name="email"
              type="email"
              value={form.email}
              onChange={change}
              required
              maxLength={150}
            />
          </label>

          <label>
            Téléphone
            <input name="telephone" value={form.telephone} onChange={change} maxLength={20} />
          </label>

          <div className="form-actions">
            <button className="btn primary" type="submit" disabled={loading}>
              {editingId ? 'Enregistrer' : 'Ajouter le client'}
            </button>
            {editingId && (
              <button className="btn ghost" type="button" onClick={reset}>
                Annuler
              </button>
            )}
          </div>
        </form>

        <div className="card table-card">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Nom</th>
                <th>Prénom</th>
                <th>Email</th>
                <th>Téléphone</th>
                <th className="right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {clients.map((client) => (
                <tr key={client.id}>
                  <td className="muted">{client.id}</td>
                  <td className="strong">{client.nom}</td>
                  <td>{client.prenom}</td>
                  <td>{client.email}</td>
                  <td>{client.telephone || <span className="muted">—</span>}</td>
                  <td className="right actions-cell">
                    <button className="btn small" type="button" onClick={() => edit(client)}>
                      Modifier
                    </button>
                    <button
                      className="btn small danger"
                      type="button"
                      onClick={() => remove(client)}
                    >
                      Supprimer
                    </button>
                  </td>
                </tr>
              ))}
              {clients.length === 0 && !loading && (
                <tr>
                  <td colSpan={6} className="empty">
                    Aucun client pour le moment.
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
