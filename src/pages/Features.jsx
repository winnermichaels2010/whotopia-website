export default function Features() {
  return (
    <section className="section features-section">
      <div className="container">
        <div className="section-header">
          <span className="section-tag">Features</span>
          <h2>Why Play at Whotopia?</h2>
          <p className="section-desc">
            We have built the definitive Whot experience with features that
            make every game unforgettable.
          </p>
        </div>
        <div className="features-grid">
          <div className="feature-card">
            <div className="feature-card-inner">
              <div className="feature-icon">🎮</div>
              <h3>Multiplayer Mode</h3>
              <p>Play with up to 4 players in real-time matches</p>
            </div>
          </div>
          <div className="feature-card">
            <div className="feature-card-inner">
              <div className="feature-icon">🤖</div>
              <h3>AI Opponents</h3>
              <p>Practice against smart computer players</p>
            </div>
          </div>
          <div className="feature-card">
            <div className="feature-card-inner">
              <div className="feature-icon">🏆</div>
              <h3>Ranked Matches</h3>
              <p>Compete on the leaderboard and earn your rank</p>
            </div>
          </div>
          <div className="feature-card">
            <div className="feature-card-inner">
              <div className="feature-icon">💬</div>
              <h3>Chat System</h3>
              <p>Built-in chat to taunt and celebrate with opponents</p>
            </div>
          </div>
          <div className="feature-card">
            <div className="feature-card-inner">
              <div className="feature-icon">🎨</div>
              <h3>Card Customization</h3>
              <p>Unlock and collect unique card deck designs</p>
            </div>
          </div>
          <div className="feature-card">
            <div className="feature-card-inner">
              <div className="feature-icon">📊</div>
              <h3>Stats Tracker</h3>
              <p>Detailed statistics and performance analytics</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
