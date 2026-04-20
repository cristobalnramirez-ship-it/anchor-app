// Week.jsx — weekly view with crunch detection

function Week() {
  const [raw, setRaw] = React.useState('');
  const [stderr, setStderr] = React.useState('');
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    (async () => {
      const res = await window.anchor.run(['week']);
      setRaw(res.stdout);
      setStderr(res.stderr);
      setLoading(false);
    })();
  }, []);

  if (loading) return <div className="loading">Loading...</div>;

  // Parse week output into sections
  const lines = raw.split('\n');
  const sections = { completed: [], slipped: [], upcoming: [], crunch: [] };
  let section = '';

  for (const rawLine of lines) {
    const line = rawLine.replace(/\x1b\[[0-9;]*m/g, '').replace(/\[\/?\w+[\s\w]*\]/g, '').trim();
    if (!line) continue;

    if (line.includes('COMPLETED THIS WEEK')) { section = 'completed'; continue; }
    if (line.includes('SLIPPED THIS WEEK')) { section = 'slipped'; continue; }
    if (line.includes('UPCOMING')) { section = 'upcoming'; continue; }
    if (line.includes('CRUNCH DETECTION')) { section = 'crunch'; continue; }
    if (line.startsWith('Task') || line.startsWith('---') || line.startsWith('=')) continue;
    if (line.startsWith('No completions') || line.startsWith('No crunch')) {
      if (section) sections[section].push(line);
      continue;
    }

    if (section && line.length > 1) {
      sections[section].push(line);
    }
  }

  return (
    <div>
      {/* Completed */}
      <div className="panel">
        <div className="panel__header" style={{ color: 'var(--accent-turquoise)' }}>Completed This Week</div>
        <div className="panel__body">
          {sections.completed.length === 0
            ? <div style={{ color: 'var(--accent-bone)', fontSize: 11 }}>None yet.</div>
            : sections.completed.map((c, i) => (
                <div key={i} className="week-day__task week-day__task--done" style={{ padding: '4px 0' }}>
                  <span style={{ display: 'inline-block', width: 8, height: 8, background: 'var(--accent-turquoise)', marginRight: 12, verticalAlign: 'middle' }}></span>
                  {c.replace(/^>\s*/, '')}
                </div>
              ))
          }
        </div>
      </div>

      {/* Slipped */}
      {sections.slipped.length > 0 && (
        <div className="panel">
          <div className="panel__header" style={{ color: 'var(--accent-ochre)' }}>Slipped This Week</div>
          <div className="panel__body">
            {sections.slipped.map((s, i) => (
              <div key={i} style={{ padding: '4px 0', color: 'var(--accent-ochre)', fontSize: 12 }}>
                <span style={{ display: 'inline-block', width: 8, height: 8, background: 'var(--accent-ochre)', marginRight: 12, verticalAlign: 'middle', opacity: 0.6 }}></span>
                {s.replace(/^~\s*/, '')}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Upcoming */}
      <div className="panel">
        <div className="panel__header">Upcoming (14 days)</div>
        <div className="panel__body">
          {sections.upcoming.length === 0
            ? <div style={{ color: 'var(--accent-bone)', fontSize: 11 }}>Nothing upcoming.</div>
            : sections.upcoming.map((u, i) => {
                const isCritical = u.includes('0.') || parseFloat(u.split(/\s+/).pop()) < 1.0;
                return (
                  <div key={i} style={{
                    padding: '4px 0',
                    fontSize: 12,
                    color: isCritical ? 'var(--critical)' : 'var(--accent-cream)',
                  }}>
                    <span style={{
                      display: 'inline-block', width: 8, height: 8,
                      background: isCritical ? 'var(--critical)' : 'var(--accent-ochre)',
                      marginRight: 12, verticalAlign: 'middle',
                    }}></span>
                    {u}
                  </div>
                );
              })
          }
        </div>
      </div>

      {/* Crunch */}
      <div className="panel">
        <div className="panel__header">Crunch Detection</div>
        <div className="panel__body">
          {sections.crunch.map((c, i) => {
            const isCrunch = c.startsWith('!');
            return (
              <div key={i} className={isCrunch ? 'week-day week-day--crunch' : ''} style={{
                padding: '4px 0',
                fontSize: 12,
                color: isCrunch ? 'var(--accent-ochre)' : 'var(--accent-turquoise)',
              }}>
                {c.replace(/^!\s*/, '')}
              </div>
            );
          })}
        </div>
      </div>

      <ErrorRegister stderr={stderr} />
    </div>
  );
}
