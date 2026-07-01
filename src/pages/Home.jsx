export default function Home() {
  return (
    <section className="hero">
      <div className="hero-bg-pattern" />
      <div className="hero-content">
        <div className="hero-badge">The Ultimate Whot Experience</div>
        <h1 className="hero-title">
          Whoto<span className="highlight">pia</span>
        </h1>
        <p className="hero-subtitle">
          The classic Nigerian card game, reimagined for the digital age.
          Play with friends, challenge the world, and master the cards.
        </p>
        <div className="hero-actions">
          <a href="#how-to-play" className="btn btn-primary">Learn to Play</a>
          <a href="#community" className="btn btn-secondary">Join Community</a>
        </div>
        <div className="hero-stats">
          <div className="stat">
            <span className="stat-number">10K+</span>
            <span className="stat-label">Active Players</span>
          </div>
          <div className="stat">
            <span className="stat-number">4.8</span>
            <span className="stat-label">Player Rating</span>
          </div>
          <div className="stat">
            <span className="stat-number">50K+</span>
            <span className="stat-label">Games Played</span>
          </div>
        </div>
      </div>
    </section>
  );
}
