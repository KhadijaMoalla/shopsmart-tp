const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8082/api').replace(/\/$/, '');

async function request(path, options = {}) {
  const config = {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {}),
    },
  };

  const response = await fetch(`${API_URL}${path}`, config);

  if (response.status === 204) {
    return null;
  }

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!response.ok) {
    const message = data?.message || `Erreur HTTP ${response.status}`;
    const details =
      Array.isArray(data?.details) && data.details.length > 0
        ? ` — ${data.details.join(' ; ')}`
        : '';
    const error = new Error(`${message}${details}`);
    error.status = response.status;
    throw error;
  }

  return data;
}

export const api = {
  clients: {
    list: () => request('/clients'),
    create: (client) => request('/clients', { method: 'POST', body: JSON.stringify(client) }),
    update: (id, client) =>
      request(`/clients/${id}`, { method: 'PUT', body: JSON.stringify(client) }),
    remove: (id) => request(`/clients/${id}`, { method: 'DELETE' }),
  },
  produits: {
    list: (categorie) =>
      request(`/produits${categorie ? `?categorie=${encodeURIComponent(categorie)}` : ''}`),
    create: (produit) =>
      request('/produits', { method: 'POST', body: JSON.stringify(produit) }),
    update: (id, produit) =>
      request(`/produits/${id}`, { method: 'PUT', body: JSON.stringify(produit) }),
    remove: (id) => request(`/produits/${id}`, { method: 'DELETE' }),
  },
  commandes: {
    list: () => request('/commandes'),
    create: (commande) =>
      request('/commandes', { method: 'POST', body: JSON.stringify(commande) }),
    changerStatut: (id, statut) =>
      request(`/commandes/${id}/statut`, {
        method: 'PATCH',
        body: JSON.stringify({ statut }),
      }),
  },
};

export { API_URL };
