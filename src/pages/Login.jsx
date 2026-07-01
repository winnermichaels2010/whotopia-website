import Auth from "../components/Auth";

export default function Login() {
  return (
    <section className="section auth-page-section">
      <div className="container">
        <div className="section-header">
          <span className="section-tag">Account</span>
          <h2>Sign In</h2>
          <p className="section-desc">
            Welcome back! Sign in to continue playing Whotopia.
          </p>
        </div>
        <div className="auth-page-content">
          <Auth mode="login" />
        </div>
      </div>
    </section>
  );
}
