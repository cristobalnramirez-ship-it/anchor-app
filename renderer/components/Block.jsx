// Block.jsx — block scheduler with visual timeline

function Block() {
  const [hours, setHours] = React.useState(6);
  const [blocks, setBlocks] = React.useState([]);
  const [rawOutput, setRawOutput] = React.useState('');
  const [stderr, setStderr] = React.useState('');
  const [loading, setLoading] = React.useState(false);

  const generate = async () => {
    setLoading(true);
    const res = await window.anchor.run(['block', '--hours', String(hours)]);
    setRawOutput(res.stdout);
    setStderr(res.stderr);

    // Parse block output
    const parsed = [];
    const lines = res.stdout.split('\n');
    for (const rawLine of lines) {
      const line = rawLine.replace(/\x1b\[[0-9;]*m/g, '').replace(/\[\/?\w+[\s\w]*\]/g, '').trim();
      // Match: time range  task  tag  hours  urgency
      const m = line.match(/^(\S+-\S+)\s+(.+?)\s{2,}(\S+)\s+(\S+h)\s+(\S+)$/);
      if (m) {
        parsed.push({ time: m[1], name: m[2].trim(), tag: m[3], hours: m[4], urg: m[5] });
        continue;
      }
      // Match evening/non-negotiable rows
      const nn = line.match(/^\[(\w+)\]\s+(.+?)\s{2,}(\S+)\s+(\S+h)/);
      if (nn) {
        parsed.push({ time: nn[1], name: nn[2].trim(), tag: nn[3], hours: nn[4], urg: '-' });
      }
    }
    setBlocks(parsed);
    setLoading(false);
  };

  React.useEffect(() => { generate(); }, []);

  return (
    <div>
      <div className="panel panel--cornered">
        <div className="panel__header">Allocate</div>
        <div className="panel__body">
          <div className="form-group">
            <label className="form-label">Available Hours</label>
            <div className="slider-segmented">
              <input
                type="range"
                min="1"
                max="14"
                step="0.5"
                value={hours}
                onChange={e => setHours(parseFloat(e.target.value))}
              />
              <span className="slider-segmented__value">{hours}h</span>
            </div>
          </div>
          <button className="btn btn--full" onClick={generate} disabled={loading}>
            {loading ? 'Allocating...' : 'Allocate'}
          </button>
        </div>
      </div>

      {blocks.length > 0 && (
        <div className="panel">
          <div className="panel__header">Schedule</div>
          <div className="panel__body">
            <div className="timeline">
              {blocks.map((b, i) => (
                <div key={i} className={`timeline__block timeline__block--${b.tag}`}>
                  <div className="timeline__block-time">{b.time}</div>
                  <div className="timeline__block-name">{b.name}</div>
                  <div style={{ fontSize: 9, marginTop: 2, opacity: 0.7 }}>{b.hours}</div>
                </div>
              ))}
            </div>

            {/* Task detail list below timeline */}
            <div style={{ marginTop: 16 }}>
              {blocks.map((b, i) => (
                <div className="task-row" key={i}>
                  <div style={{
                    width: 8, height: 8, flexShrink: 0,
                    background: b.tag === 'deep_work' ? 'var(--accent-turquoise)' :
                                b.tag === 'admin' ? 'var(--accent-ochre)' :
                                b.tag === 'non_negotiable' ? 'var(--accent-cream)' :
                                b.tag === 'exam' ? 'var(--critical)' : 'var(--accent-bone)',
                  }}></div>
                  <div className="task-row__info">
                    <div className="task-row__name">{b.name}</div>
                    <div className="task-row__meta">{b.time} &middot; {b.hours} &middot; {b.tag}</div>
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--accent-bone)' }}>
                    urg {b.urg}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <ErrorRegister stderr={stderr} />
    </div>
  );
}
