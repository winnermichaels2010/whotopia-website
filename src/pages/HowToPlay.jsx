export default function HowToPlay() {
  return (
    <section className="section howto-section">
      <div className="container">
        <div className="section-header">
          <span className="section-tag">Guide</span>
          <h2>How to Play Whot</h2>
          <p className="section-desc">
            Get started in minutes. Here is everything you need to know.
          </p>
        </div>
        <div className="howto-steps">
          <div className="step">
            <div className="step-number">1</div>
            <div className="step-content">
              <h3>Understand the Cards</h3>
              <p>
                Whot cards have shapes (circles, triangles, crosses, squares, stars)
                and numbers. Special action cards include Hold On, Pick Two,
                General Market, Change of Direction, and more.
              </p>
            </div>
          </div>
          <div className="step">
            <div className="step-number">2</div>
            <div className="step-content">
              <h3>The Objective</h3>
              <p>
                Be the first player to get rid of all your cards. Match the top
                card on the discard pile by shape, number, or play a special card.
              </p>
            </div>
          </div>
          <div className="step">
            <div className="step-number">3</div>
            <div className="step-content">
              <h3>Special Actions</h3>
              <p>
                Use Hold On to skip opponents, Pick Two to force card draws,
                General Market to change the shape, and Change of Direction
                to reverse play order.
              </p>
            </div>
          </div>
          <div className="step">
            <div className="step-number">4</div>
            <div className="step-content">
              <h3>Winning the Game</h3>
              <p>
                When down to your last card, announce Whot! If you forget and
                get caught, you must draw penalty cards. First to empty their
                hand wins the round!
              </p>
            </div>
          </div>
        </div>
        <div className="howto-cta">
          <a href="#contact" className="btn btn-primary">Start Playing</a>
        </div>
      </div>
    </section>
  );
}
