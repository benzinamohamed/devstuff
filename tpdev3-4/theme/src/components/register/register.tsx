import React, { FC, useState } from "react"
import { Field, Form } from "react-final-form"
import { Link, NavLink } from "react-router-dom"
import { text } from "../../lib/settings"

const InputField = field => (
  <div className="auth-field">
    <div className="auth-label-row">
      <label htmlFor={field.id}>{field.label}</label>
    </div>
    <div className="auth-input-wrap">
      <input
        {...field.input}
        type={field.inputType || field.type || "text"}
        placeholder={field.placeholder}
        id={field.id}
        disabled={field.disabled}
        autoComplete={field.autoComplete}
        className={field.meta.touched && field.meta.error ? "invalid" : ""}
      />
      {field.inputAction}
    </div>
    {field.meta.touched && field.meta.error && (
      <span className="auth-field-error">{field.meta.error}</span>
    )}
  </div>
)

interface Props {
  onSubmit
  registerProperties
  checkoutFields?
}

const Register: FC<Props> = props => {
  const [showPassword, setShowPassword] = useState(false)
  const { onSubmit, registerProperties } = props

  const initialData = {
    status: false,
    isRightToken: null,
    isCustomerSaved: null,
  }
  const registerProps = registerProperties || initialData

  const validate = values => {
    const errors: any = {}
    if (!values.first_name || !values.first_name.trim()) {
      errors.first_name = text.required
    }
    if (!values.last_name || !values.last_name.trim()) {
      errors.last_name = text.required
    }
    if (!values.email || !values.email.trim()) {
      errors.email = text.required
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
      errors.email = text.emailInvalid
    }
    if (!values.password || values.password.length < 6) {
      errors.password = "Use at least 6 characters"
    }
    if (!values.password_verify) {
      errors.password_verify = text.required
    } else if (values.password_verify !== values.password) {
      errors.password_verify = text.password_verify_failed
    }
    return errors
  }

  return (
    <div className="auth-shell">
      <div className="auth-split">
        <div className="auth-media">
          <img
            src="/assets/images/cat-workspace.jpg"
            alt="AURA desk and workspace instruments"
          />
          <div className="auth-media-overlay">
            <h2 className="auth-media-title">Create your account</h2>
            <p className="auth-media-copy">
              Save your personal information, delivery preferences, and shipping
              addresses for faster checkout.
            </p>
          </div>
        </div>

        <div className="auth-panel">
          <div className="auth-tabs" role="tablist">
            <NavLink to="/login" className="auth-tab">
              Sign in
            </NavLink>
            <span className="auth-tab is-active">Create account</span>
          </div>

          <h1 className="auth-heading">Create an account</h1>
          <p className="auth-subcopy">
            Register directly with your email to manage orders and profile
            settings.
          </p>

          {!registerProps.status &&
            registerProps.isCustomerSaved === false &&
            registerProps.isRightToken && (
              <div className="auth-alert auth-alert-error" role="alert">
                An account with this email already exists. Try signing in
                instead.
              </div>
            )}

          {registerProps.isRightToken === false && (
            <div className="auth-alert auth-alert-error" role="alert">
              {text.registry_wrong_token}
            </div>
          )}

          {registerProps.isCustomerSaved ? (
            <div className="auth-success-state">
              <div className="auth-alert auth-alert-success" role="status">
                Your account has been created. Sign in with your email and
                password to open your personal dashboard.
              </div>
              <Link to="/login" className="button is-primary auth-submit">
                Sign in to your account
              </Link>
            </div>
          ) : (
            <Form onSubmit={onSubmit} validate={validate}>
              {({ handleSubmit, submitting }) => (
                <form onSubmit={handleSubmit} className="auth-form" noValidate>
                  <div className="auth-row-2">
                    <Field
                      name="first_name"
                      id="customer.first_name"
                      component={InputField}
                      type="text"
                      autoComplete="given-name"
                      label="First name"
                      placeholder="Mohamed"
                    />
                    <Field
                      name="last_name"
                      id="customer.last_name"
                      component={InputField}
                      type="text"
                      autoComplete="family-name"
                      label="Last name"
                      placeholder="Benzina"
                    />
                  </div>

                  <Field
                    name="email"
                    id="customer.reg_email"
                    component={InputField}
                    type="email"
                    autoComplete="email"
                    label="Email address"
                    placeholder="name@example.com"
                  />

                  <Field
                    name="mobile"
                    id="customer.reg_mobile"
                    component={InputField}
                    type="tel"
                    autoComplete="tel"
                    label="Mobile phone (optional)"
                    placeholder="+213 550 00 00 00"
                  />

                  <Field
                    name="password"
                    id="customer.reg_password"
                    component={InputField}
                    inputType={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    label="Password"
                    placeholder="At least 6 characters"
                    inputAction={
                      <button
                        type="button"
                        className="auth-toggle-pw"
                        onClick={() => setShowPassword(v => !v)}
                      >
                        {showPassword ? "Hide" : "Show"}
                      </button>
                    }
                  />

                  <Field
                    name="password_verify"
                    id="customer.reg_password_verify"
                    component={InputField}
                    inputType={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    label="Confirm password"
                    placeholder="Repeat your password"
                  />

                  <div className="auth-actions">
                    <button
                      type="submit"
                      className="button is-primary auth-submit"
                      disabled={submitting}
                    >
                      {submitting ? "Creating account..." : "Create account"}
                    </button>
                  </div>
                </form>
              )}
            </Form>
          )}
        </div>
      </div>
    </div>
  )
}

export default Register
