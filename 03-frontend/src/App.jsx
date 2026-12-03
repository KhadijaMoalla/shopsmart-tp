import { useEffect, useState } from 'react';
import { api } from './api.js';
import ClientsPanel from './components/ClientsPanel.jsx';
import ProduitsPanel from './components/ProduitsPanel.jsx';
import CommandesPanel from './components/CommandesPanel.jsx';

const TABS = [
  { id: 'clients', label: 'Clients' },
  { id: 'produits', label: 'Produits' },
  { id: 'commandes', label: 'Commandes' },
];

export default function App() {
  const [tab, setTab] = useState('clients');
  const [apiOk, setApiOk] = useState(null);

  useEffect(() => {
    let alive = true;

    const check = async () => {
      try {
        await api.clients.list();
        if (alive) setApiOk(true);
      } catch {
        if (alive) setApiOk(false);
      }
    };

    check();
    const timer = setInterval(check, 15000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, []);

  const statusClass = apiOk === null ? 'pending' : apiOk ? 'ok' : 'ko';
  const statusLabel =
    apiOk === null ? 'API : vérification…' : apiOk ? 'API : ok' : 'API : indisponible';

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">S</span>
          <div>
            <strong>ShopSmart</strong>
            <span>Gestion commerciale</span>
          </div>
        </div>

        <nav className="tabs" aria-label="Navigation principale">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={tab === item.id ? 'tab active' : 'tab'}
              onClick={() => setTab(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <span className={`status-badge ${statusClass}`}>
          <span className="dot" />
          {statusLabel}
        </span>
      </header>

      <main className="container">
        {tab === 'clients' && <ClientsPanel />}
        {tab === 'produits' && <ProduitsPanel />}
        {tab === 'commandes' && <CommandesPanel />}
      </main>

      <footer className="footer">
        ShopSmart · Spring Boot 3.5 + React · API REST sur le port 8082
      </footer>
    </div>
  );
}
