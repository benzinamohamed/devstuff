import Lscache from "lscache"
import React, { FC, useEffect, useState } from "react"
import { Link, Redirect } from "react-router-dom"
import api from "../../lib/api"
import * as helper from "../../lib/helper"

interface Address {
  full_name?: string
  address1?: string
  address2?: string
  city?: string
  state?: string
  postal_code?: string
  country?: string
  phone?: string
}

const emptyAddress = (): Address => ({
  full_name: "",
  address1: "",
  address2: "",
  city: "",
  state: "",
  postal_code: "",
  country: "",
  phone: "",
})

const normalizeAddress = (addr: any): Address => ({
  full_name: addr?.full_name || "",
  address1: addr?.address1 || "",
  address2: addr?.address2 || "",
  city: addr?.city || "",
  state: addr?.state || "",
  postal_code: addr?.postal_code || "",
  country: addr?.country || "",
  phone: addr?.phone || "",
})

const hasAddressContent = (addr: Address) =>
  Boolean(addr && (addr.address1 || addr.city || addr.postal_code || addr.country))

const formatDateInput = (raw: any) => {
  if (!raw) return ""
  const d = new Date(raw)
  if (isNaN(d.getTime())) return ""
  return d.toISOString().slice(0, 10)
}

const formatDisplayDate = (raw: any) => {
  if (!raw) return "Not provided"
  const d = new Date(raw)
  if (isNaN(d.getTime())) return "Not provided"
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  })
}

const formatGender = (g: string) => {
  if (!g) return "Not specified"
  const map: Record<string, string> = {
    male: "Male",
    female: "Female",
    other: "Other",
    prefer_not_to_say: "Prefer not to say",
  }
  return map[g.toLowerCase()] || g
}

interface Props {
  initialValues?
  onSubmit
  customerProperties
  cartlayerBtnInitialized?
  cart?
  settings?
  checkoutFields?
  isAdminSession?: boolean
  embeddedInAdmin?: boolean
  onLogout?: () => void
}

const Account: FC<Props> = props => {
  const {
    onSubmit,
    customerProperties,
    settings,
    isAdminSession = false,
    embeddedInAdmin = false,
    onLogout,
  } = props

  const [activeTab, setActiveTab] = useState<"personal" | "addresses" | "orders">(
    "personal"
  )
  const [isEditingPersonal, setIsEditingPersonal] = useState(false)
  const [isEditingAddresses, setIsEditingAddresses] = useState(false)
  const [sameAsShipping, setSameAsShipping] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveMessage, setSaveMessage] = useState("")
  const [formError, setFormError] = useState("")
  const [shippingMethods, setShippingMethods] = useState<any[]>([])

  const customer = customerProperties?.customer_settings || {}
  const addresses = Array.isArray(customer.addresses) ? customer.addresses : []
  const savedBilling = normalizeAddress(addresses[0])
  const savedShipping = normalizeAddress(addresses[1] || addresses[0])

  const [personalForm, setPersonalForm] = useState({
    first_name: customer.first_name || "",
    last_name: customer.last_name || "",
    email: customer.email || "",
    mobile: customer.mobile || "",
    gender: customer.gender || "",
    birthdate: formatDateInput(customer.birthdate),
    note: customer.note || "",
    password: "",
    password_verify: "",
  })

  const [shippingForm, setShippingForm] = useState<Address>(savedShipping)
  const [billingForm, setBillingForm] = useState<Address>(savedBilling)

  useEffect(() => {
    setPersonalForm({
      first_name: customer.first_name || "",
      last_name: customer.last_name || "",
      email: customer.email || "",
      mobile: customer.mobile || "",
      gender: customer.gender || "",
      birthdate: formatDateInput(customer.birthdate),
      note: customer.note || "",
      password: "",
      password_verify: "",
    })
    setBillingForm(normalizeAddress(addresses[0]))
    setShippingForm(normalizeAddress(addresses[1] || addresses[0]))
  }, [
    customer.first_name,
    customer.last_name,
    customer.email,
    customer.mobile,
    customer.gender,
    customer.birthdate,
    customer.note,
    JSON.stringify(addresses),
  ])

  useEffect(() => {
    api.ajax.shippingMethods
      .list()
      .then(({ json }) => {
        if (Array.isArray(json)) {
          setShippingMethods(json)
        }
      })
      .catch(() => {})
  }, [])

  Lscache.flushExpired()

  if (
    customerProperties === undefined ||
    (!isAdminSession && Lscache.get("auth_data") === null)
  ) {
    return (
      <Redirect to={{ pathname: isAdminSession ? "/login/admin" : "/login" }} />
    )
  }

  if (
    !isAdminSession &&
    customerProperties.cartLayer &&
    Lscache.get("auth_data") !== null
  ) {
    return <Redirect to={{ pathname: "/checkout" }} />
  }

  const orders = (customerProperties?.order_statuses?.data || []).filter(
    o => o && o.draft !== true
  )

  const handleLogout = () => {
    Lscache.flush()
    if (typeof onLogout === "function") {
      onLogout()
    }
  }

  const submitPersonal = e => {
    e.preventDefault()
    setFormError("")
    setSaveMessage("")

    if (!personalForm.first_name.trim() || !personalForm.last_name.trim()) {
      setFormError("First name and last name are required.")
      return
    }
    if (!personalForm.email.trim()) {
      setFormError("Email address is required.")
      return
    }
    if (personalForm.password) {
      if (personalForm.password.length < 6) {
        setFormError("New password must contain at least 6 characters.")
        return
      }
      if (personalForm.password !== personalForm.password_verify) {
        setFormError("Password confirmation does not match.")
        return
      }
    }

    setSaving(true)
    onSubmit(
      {
        ...personalForm,
        shipping_address: savedShipping,
        billing_address: savedBilling,
      },
      res => {
        setSaving(false)
        if (res && res.saved) {
          setIsEditingPersonal(false)
          setSaveMessage("Your personal information has been saved.")
        } else {
          setFormError("Could not save changes. Please try again.")
        }
      }
    )
  }

  const submitAddresses = e => {
    e.preventDefault()
    setFormError("")
    setSaveMessage("")

    const finalBilling = sameAsShipping ? { ...shippingForm } : billingForm

    setSaving(true)
    onSubmit(
      {
        ...personalForm,
        password: "",
        shipping_address: shippingForm,
        billing_address: finalBilling,
      },
      res => {
        setSaving(false)
        if (res && res.saved) {
          setIsEditingAddresses(false)
          setSaveMessage("Your shipping and billing addresses have been saved.")
        } else {
          setFormError("Could not save addresses. Please try again.")
        }
      }
    )
  }

  const formatMoney = (amount: number) => {
    if (settings && settings.currency_format) {
      return helper.formatCurrency(amount, settings)
    }
    return `$${Number(amount || 0).toFixed(2)}`
  }

  const fullName =
    customer.full_name ||
    `${customer.first_name || ""} ${customer.last_name || ""}`.trim() ||
    "Account"

  const renderAddressLines = (addr: Address) => {
    if (!hasAddressContent(addr)) {
      return <p className="acct-empty-note">No address saved yet.</p>
    }
    return (
      <div className="acct-address-lines">
        {addr.full_name && <div className="acct-addr-strong">{addr.full_name}</div>}
        {addr.address1 && <div>{addr.address1}</div>}
        {addr.address2 && <div>{addr.address2}</div>}
        <div>
          {[addr.city, addr.state, addr.postal_code].filter(Boolean).join(", ")}
        </div>
        {addr.country && <div>{addr.country}</div>}
        {addr.phone && <div className="acct-addr-phone">{addr.phone}</div>}
      </div>
    )
  }

  return (
    <div className={embeddedInAdmin ? "acct-embedded" : "acct-shell"}>
      {!embeddedInAdmin && (
        <div className="acct-header">
          <div>
            <h1 className="acct-name">{fullName}</h1>
            <div className="acct-meta">
              <span>{customer.email}</span>
              {isAdminSession && (
                <>
                  <span className="acct-meta-sep">/</span>
                  <span>Administrator</span>
                </>
              )}
              <span className="acct-meta-sep">/</span>
              <span>Member since {formatDisplayDate(customer.date_created)}</span>
            </div>
          </div>
          <div className="acct-header-actions">
            {isAdminSession && (
              <Link to="/admin" className="button is-primary">
                Admin dashboard
              </Link>
            )}
            <Link to="/" className="continue-shopping-button button">
              Continue shopping
            </Link>
            <Link
              to="/"
              className="acct-signout-link"
              onClick={handleLogout}
            >
              Sign out
            </Link>
          </div>
        </div>
      )}

      <div className="acct-tabs" role="tablist">
        <button
          type="button"
          className={`acct-tab${activeTab === "personal" ? " is-active" : ""}`}
          onClick={() => {
            setActiveTab("personal")
            setFormError("")
            setSaveMessage("")
          }}
        >
          Personal info
        </button>
        <button
          type="button"
          className={`acct-tab${activeTab === "addresses" ? " is-active" : ""}`}
          onClick={() => {
            setActiveTab("addresses")
            setFormError("")
            setSaveMessage("")
          }}
        >
          Shipping and addresses
        </button>
        <button
          type="button"
          className={`acct-tab${activeTab === "orders" ? " is-active" : ""}`}
          onClick={() => {
            setActiveTab("orders")
            setFormError("")
            setSaveMessage("")
          }}
        >
          Order history ({orders.length})
        </button>
      </div>

      {saveMessage && (
        <div className="auth-alert auth-alert-success" role="status">
          {saveMessage}
        </div>
      )}
      {formError && (
        <div className="auth-alert auth-alert-error" role="alert">
          {formError}
        </div>
      )}

      {/* TAB 1: PERSONAL INFORMATION */}
      {activeTab === "personal" && !isEditingPersonal && (
        <div className="acct-section">
          <div className="acct-section-head">
            <h2 className="acct-section-title">Personal details</h2>
            <button
              type="button"
              className="button is-primary"
              onClick={() => {
                setSaveMessage("")
                setFormError("")
                setIsEditingPersonal(true)
              }}
            >
              Edit personal info
            </button>
          </div>

          <div className="acct-spec-grid">
            <div className="acct-spec-item">
              <div className="acct-spec-label">First name</div>
              <div className="acct-spec-value">
                {customer.first_name || "Not provided"}
              </div>
            </div>
            <div className="acct-spec-item">
              <div className="acct-spec-label">Last name</div>
              <div className="acct-spec-value">
                {customer.last_name || "Not provided"}
              </div>
            </div>
            <div className="acct-spec-item">
              <div className="acct-spec-label">Email address</div>
              <div className="acct-spec-value">
                {customer.email || "Not provided"}
              </div>
            </div>
            <div className="acct-spec-item">
              <div className="acct-spec-label">Mobile phone</div>
              <div className="acct-spec-value">
                {customer.mobile || "Not provided"}
              </div>
            </div>
            <div className="acct-spec-item">
              <div className="acct-spec-label">Gender</div>
              <div className="acct-spec-value">
                {formatGender(customer.gender)}
              </div>
            </div>
            <div className="acct-spec-item">
              <div className="acct-spec-label">Date of birth</div>
              <div className="acct-spec-value">
                {formatDisplayDate(customer.birthdate)}
              </div>
            </div>
            <div className="acct-spec-item acct-spec-full">
              <div className="acct-spec-label">Delivery preferences</div>
              <div className="acct-spec-value">
                {customer.note || "No delivery preferences recorded yet."}
              </div>
            </div>
          </div>

          <div className="acct-subgrid-addresses">
            <div className="acct-address-col">
              <div className="acct-subhead-row">
                <h3 className="acct-subhead">Primary shipping address</h3>
                <button
                  type="button"
                  className="acct-text-action"
                  onClick={() => {
                    setActiveTab("addresses")
                    setIsEditingAddresses(true)
                  }}
                >
                  Edit
                </button>
              </div>
              {renderAddressLines(savedShipping)}
            </div>
            <div className="acct-address-col">
              <div className="acct-subhead-row">
                <h3 className="acct-subhead">Billing address</h3>
                <button
                  type="button"
                  className="acct-text-action"
                  onClick={() => {
                    setActiveTab("addresses")
                    setIsEditingAddresses(true)
                  }}
                >
                  Edit
                </button>
              </div>
              {renderAddressLines(savedBilling)}
            </div>
          </div>
        </div>
      )}

      {activeTab === "personal" && isEditingPersonal && (
        <form onSubmit={submitPersonal} className="acct-form" noValidate>
          <div className="acct-section-head">
            <h2 className="acct-section-title">Edit personal details</h2>
          </div>

          <div className="auth-row-2">
            <div className="auth-field">
              <label htmlFor="p-first">First name</label>
              <input
                id="p-first"
                type="text"
                value={personalForm.first_name}
                onChange={e =>
                  setPersonalForm({ ...personalForm, first_name: e.target.value })
                }
                required
              />
            </div>
            <div className="auth-field">
              <label htmlFor="p-last">Last name</label>
              <input
                id="p-last"
                type="text"
                value={personalForm.last_name}
                onChange={e =>
                  setPersonalForm({ ...personalForm, last_name: e.target.value })
                }
                required
              />
            </div>
          </div>

          <div className="auth-row-2">
            <div className="auth-field">
              <label htmlFor="p-email">Email address</label>
              <input
                id="p-email"
                type="email"
                value={personalForm.email}
                onChange={e =>
                  setPersonalForm({ ...personalForm, email: e.target.value })
                }
                required
              />
            </div>
            <div className="auth-field">
              <label htmlFor="p-mobile">Mobile phone</label>
              <input
                id="p-mobile"
                type="tel"
                placeholder="+213 550 00 00 00"
                value={personalForm.mobile}
                onChange={e =>
                  setPersonalForm({ ...personalForm, mobile: e.target.value })
                }
              />
            </div>
          </div>

          <div className="auth-row-2">
            <div className="auth-field">
              <label htmlFor="p-gender">Gender</label>
              <select
                id="p-gender"
                value={personalForm.gender}
                onChange={e =>
                  setPersonalForm({ ...personalForm, gender: e.target.value })
                }
              >
                <option value="">Prefer not to say</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="auth-field">
              <label htmlFor="p-dob">Date of birth</label>
              <input
                id="p-dob"
                type="date"
                value={personalForm.birthdate}
                onChange={e =>
                  setPersonalForm({ ...personalForm, birthdate: e.target.value })
                }
              />
            </div>
          </div>

          <div className="auth-field">
            <label htmlFor="p-note">Delivery preferences</label>
            <textarea
              id="p-note"
              rows={3}
              placeholder="Preferred delivery window, building entry instructions, or courier notes"
              value={personalForm.note}
              onChange={e =>
                setPersonalForm({ ...personalForm, note: e.target.value })
              }
            />
          </div>

          <div className="acct-form-divider">
            <h3 className="acct-subhead">Update password (optional)</h3>
            <p className="acct-helper">
              Leave both password fields blank to keep your current password.
            </p>
          </div>

          <div className="auth-row-2">
            <div className="auth-field">
              <label htmlFor="p-pw">New password</label>
              <div className="auth-input-wrap">
                <input
                  id="p-pw"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="At least 6 characters"
                  value={personalForm.password}
                  onChange={e =>
                    setPersonalForm({ ...personalForm, password: e.target.value })
                  }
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
            <div className="auth-field">
              <label htmlFor="p-pw2">Confirm new password</label>
              <input
                id="p-pw2"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Repeat new password"
                value={personalForm.password_verify}
                onChange={e =>
                  setPersonalForm({
                    ...personalForm,
                    password_verify: e.target.value,
                  })
                }
              />
            </div>
          </div>

          <div className="acct-form-actions">
            <button type="submit" className="button is-primary" disabled={saving}>
              {saving ? "Saving..." : "Save changes"}
            </button>
            <button
              type="button"
              className="continue-shopping-button button"
              onClick={() => {
                setIsEditingPersonal(false)
                setFormError("")
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* TAB 2: SHIPPING & BILLING ADDRESSES + SHIPPING OPTIONS */}
      {activeTab === "addresses" && (
        <div className="acct-section">
          {!isEditingAddresses ? (
            <>
              <div className="acct-section-head">
                <h2 className="acct-section-title">Saved addresses</h2>
                <button
                  type="button"
                  className="button is-primary"
                  onClick={() => {
                    setSaveMessage("")
                    setFormError("")
                    setIsEditingAddresses(true)
                  }}
                >
                  Edit addresses
                </button>
              </div>

              <div className="acct-subgrid-addresses">
                <div className="acct-address-col">
                  <h3 className="acct-subhead">Shipping address</h3>
                  {renderAddressLines(savedShipping)}
                </div>
                <div className="acct-address-col">
                  <h3 className="acct-subhead">Billing address</h3>
                  {renderAddressLines(savedBilling)}
                </div>
              </div>
            </>
          ) : (
            <form onSubmit={submitAddresses} className="acct-form" noValidate>
              <div className="acct-section-head">
                <h2 className="acct-section-title">Edit shipping address</h2>
              </div>

              <div className="auth-row-2">
                <div className="auth-field">
                  <label htmlFor="s-name">Recipient full name</label>
                  <input
                    id="s-name"
                    type="text"
                    placeholder="Full name"
                    value={shippingForm.full_name}
                    onChange={e =>
                      setShippingForm({
                        ...shippingForm,
                        full_name: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="auth-field">
                  <label htmlFor="s-phone">Delivery phone</label>
                  <input
                    id="s-phone"
                    type="tel"
                    placeholder="+213 550 00 00 00"
                    value={shippingForm.phone}
                    onChange={e =>
                      setShippingForm({ ...shippingForm, phone: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="auth-field">
                <label htmlFor="s-addr1">Street address</label>
                <input
                  id="s-addr1"
                  type="text"
                  placeholder="14 Rue Didouche Mourad"
                  value={shippingForm.address1}
                  onChange={e =>
                    setShippingForm({ ...shippingForm, address1: e.target.value })
                  }
                />
              </div>

              <div className="auth-field">
                <label htmlFor="s-addr2">Apartment, suite, floor (optional)</label>
                <input
                  id="s-addr2"
                  type="text"
                  placeholder="Building B, Floor 3"
                  value={shippingForm.address2}
                  onChange={e =>
                    setShippingForm({ ...shippingForm, address2: e.target.value })
                  }
                />
              </div>

              <div className="auth-row-3">
                <div className="auth-field">
                  <label htmlFor="s-city">City</label>
                  <input
                    id="s-city"
                    type="text"
                    placeholder="Algiers"
                    value={shippingForm.city}
                    onChange={e =>
                      setShippingForm({ ...shippingForm, city: e.target.value })
                    }
                  />
                </div>
                <div className="auth-field">
                  <label htmlFor="s-state">State / Province</label>
                  <input
                    id="s-state"
                    type="text"
                    placeholder="Algiers"
                    value={shippingForm.state}
                    onChange={e =>
                      setShippingForm({ ...shippingForm, state: e.target.value })
                    }
                  />
                </div>
                <div className="auth-field">
                  <label htmlFor="s-zip">Postal code</label>
                  <input
                    id="s-zip"
                    type="text"
                    placeholder="16000"
                    value={shippingForm.postal_code}
                    onChange={e =>
                      setShippingForm({
                        ...shippingForm,
                        postal_code: e.target.value,
                      })
                    }
                  />
                </div>
              </div>

              <div className="auth-field">
                <label htmlFor="s-country">Country</label>
                <input
                  id="s-country"
                  type="text"
                  placeholder="Algeria"
                  value={shippingForm.country}
                  onChange={e =>
                    setShippingForm({ ...shippingForm, country: e.target.value })
                  }
                />
              </div>

              <div className="acct-checkbox-row">
                <input
                  id="same-billing"
                  type="checkbox"
                  checked={sameAsShipping}
                  onChange={e => setSameAsShipping(e.target.checked)}
                />
                <label htmlFor="same-billing">
                  Use the same address for billing
                </label>
              </div>

              {!sameAsShipping && (
                <>
                  <div className="acct-form-divider">
                    <h3 className="acct-subhead">Billing address</h3>
                  </div>

                  <div className="auth-field">
                    <label htmlFor="b-addr1">Street address</label>
                    <input
                      id="b-addr1"
                      type="text"
                      value={billingForm.address1}
                      onChange={e =>
                        setBillingForm({
                          ...billingForm,
                          address1: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="auth-row-3">
                    <div className="auth-field">
                      <label htmlFor="b-city">City</label>
                      <input
                        id="b-city"
                        type="text"
                        value={billingForm.city}
                        onChange={e =>
                          setBillingForm({ ...billingForm, city: e.target.value })
                        }
                      />
                    </div>
                    <div className="auth-field">
                      <label htmlFor="b-state">State / Province</label>
                      <input
                        id="b-state"
                        type="text"
                        value={billingForm.state}
                        onChange={e =>
                          setBillingForm({ ...billingForm, state: e.target.value })
                        }
                      />
                    </div>
                    <div className="auth-field">
                      <label htmlFor="b-zip">Postal code</label>
                      <input
                        id="b-zip"
                        type="text"
                        value={billingForm.postal_code}
                        onChange={e =>
                          setBillingForm({
                            ...billingForm,
                            postal_code: e.target.value,
                          })
                        }
                      />
                    </div>
                  </div>
                  <div className="auth-field">
                    <label htmlFor="b-country">Country</label>
                    <input
                      id="b-country"
                      type="text"
                      value={billingForm.country}
                      onChange={e =>
                        setBillingForm({ ...billingForm, country: e.target.value })
                      }
                    />
                  </div>
                </>
              )}

              <div className="acct-form-actions">
                <button
                  type="submit"
                  className="button is-primary"
                  disabled={saving}
                >
                  {saving ? "Saving..." : "Save addresses"}
                </button>
                <button
                  type="button"
                  className="continue-shopping-button button"
                  onClick={() => {
                    setIsEditingAddresses(false)
                    setFormError("")
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {shippingMethods.length > 0 && (
            <div className="acct-shipping-section">
              <h3 className="acct-section-title">Available shipping options</h3>
              <p className="acct-helper">
                Choose any of these dispatch tiers during checkout.
              </p>
              <div className="acct-shipping-list">
                {shippingMethods.map(method => (
                  <div key={method.id} className="acct-shipping-row">
                    <div>
                      <div className="acct-shipping-name">{method.name}</div>
                      {method.description && (
                        <div className="acct-shipping-desc">
                          {method.description}
                        </div>
                      )}
                    </div>
                    <div className="acct-shipping-price">
                      {Number(method.price) > 0
                        ? formatMoney(method.price)
                        : "Complimentary"}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: ORDER HISTORY */}
      {activeTab === "orders" && (
        <div className="acct-section">
          <div className="acct-section-head">
            <h2 className="acct-section-title">Order history</h2>
          </div>

          {orders.length === 0 ? (
            <div className="acct-empty-orders">
              <p>You have not placed any orders yet.</p>
              <Link to="/" className="button is-primary">
                Browse collection
              </Link>
            </div>
          ) : (
            <div className="acct-orders-list">
              {orders.map(order => (
                <div key={order.id} className="acct-order-block">
                  <div className="acct-order-head">
                    <div>
                      <span className="acct-order-num">
                        Order #{order.number}
                      </span>
                      <span className="acct-order-date">
                        {formatDisplayDate(order.date_placed || order.date_created)}
                      </span>
                    </div>
                    <div className="acct-order-total">
                      {formatMoney(order.grand_total)}
                    </div>
                  </div>

                  <div className="acct-order-items">
                    {(order.items || []).map(item => (
                      <div key={item.id} className="acct-order-item">
                        <div className="acct-order-item-info">
                          {item.product_image &&
                            item.product_image[0]?.url && (
                              <img
                                src={item.product_image[0].url}
                                alt={item.name}
                                className="acct-order-thumb"
                              />
                            )}
                          <div>
                            <div className="acct-order-item-name">
                              {item.name}
                            </div>
                            <div className="acct-order-item-meta">
                              Qty {item.quantity} at {formatMoney(item.price)}
                            </div>
                          </div>
                        </div>
                        <div className="acct-order-item-price">
                          {formatMoney(item.price_total)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default Account
