// App.jsx — main shell with sidebar nav + view router

const VIEWS = [
  { id: 'today', label: 'Today' },
  { id: 'week', label: 'Week' },
  { id: 'add', label: 'Add Task' },
  { id: 'block', label: 'Block' },
  { id: 'context', label: 'Context' },
];

function Titlebar() {
  return (
    <div className="titlebar">
      <span className="titlebar__label">Anchor</span>
      <div className="titlebar__controls">
        <button className="titlebar__btn" onClick={() => window.anchor.minimize()}>&#x2013;</button>
        <button className="titlebar__btn" onClick={() => window.anchor.maximize()}>&#x25A1;</button>
        <button className="titlebar__btn titlebar__btn--close" onClick={() => window.anchor.close()}>&#x2715;</button>
      </div>
    </div>
  );
}

function ErrorRegister({ stderr }) {
  const [open, setOpen] = React.useState(false);
  if (!stderr) return null;
  return (
    <div className="error-register">
      <div className="error-register__header" onClick={() => setOpen(!open)}>
        <span>STDERR</span>
        <span>{open ? '[-]' : '[+]'}</span>
      </div>
      {open && <div className="error-register__body">{stderr}</div>}
    </div>
  );
}

function App() {
  const [view, setView] = React.useState('today');
  const [refreshKey, setRefreshKey] = React.useState(0);

  // Auto-refresh on window focus
  React.useEffect(() => {
    const handler = () => setRefreshKey(k => k + 1);
    window.addEventListener('focus', handler);
    return () => window.removeEventListener('focus', handler);
  }, []);

  const onNavigate = (id) => {
    setView(id);
    setRefreshKey(k => k + 1);
  };

  let content;
  switch (view) {
    case 'today':   content = <Today key={refreshKey} />; break;
    case 'week':    content = <Week key={refreshKey} />; break;
    case 'add':     content = <AddTask onAdded={() => onNavigate('today')} />; break;
    case 'block':   content = <Block key={refreshKey} />; break;
    case 'context': content = <Context key={refreshKey} />; break;
  }

  return (
    <>
      <Titlebar />
      <div className="app-layout">
        <nav className="sidebar">
          {VIEWS.map(v => (
            <button
              key={v.id}
              className={`sidebar__tab ${view === v.id ? 'sidebar__tab--active' : ''}`}
              onClick={() => onNavigate(v.id)}
            >
              {v.label}
            </button>
          ))}
        </nav>
        <main className="main-content">
          {content}
        </main>
      </div>
    </>
  );
}
