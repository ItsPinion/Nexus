const modules = [
  {
    title: "Social analytics",
    description: "Track audience growth, reach, and engagement across connected platforms.",
    status: "Planned",
  },
  {
    title: "Content planner",
    description: "Draft, organize, and schedule posts from one calendar.",
    status: "Planned",
  },
  {
    title: "Team chat",
    description: "Real-time direct messages, group conversations, and read receipts.",
    status: "Planned",
  },
];

export default function App() {
  return (
    <main className="shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Nexus home">
          <span className="brand-mark">N</span>
          <span>Nexus</span>
        </a>
        <span className="environment">PROJECT PREVIEW</span>
      </header>

      <section className="hero">
        <p className="eyebrow">ONE WORKSPACE · CONNECTED WORKFLOWS</p>
        <h1>Everything connected.<br /><span>Nothing scattered.</span></h1>
        <p className="lead">
          Social insights, content planning, and team conversations — brought
          together in one focused workspace.
        </p>
        <div className="hero-actions">
          <span className="primary-action">Workspace coming together</span>
          <span className="stack-note">React · Hono · PostgreSQL · Socket.IO</span>
        </div>
      </section>

      <section className="module-grid" aria-label="Product modules">
        {modules.map((module, index) => (
          <article className="module-card" key={module.title}>
            <div className="card-heading">
              <span className="card-index">0{index + 1}</span>
              <span className="status">{module.status}</span>
            </div>
            <h2>{module.title}</h2>
            <p>{module.description}</p>
          </article>
        ))}
      </section>

      <footer>
        <span>NEXUS</span>
        <span>Built in phases. Designed to scale.</span>
      </footer>
    </main>
  );
}
