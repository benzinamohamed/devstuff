import React, { FC, useState } from "react"
import { Redirect } from "react-router-dom"
import {
  adminFetch,
  getAdminToken,
  saveAdminSession,
} from "../lib/adminApi"

const AdminLoginContainer: FC<any> = ({ history }) => {
  const [email, setEmail] = useState("admin@aurastore.dev")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")

  if (typeof window !== "undefined" && getAdminToken()) {
    return <Redirect to="/admin" />
  }

  const handleSubmit = async e => {
    e.preventDefault()
    setError("")
    if (!email.trim() || !password) {
      setError("Enter both administrator email and password.")
      return
    }

    setSubmitting(true)
    try {
      const { ok, data } = await adminFetch("/admin/login", {
        method: "POST",
        body: JSON.stringify({ email: email.trim(), password }),
      })
      if (ok && data?.authenticated && data?.token) {
        saveAdminSession(data.token, data.admin)
        history.push("/admin")
      } else {
        setError(data?.error || "Invalid administrator credentials.")
      }
    } catch {
      setError("Unable to reach the server. Try again shortly.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="section">
      <div className="container">
        <div className="content">
          <div className="auth-shell">
            <div className="auth-split">
              <div className="auth-media">
                <img
                  src="/assets/images/slide9.jpg"
                  alt="AURA Store workspace administration"
                />
                <div className="auth-media-overlay">
                  <h2 className="auth-media-title">AURA Administration</h2>
                  <p className="auth-media-copy">
                    Monitor store revenue, manage product inventory, fulfill
                    customer orders, and configure shipping options.
                  </p>
                </div>
              </div>

              <div className="auth-panel">
                <h1 className="auth-heading">Administrator sign in</h1>
                <p className="auth-subcopy">
                  Authenticate with your store administrator credentials to open
                  the dashboard.
                </p>

                {error && (
                  <div className="auth-alert auth-alert-error" role="alert">
                    {error}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="auth-form" noValidate>
                  <div className="auth-field">
                    <label htmlFor="admin-email">Administrator email</label>
                    <input
                      id="admin-email"
                      type="email"
                      autoComplete="username"
                      placeholder="admin@aurastore.dev"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                    />
                  </div>

                  <div className="auth-field">
                    <label htmlFor="admin-password">Password</label>
                    <div className="auth-input-wrap">
                      <input
                        id="admin-password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="current-password"
                        placeholder="Enter administrator password"
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                      />
                      <button
                        type="button"
                        className="auth-toggle-pw"
                        onClick={() => setShowPassword(v => !v)}
                      >
                        {showPassword ? "Hide" : "Show"}
                      </button>
                    </div>
                  </div>

                  <div className="auth-actions">
                    <button
                      type="submit"
                      className="button is-primary auth-submit"
                      disabled={submitting}
                    >
                      {submitting ? "Signing in..." : "Sign in to dashboard"}
                    </button>
                  </div>
                </form>

                <div className="adm-login-hint">
                  <div className="adm-login-hint-label">
                    Local development credentials
                  </div>
                  <div className="adm-login-hint-row">
                    <span>Email:</span>
                    <code>admin@aurastore.dev</code>
                  </div>
                  <div className="adm-login-hint-row">
                    <span>Password:</span>
                    <code>Admin123!</code>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default AdminLoginContainer
