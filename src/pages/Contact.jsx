export default function Contact() {
  return (
    <section className="section contact-section">
      <div className="container">
        <div className="section-header">
          <span className="section-tag">Contact</span>
          <h2>Get In Touch</h2>
          <p className="section-desc">
            Have questions, suggestions, or want to report a bug? We would love
            to hear from you.
          </p>
        </div>
        <div className="contact-content">
          <form className="contact-form">
            <div className="form-group">
              <input type="text" placeholder="Your Name" className="form-input" />
            </div>
            <div className="form-group">
              <input type="email" placeholder="Your Email" className="form-input" />
            </div>
            <div className="form-group">
              <textarea placeholder="Your Message" className="form-input form-textarea" rows="5" />
            </div>
            <button type="submit" className="btn btn-primary btn-submit">Send Message</button>
          </form>
          <div className="contact-info">
            <div className="contact-item">
              <span className="contact-emoji">📧</span>
              <span>hello@whotopia.game</span>
            </div>
            <div className="contact-item">
              <span className="contact-emoji">📱</span>
              <span>Coming soon on iOS & Android</span>
            </div>
            <div className="contact-item">
              <span className="contact-emoji">🌐</span>
              <span>Whotopia &mdash; play anywhere, anytime</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
