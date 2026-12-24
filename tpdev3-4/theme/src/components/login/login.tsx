import Lscache from "lscache"
import React, { FC, useState } from "react"
import { Field, Form } from "react-final-form"
import { Link, NavLink, Redirect } from "react-router-dom"
import { getValidation } from "../../lib/helper"
import { text } from "../../lib/settings"

const InputField = field => (
  <div className="auth-field">
    <div className="auth-label-row">
      <label htmlFor={field.id}>{field.label}</label>
      {field.rightSlot}
    </div>
    <div className="auth-input-wrap">
      <input
        {...field.input}
        type={field.inputType || field.type || "text"}
        placeholder={field.placeholder}
        id={field.id}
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
  customerProperties
  cartlayerBtnInitialized
  checkoutFields?
}

const Login: FC<Props> = props => {
  const [showPassword, setShowPassword] = useState(false)

  const {
    onSubmit,
    customerProperties,
    cartlayerBtnInitialized,
    checkoutFields,
  } = props

  const getField = fieldName => {
    const fields = checkoutFields || []
    return fields.find(item => item.name === fieldName)
  }

  const getFieldStatus = fieldName => {
    const field = getField(fieldName)
    return field && field.status ? field.status : "required"
  }

  const isFieldOptional = fieldName => getFieldStatus(fieldName) === "optional"
  const isFieldHidden = fieldName => getFieldStatus(fieldName) === "hidden"

  const validate = getValidation((value, key, string) => {
    const isEmail = key === "email" ? string.email(text.emailInvalid) : string
    return isFieldOptional(key) ? isEmail : isEmail.required(text.required)
  })

  if (
    customerProperties !== undefined &&
    customerProperties.authenticated &&
    Lscache.get("auth_data") !== null
  ) {
    return <Redirect to={{ pathname: "/customer-account" }} />
  }

  return (
    <div className="auth-shell">
      <div className="auth-split">
        <div className="auth-media">
          <img
            src="/assets/images/cat-audio.jpg"
            alt="AURA studio audio equipment"
          />
          <div className="auth-media-overlay">
            <h2 className="auth-media-title">AURA Account</h2>
            <p className="auth-media-copy">
              Access your personal details, saved delivery addresses, and order
              history in one place.
            </p>
          </div>
        </div>

        <div className="auth-panel">
          <div className="auth-tabs" role="tablist">
            <span className="auth-tab is-active">Sign in</span>
            <NavLink to="/register" className="auth-tab">
              Create account
            </NavLink>
          </div>

          <h1 className="auth-heading">Sign in to your account</h1>
          <p className="auth-subcopy">
            Enter your email address and password to continue.
          </p>

          {customerProperties !== undefined &&
            customerProperties.loggedin_failed && (
              <div className="auth-alert auth-alert-error" role="alert">
                We could not match that email and password. Check your
                credentials and try again.
              </div>
            )}

          <Form onSubmit={onSubmit} validate={validate}>
            {({ handleSubmit, submitting }) => (
              <form onSubmit={handleSubmit} className="auth-form" noValidate>
                {!isFieldHidden("email") && (
                  <Field
                    name="email"
                    id="customer.email"
                    component={InputField}
                    type="email"
                    autoComplete="email"
                    label="Email address"
                    placeholder="name@example.com"
                  />
                )}

                {!isFieldHidden("password") && (
                  <Field
                    name="password"
                    id="customer.password"
                    component={InputField}
                    inputType={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    label="Password"
                    placeholder="Enter your password"
                    rightSlot={
                      <Link to="/forgot-password" className="auth-inline-link">
                        Forgot password?
                      </Link>
                    }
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
                )}

                <div className="auth-actions">
                  <button
                    type="submit"
                    className="button is-primary auth-submit"
                    disabled={submitting}
                  >
                    {submitting ? "Signing in..." : "Sign in"}
                  </button>
                </div>
              </form>
            )}
          </Form>

          {cartlayerBtnInitialized === true && (
            <div className="auth-guest-block">
              <div className="auth-guest-title">Checkout without an account</div>
              <p className="auth-guest-copy">
                Proceed directly to shipping and payment as a guest customer.
              </p>
              <NavLink
                className="continue-shopping-button button auth-submit"
                to="/checkout"
              >
                Continue as guest
              </NavLink>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Login
