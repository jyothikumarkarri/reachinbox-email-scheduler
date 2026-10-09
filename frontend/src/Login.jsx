import "./Login.css";

function Login() {
  const handleLogin = () => {
    window.location.href = "http://localhost:5000/auth/google";
  };

  return (
    <div className="login-page">
      <div className="login-card">

        <div className="login-logo">
          <div className="login-logo-icon">R</div>
          <span>ReachInbox</span>
        </div>

        <div className="login-heading">
          <h1>Welcome back</h1>
          <p>
            Sign in to continue to your ReachInbox dashboard
          </p>
        </div>

        <button
          className="google-login-btn"
          onClick={handleLogin}
        >
          <span className="google-letter">G</span>
          Continue with Google
        </button>

        <p className="login-footer-text">
          Secure login powered by Google
        </p>

      </div>
    </div>
  );
}

export default Login;