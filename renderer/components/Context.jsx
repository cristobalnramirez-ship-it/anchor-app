// Context.jsx — renders anchor context as scrollable monospace text

function Context() {
  const [text, setText] = React.useState('');
  const [stderr, setStderr] = React.useState('');
  const [loading, setLoading] = React.useState(true);
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    (async () => {
      const res = await window.anchor.run(['context']);
      setText(res.stdout);
      setStderr(res.stderr);
      setLoading(false);
    })();
  }, []);

  const copyAll = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      // fallback
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <span style={{ fontSize: 11, color: 'var(--accent-bone)', letterSpacing: 2, textTransform: 'uppercase' }}>
          Context Export
        </span>
        <button className="btn btn--small" onClick={copyAll}>
          {copied ? 'Copied' : 'Copy All'}
        </button>
      </div>

      <div className="context-box">
        {text}
      </div>

      <ErrorRegister stderr={stderr} />
    </div>
  );
}
