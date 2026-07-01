import Auth from "../components/Auth";

export default function Register() {
  return (
    <section className="section auth-page-section">
      <div className="container">
        <div className="section-header">
          <span className="section-tag">Account</span>
          <h2>Create Account</h2>
          <p className="section-desc">
            Join Whotopia and start playing the classic Whot card game online.
          </p>
        </div>
        <div className="auth-page-content">
          <Auth mode="register" />
        </div>
      </div>
    </section>
  );
}
