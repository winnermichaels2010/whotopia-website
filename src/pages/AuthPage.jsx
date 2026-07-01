import Auth from "../components/Auth";

export default function AuthPage() {
  return (
    <section className="section auth-page-section">
      <div className="container">
        <div className="section-header">
          <span className="section-tag">Account</span>
          <h2>Sign In / Sign Up</h2>
          <p className="section-desc">
            Create an account or sign in to start playing Whotopia.
          </p>
        </div>
        <div className="auth-page-content">
          <Auth />
        </div>
      </div>
    </section>
  );
}
