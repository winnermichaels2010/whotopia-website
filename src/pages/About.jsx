export default function About() {
  return (
    <section className="section about-section">
      <div className="container">
        <div className="section-header">
          <span className="section-tag">About</span>
          <h2>What is Whot?</h2>
          <p className="section-desc">
            Whot is a fast-paced, strategic card game originating from Nigeria
            that combines elements of Crazy Eights, Uno, and traditional card games.
          </p>
        </div>
        <div className="about-grid">
          <div className="about-card">
            <div className="about-icon">🎯</div>
            <h3>Strategic Depth</h3>
            <p>
              Every move matters. Match cards by shape, number, or use special
              action cards to turn the tide in your favor.
            </p>
          </div>
          <div className="about-card">
            <div className="about-icon">⚡</div>
            <h3>Fast-Paced Fun</h3>
            <p>
              Rounds are quick and intense. Perfect for short breaks or
              extended gaming sessions with friends.
            </p>
          </div>
          <div className="about-card">
            <div className="about-icon">🌍</div>
            <h3>Cultural Icon</h3>
            <p>
              A beloved game across West Africa, bringing families and friends
              together for generations of entertainment.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
