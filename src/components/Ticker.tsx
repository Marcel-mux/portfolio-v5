const CAPABILITIES = [
  'Autonomous AI Agents',
  'Linux & ARM64 Ops',
  'Tailscale Zero-Trust Mesh',
  'Fast Web & PWA Craft',
  'Self-Hosted LLM Routing',
  'Discord & WA Bridges',
  'Real-Time Telemetry',
];

function Track() {
  return (
    <div className="ticker-track">
      {CAPABILITIES.map((item) => (
        <span className="ticker-item mono" key={item}>
          {item}
          <i aria-hidden="true">/</i>
        </span>
      ))}
    </div>
  );
}

export function Ticker() {
  return (
    <div className="ticker" aria-hidden="true">
      <div className="ticker-rail">
        <Track />
        <Track />
      </div>
    </div>
  );
}
