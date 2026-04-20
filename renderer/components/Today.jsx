// Today.jsx — default view: guardian, time blocks, task list

function parseAnsiStrip(text) {
  // Strip ANSI escape codes and rich markup
  return text.replace(/\x1b\[[0-9;]*m/g, '').replace(/\[\/?\w+[\s\w]*\]/g, '');
}

function parseTodayOutput(raw) {
  const lines = raw.split('\n');
  const result = {
    guardian: [],
    critical: [],
    overdue: [],
    dueWeek: [],
    slipped: [],
    blocks: [],
    nonNeg: [],
    summary: '',
  };

  let section = '';
  for (const rawLine of lines) {
    const line = parseAnsiStrip(rawLine).trim();
    if (!line) continue;

    if (line.includes('DUE WITHIN 48 HOURS')) { section = 'guardian'; continue; }
    if (line.startsWith('---')) { section = ''; continue; }
    if (line.includes('CRITICAL')) { section = 'critical'; continue; }
    if (line.includes('OVERDUE')) { section = 'overdue'; continue; }
    if (line.includes('DUE THIS WEEK')) { section = 'dueWeek'; continue; }
    if (line.includes('SLIPPED')) { section = 'slipped'; continue; }
    if (line.includes('SUGGESTED TIME BLOCKS')) { section = 'blocks'; continue; }
    if (line.includes('NON-NEGOTIABLES')) { section = 'nonNeg'; continue; }
    if (line.includes('Standup written')) continue;
    if (line.includes('anchor') && line.includes('Available')) {
      result.summary = line;
      continue;
    }

    // Table header/separator rows
    if (line.startsWith('Time') || line.startsWith('---') || line.startsWith('=')) continue;

    if (section === 'guardian' && line.startsWith('-')) {
      const noLate = line.includes('NO LATE');
      const text = line.replace(/^-\s*/, '').replace(/NO LATE/, '').trim();
      result.guardian.push({ text, noLate });
    }
    else if (section === 'critical' && line.startsWith('!')) {
      result.critical.push(line.replace(/^!\s*/, ''));
    }
    else if (section === 'overdue' && line.startsWith('!')) {
      result.overdue.push(line.replace(/^!\s*/, ''));
    }
    else if (section === 'dueWeek' && line.startsWith('>')) {
      result.dueWeek.push(line.replace(/^>\s*/, ''));
    }
    else if (section === 'slipped' && line.startsWith('~')) {
      result.slipped.push(line.replace(/^~\s*/, ''));
    }
    else if (section === 'nonNeg' && line.startsWith('-')) {
      result.nonNeg.push(line.replace(/^-\s*/, ''));
    }
    else if (section === 'blocks') {
      // Parse table rows like: [9:00-12:11]  Ch 5 draft  deep_work  3.2h
      const blockMatch = line.match(/\[([^\]]+)\]\s+(.+?)\s{2,}(\S+)\s+(\S+)/);
      if (blockMatch) {
        result.blocks.push({
          time: blockMatch[1],
          name: blockMatch[2].trim(),
          tag: blockMatch[3],
          hours: blockMatch[4],
        });
      }
    }
  }
  return result;
}

function parseLsOutput(raw) {
  const lines = raw.split('\n');
  const tasks = [];
  let currentTask = null;

  for (const rawLine of lines) {
    const line = parseAnsiStrip(rawLine);
    // Match table data rows (pipe-separated)
    const parts = line.split('|').map(s => s.trim()).filter(Boolean);
    if (parts.length >= 7 && parts[0] !== 'ID') {
      // Could be a new row or a continuation
      if (parts[0] && !parts[0].startsWith('-')) {
        if (currentTask && currentTask.id) tasks.push(currentTask);
        currentTask = {
          id: parts[0],
          name: parts[1],
          due: parts[2],
          left: parts[3],
          hrs: parts[4],
          tag: parts[5],
          status: parts[6],
          urg: parts[7] || '',
        };
      } else if (currentTask) {
        // continuation of name
        currentTask.name += ' ' + (parts[1] || parts[0] || '');
      }
    } else if (parts.length >= 1 && currentTask && !line.includes('--')) {
      // continuation line
      const text = parts.join(' ').trim();
      if (text && text !== '-') currentTask.name += ' ' + text;
    }
  }
  if (currentTask && currentTask.id) tasks.push(currentTask);
  return tasks;
}

function Today() {
  const [data, setData] = React.useState(null);
  const [tasks, setTasks] = React.useState([]);
  const [stderr, setStderr] = React.useState('');
  const [loading, setLoading] = React.useState(true);

  const load = async () => {
    setLoading(true);
    const [todayRes, lsRes] = await Promise.all([
      window.anchor.run(['today']),
      window.anchor.run(['ls']),
    ]);
    setData(parseTodayOutput(todayRes.stdout));
    setTasks(parseLsOutput(lsRes.stdout));
    setStderr([todayRes.stderr, lsRes.stderr].filter(Boolean).join('\n'));
    setLoading(false);
  };

  React.useEffect(() => { load(); }, []);

  const markDone = async (taskId) => {
    await window.anchor.run(['done', taskId]);
    load();
  };

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div>
      {/* Guardian */}
      {data.guardian.length > 0 && (
        <div className="panel panel--critical panel--cornered">
          <div className="panel__header" style={{ color: 'var(--critical)' }}>!! DUE WITHIN 48 HOURS</div>
          <div className="panel__body">
            {data.guardian.map((g, i) => (
              <div key={i} style={{
                padding: '4px 0',
                color: g.noLate ? 'var(--critical)' : 'var(--accent-ochre)',
                fontWeight: g.noLate ? 700 : 400,
              }}>
                <span style={{
                  display: 'inline-block',
                  width: 8, height: 8,
                  background: g.noLate ? 'var(--critical)' : 'var(--accent-ochre)',
                  marginRight: 12,
                  verticalAlign: 'middle',
                }}></span>
                {g.text}
                {g.noLate && <span style={{ marginLeft: 8, fontSize: 10, letterSpacing: 1 }}>NO LATE</span>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Summary */}
      {data.summary && (
        <div style={{ fontSize: 11, color: 'var(--accent-bone)', marginBottom: 16, letterSpacing: 1 }}>
          {data.summary}
        </div>
      )}

      {/* Time Blocks */}
      {data.blocks.length > 0 && (
        <div className="panel">
          <div className="panel__header">Time Blocks</div>
          <div className="panel__body">
            <div className="timeline">
              {data.blocks.map((b, i) => (
                <div key={i} className={`timeline__block timeline__block--${b.tag}`}>
                  <div className="timeline__block-time">{b.time}</div>
                  <div className="timeline__block-name">{b.name}</div>
                  <div style={{ fontSize: 9, marginTop: 2, opacity: 0.7 }}>{b.hours}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Critical */}
      {data.critical.length > 0 && (
        <div className="panel panel--critical">
          <div className="panel__header" style={{ color: 'var(--critical)' }}>Critical</div>
          <div className="panel__body">
            {data.critical.map((c, i) => (
              <div key={i} style={{ color: 'var(--critical)', padding: '4px 0', fontSize: 12 }}>
                <span style={{ display: 'inline-block', width: 8, height: 8, background: 'var(--critical)', marginRight: 12, verticalAlign: 'middle' }}></span>
                {c}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Task list */}
      <div className="panel">
        <div className="panel__header">Active Tasks</div>
        <div className="panel__body">
          {tasks.length === 0 && <div style={{ color: 'var(--accent-bone)', fontSize: 11 }}>No active tasks.</div>}
          {tasks.map(t => (
            <div className="task-row" key={t.id}>
              <div className={`task-row__bullet task-row__bullet--${t.status.replace(/\s/g, '')}`}></div>
              <div className="task-row__info">
                <div className="task-row__name">{t.name.trim()}</div>
                <div className="task-row__meta">
                  {t.due !== '-' ? t.due : 'rolling'} &middot; {t.left} &middot; {t.hrs}h &middot; {t.tag}
                  {t.urg && <span> &middot; urg {t.urg}</span>}
                </div>
              </div>
              <div className="task-row__actions">
                {t.status !== 'done' && (
                  <button className="btn btn--turquoise btn--small" onClick={() => markDone(t.id)}>Done</button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Non-negotiables */}
      {data.nonNeg.length > 0 && (
        <div className="panel">
          <div className="panel__header" style={{ color: 'var(--accent-cream)' }}>Non-Negotiables</div>
          <div className="panel__body">
            {data.nonNeg.map((n, i) => (
              <div key={i} style={{ padding: '4px 0', fontSize: 12, color: 'var(--accent-cream)' }}>
                <span style={{ display: 'inline-block', width: 8, height: 8, background: 'var(--accent-cream)', marginRight: 12, verticalAlign: 'middle' }}></span>
                {n}
              </div>
            ))}
          </div>
        </div>
      )}

      <ErrorRegister stderr={stderr} />
    </div>
  );
}
