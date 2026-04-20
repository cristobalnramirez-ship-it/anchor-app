// AddTask.jsx — form to add a new deadline

const TAGS = ['deep_work', 'admin', 'meeting', 'non_negotiable', 'exam'];

function AddTask({ onAdded }) {
  const [name, setName] = React.useState('');
  const [due, setDue] = React.useState('');
  const [hours, setHours] = React.useState('2');
  const [tag, setTag] = React.useState('deep_work');
  const [notes, setNotes] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);
  const [result, setResult] = React.useState(null);
  const [stderr, setStderr] = React.useState('');

  const submit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    setResult(null);

    const args = ['add', name.trim()];
    if (due.trim()) { args.push('--due', due.trim()); }
    else { args.push('--due', 'none'); }
    args.push('--hours', hours || '2');
    args.push('--tag', tag);
    if (notes.trim()) { args.push('--notes', notes.trim()); }

    const res = await window.anchor.run(args);
    setSubmitting(false);
    setStderr(res.stderr);

    if (res.code === 0) {
      setResult({ ok: true, msg: res.stdout.trim() });
      setName('');
      setDue('');
      setHours('2');
      setNotes('');
      // Navigate back after short delay
      setTimeout(() => onAdded && onAdded(), 800);
    } else {
      setResult({ ok: false, msg: res.stdout.trim() || res.stderr.trim() });
    }
  };

  return (
    <div>
      <div className="panel panel--cornered">
        <div className="panel__header">Inscribe New Deadline</div>
        <div className="panel__body">
          <form onSubmit={submit}>
            <div className="form-group">
              <label className="form-label">Task Name</label>
              <input
                className="input"
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Ch 6 first draft"
                autoFocus
              />
            </div>

            <div className="form-group">
              <label className="form-label">Due Date</label>
              <input
                className="input"
                type="text"
                value={due}
                onChange={e => setDue(e.target.value)}
                placeholder="2026-04-20 or 'next thursday' or blank for rolling"
              />
            </div>

            <div style={{ display: 'flex', gap: 16 }}>
              <div className="form-group" style={{ flex: 1 }}>
                <label className="form-label">Hours Estimate</label>
                <input
                  className="input"
                  type="number"
                  step="0.5"
                  min="0.5"
                  value={hours}
                  onChange={e => setHours(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Tag</label>
              <div className="tag-group">
                {TAGS.map(t => (
                  <button
                    key={t}
                    type="button"
                    className={`tag-btn tag-btn--${t} ${tag === t ? 'tag-btn--active' : ''}`}
                    onClick={() => setTag(t)}
                  >
                    {t.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Notes</label>
              <input
                className="input"
                type="text"
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder="Optional notes"
              />
            </div>

            <hr className="divider" />

            <button
              type="submit"
              className="btn btn--full"
              disabled={submitting || !name.trim()}
            >
              {submitting ? 'Inscribing...' : 'Inscribe'}
            </button>
          </form>

          {result && (
            <div style={{
              marginTop: 16,
              padding: 12,
              fontSize: 12,
              color: result.ok ? 'var(--accent-turquoise)' : 'var(--critical)',
              border: `1px solid ${result.ok ? 'var(--accent-turquoise)' : 'var(--critical)'}`,
            }}>
              {result.msg}
            </div>
          )}
        </div>
      </div>

      <ErrorRegister stderr={stderr} />
    </div>
  );
}
