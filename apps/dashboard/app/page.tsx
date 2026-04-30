import { Activity, AlertTriangle, Banknote, Bot, CirclePause, GitBranch, Radio, ShieldCheck } from "lucide-react";

const agents = [
  { callsign: "[K-CEO]", role: "Strategy", status: "IDLE", entropy: 12, budget: 18, tier: "K" },
  { callsign: "[O-PM]", role: "Orchestrator", status: "WORKING", entropy: 34, budget: 42, tier: "O" },
  { callsign: "[E-BACKEND]", role: "Executor", status: "IDLE", entropy: 21, budget: 31, tier: "E" },
  { callsign: "[V-SEC]", role: "Validator", status: "IDLE", entropy: 8, budget: 16, tier: "V" }
];

const busPackets = [
  "[SYSTEM] ACT @K-CEO #STRATEGY_APPROVED !8",
  "[O-PM] ACT @E-BACKEND #ASSIGN &TKT_001 !5",
  "[V-SEC] ERR @K-CEO #BUDGET_ALERT &AGT_E-BACKEND !8"
];

export default function BoardroomPage() {
  return (
    <main className="shell">
      <aside className="sidebar" aria-label="N.E.S.A. navigation">
        <div className="brand">
          <Bot aria-hidden="true" />
          <div>
            <strong>N.E.S.A.</strong>
            <span>v1 Boardroom</span>
          </div>
        </div>

        <nav className="nav">
          <a className="active" href="#boardroom">
            <Activity aria-hidden="true" />
            Boardroom
          </a>
          <a href="#bus">
            <Radio aria-hidden="true" />
            Bus
          </a>
          <a href="#approvals">
            <ShieldCheck aria-hidden="true" />
            Approvals
          </a>
          <a href="#organization">
            <GitBranch aria-hidden="true" />
            Organization
          </a>
        </nav>
      </aside>

      <section className="workspace">
        <header className="topbar">
          <div>
            <p>NESA Demo Corp</p>
            <h1>Human funds. Agents execute. Every action is auditable.</h1>
          </div>
          <div className="actions">
            <button type="button" title="Budget reset">
              <Banknote aria-hidden="true" />
            </button>
            <button type="button" title="Halt all agents" className="danger">
              <CirclePause aria-hidden="true" />
            </button>
          </div>
        </header>

        <section id="boardroom" className="metrics-grid">
          <div className="metric">
            <span>Total Pool</span>
            <strong>5,000,000</strong>
            <p>tokens allocated for v1 validation</p>
          </div>
          <div className="metric">
            <span>Used This Cycle</span>
            <strong>0.0%</strong>
            <p>waiting for Neon connection and first bootstrap</p>
          </div>
          <div className="metric">
            <span>Open Approvals</span>
            <strong>0</strong>
            <p>CEO strategy gate is ready</p>
          </div>
          <div className="metric warning">
            <span>Safety State</span>
            <strong>Armed</strong>
            <p>budget guard and entropy halt enabled</p>
          </div>
        </section>

        <section className="split">
          <div className="panel">
            <div className="panel-title">
              <h2>Agents</h2>
              <span>fixed v1 roster</span>
            </div>
            <div className="agent-list">
              {agents.map((agent) => (
                <article className="agent-row" key={agent.callsign}>
                  <div className={`tier tier-${agent.tier}`}>{agent.tier}</div>
                  <div className="agent-main">
                    <strong>{agent.callsign}</strong>
                    <span>{agent.role}</span>
                  </div>
                  <div className="agent-bars">
                    <label>
                      entropy
                      <progress max="100" value={agent.entropy} />
                    </label>
                    <label>
                      budget
                      <progress max="100" value={agent.budget} />
                    </label>
                  </div>
                  <span className="status">{agent.status}</span>
                </article>
              ))}
            </div>
          </div>

          <div id="bus" className="panel">
            <div className="panel-title">
              <h2>NesaBus</h2>
              <span>latest packets</span>
            </div>
            <div className="terminal">
              {busPackets.map((packet) => (
                <code key={packet}>{packet}</code>
              ))}
            </div>
          </div>
        </section>

        <section className="split lower">
          <div id="approvals" className="panel">
            <div className="panel-title">
              <h2>Approvals</h2>
              <span>revision loop ready</span>
            </div>
            <div className="empty-state">
              <ShieldCheck aria-hidden="true" />
              <p>No pending approvals.</p>
            </div>
          </div>

          <div id="organization" className="panel">
            <div className="panel-title">
              <h2>Organization</h2>
              <span>tree and budget views</span>
            </div>
            <div className="org-preview">
              <div>[K-CEO]</div>
              <span />
              <div>[O-PM]</div>
              <span />
              <div>[E-BACKEND]</div>
              <div className="validator">[V-SEC]</div>
            </div>
          </div>
        </section>

        <section className="notice">
          <AlertTriangle aria-hidden="true" />
          <p>Connect Neon and run bootstrap to replace these placeholders with live agent state.</p>
        </section>
      </section>
    </main>
  );
}
