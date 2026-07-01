export default function Community() {
  return (
    <section className="section community-section">
      <div className="container">
        <div className="section-header">
          <span className="section-tag">Community</span>
          <h2>Join Our Community</h2>
          <p className="section-desc">
            Connect with thousands of Whot enthusiasts from around the world.
          </p>
        </div>
        <div className="community-grid">
          <div className="community-card discord">
            <div className="community-icon">💬</div>
            <h3>Discord</h3>
            <p>Chat, find matches, and join tournaments</p>
            <a href="#" className="btn btn-community">Join Discord</a>
          </div>
          <div className="community-card twitter">
            <div className="community-icon">🐦</div>
            <h3>Twitter / X</h3>
            <p>Follow for updates and announcements</p>
            <a href="#" className="btn btn-community">Follow Us</a>
          </div>
          <div className="community-card github">
            <div className="community-icon">📂</div>
            <h3>GitHub</h3>
            <p>Open source. Contribute to the project</p>
            <a href="#" className="btn btn-community">View Code</a>
          </div>
        </div>
      </div>
    </section>
  );
}
