import React, { useEffect, useState } from "react"
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { Address, resolveImageUrl } from "../services/api"
import {
  clearAuthMessages,
  loginCustomer,
  logoutCustomer,
  registerCustomer,
  updateCustomerProfile,
} from "../store/authSlice"
import { useAppDispatch, useAppSelector } from "../store/hooks"
import { colors, formatDate, formatMoney } from "../theme"

const normalizeAddr = (a?: Address | null): Address => ({
  full_name: a?.full_name || "",
  address1: a?.address1 || "",
  address2: a?.address2 || "",
  city: a?.city || "",
  state: a?.state || "",
  postal_code: a?.postal_code || "",
  country: a?.country || "",
  phone: a?.phone || "",
})

const hasAddr = (a: Address) =>
  Boolean(a.address1 || a.city || a.postal_code || a.country)

const GENDERS = [
  { value: "", label: "Not specified" },
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "other", label: "Other" },
]

export const AccountScreen: React.FC<{ navigation: any }> = ({
  navigation,
}) => {
  const insets = useSafeAreaInsets()
  const dispatch = useAppDispatch()
  const {
    authenticated,
    customer,
    orders,
    loading,
    saving,
    error,
    registerSuccess,
    saveMessage,
  } = useAppSelector(s => s.auth)
  const { shippingMethods } = useAppSelector(s => s.cart)

  // Auth mode (customer-only: Sign in | Create account)
  const [authMode, setAuthMode] = useState<"login" | "register">("login")
  const [showPw, setShowPw] = useState(false)
  const [loginEmail, setLoginEmail] = useState("")
  const [loginPassword, setLoginPassword] = useState("")
  const [regFirst, setRegFirst] = useState("")
  const [regLast, setRegLast] = useState("")
  const [regEmail, setRegEmail] = useState("")
  const [regMobile, setRegMobile] = useState("")
  const [regPassword, setRegPassword] = useState("")
  const [regPassword2, setRegPassword2] = useState("")
  const [localErr, setLocalErr] = useState("")

  // Account portal tabs
  const [tab, setTab] = useState<"personal" | "addresses" | "orders">(
    "personal"
  )
  const [editingPersonal, setEditingPersonal] = useState(false)
  const [editingAddresses, setEditingAddresses] = useState(false)
  const [sameAsShipping, setSameAsShipping] = useState(true)

  const addresses = Array.isArray(customer?.addresses)
    ? customer!.addresses!
    : []
  const savedBilling = normalizeAddr(addresses[0])
  const savedShipping = normalizeAddr(addresses[1] || addresses[0])

  const [pForm, setPForm] = useState({
    first_name: "",
    last_name: "",
    email: "",
    mobile: "",
    gender: "",
    birthdate: "",
    note: "",
    password: "",
    password_verify: "",
  })
  const [sForm, setSForm] = useState<Address>(savedShipping)
  const [bForm, setBForm] = useState<Address>(savedBilling)

  useEffect(() => {
    if (customer) {
      const dob = customer.birthdate
        ? new Date(customer.birthdate).toISOString().slice(0, 10)
        : ""
      setPForm({
        first_name: customer.first_name || "",
        last_name: customer.last_name || "",
        email: customer.email || "",
        mobile: customer.mobile || "",
        gender: customer.gender || "",
        birthdate: dob,
        note: customer.note || "",
        password: "",
        password_verify: "",
      })
      setBForm(normalizeAddr(addresses[0]))
      setSForm(normalizeAddr(addresses[1] || addresses[0]))
    }
  }, [customer])

  const handleLogin = () => {
    setLocalErr("")
    dispatch(clearAuthMessages())
    if (!loginEmail.trim() || !loginPassword) {
      setLocalErr("Enter both email address and password.")
      return
    }
    dispatch(loginCustomer({ email: loginEmail, password: loginPassword }))
  }

  const handleRegister = () => {
    setLocalErr("")
    dispatch(clearAuthMessages())
    if (!regFirst.trim() || !regLast.trim() || !regEmail.trim()) {
      setLocalErr("First name, last name, and email are required.")
      return
    }
    if (regPassword.length < 6) {
      setLocalErr("Password must contain at least 6 characters.")
      return
    }
    if (regPassword !== regPassword2) {
      setLocalErr("Password confirmation does not match.")
      return
    }
    dispatch(
      registerCustomer({
        first_name: regFirst.trim(),
        last_name: regLast.trim(),
        email: regEmail.trim(),
        mobile: regMobile.trim(),
        password: regPassword,
      })
    )
  }

  const handleSavePersonal = async () => {
    setLocalErr("")
    if (!pForm.first_name.trim() || !pForm.last_name.trim() || !pForm.email.trim()) {
      setLocalErr("First name, last name, and email are required.")
      return
    }
    if (pForm.password) {
      if (pForm.password.length < 6) {
        setLocalErr("New password must contain at least 6 characters.")
        return
      }
      if (pForm.password !== pForm.password_verify) {
        setLocalErr("Password confirmation does not match.")
        return
      }
    }
    try {
      await dispatch(
        updateCustomerProfile({
          ...pForm,
          shipping_address: savedShipping,
          billing_address: savedBilling,
        })
      ).unwrap()
      setEditingPersonal(false)
    } catch {}
  }

  const handleSaveAddresses = async () => {
    setLocalErr("")
    const finalBilling = sameAsShipping ? { ...sForm } : bForm
    try {
      await dispatch(
        updateCustomerProfile({
          ...pForm,
          password: "",
          shipping_address: sForm,
          billing_address: finalBilling,
        })
      ).unwrap()
      setEditingAddresses(false)
    } catch {}
  }

  // =========================================================================
  // SIGNED OUT: Customer Sign In / Create Account
  // =========================================================================
  if (!authenticated || !customer) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <Text style={styles.brandWordmark}>AURA</Text>
        </View>

        <ScrollView
          contentContainerStyle={styles.authScroll}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.authTabs}>
            <TouchableOpacity
              style={[styles.authTab, authMode === "login" && styles.authTabActive]}
              onPress={() => {
                setAuthMode("login")
                setLocalErr("")
                dispatch(clearAuthMessages())
              }}
            >
              <Text
                style={[
                  styles.authTabText,
                  authMode === "login" && styles.authTabTextActive,
                ]}
              >
                SIGN IN
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.authTab,
                authMode === "register" && styles.authTabActive,
              ]}
              onPress={() => {
                setAuthMode("register")
                setLocalErr("")
                dispatch(clearAuthMessages())
              }}
            >
              <Text
                style={[
                  styles.authTabText,
                  authMode === "register" && styles.authTabTextActive,
                ]}
              >
                CREATE ACCOUNT
              </Text>
            </TouchableOpacity>
          </View>

          {localErr || error ? (
            <View style={styles.alertError}>
              <Text style={styles.alertErrorText}>{localErr || error}</Text>
            </View>
          ) : null}

          {registerSuccess && authMode === "register" ? (
            <View>
              <View style={styles.alertSuccess}>
                <Text style={styles.alertSuccessText}>
                  Your account has been created. Sign in with your email and
                  password to open your personal profile.
                </Text>
              </View>
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={() => {
                  setLoginEmail(regEmail)
                  setAuthMode("login")
                  dispatch(clearAuthMessages())
                }}
              >
                <Text style={styles.primaryBtnText}>SIGN IN TO ACCOUNT</Text>
              </TouchableOpacity>
            </View>
          ) : authMode === "login" ? (
            <View>
              <Text style={styles.authHeading}>Sign in to your account</Text>
              <Text style={styles.authSub}>
                Access your personal details, saved delivery addresses, and
                order history.
              </Text>

              <View style={styles.field}>
                <Text style={styles.label}>Email address</Text>
                <TextInput
                  style={styles.input}
                  value={loginEmail}
                  onChangeText={setLoginEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  placeholder="name@example.com"
                />
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Password</Text>
                <View style={styles.pwWrap}>
                  <TextInput
                    style={[styles.input, { paddingRight: 60 }]}
                    value={loginPassword}
                    onChangeText={setLoginPassword}
                    secureTextEntry={!showPw}
                    placeholder="Enter your password"
                  />
                  <TouchableOpacity
                    style={styles.pwToggle}
                    onPress={() => setShowPw(v => !v)}
                  >
                    <Text style={styles.pwToggleText}>
                      {showPw ? "HIDE" : "SHOW"}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              <TouchableOpacity
                style={styles.primaryBtn}
                disabled={loading}
                onPress={handleLogin}
              >
                {loading ? (
                  <ActivityIndicator color={colors.white} />
                ) : (
                  <Text style={styles.primaryBtnText}>SIGN IN</Text>
                )}
              </TouchableOpacity>
            </View>
          ) : (
            <View>
              <Text style={styles.authHeading}>Create an account</Text>
              <Text style={styles.authSub}>
                Register directly with your email to manage orders and profile
                settings.
              </Text>

              <View style={styles.row2}>
                <View style={styles.fieldHalf}>
                  <Text style={styles.label}>First name</Text>
                  <TextInput
                    style={styles.input}
                    value={regFirst}
                    onChangeText={setRegFirst}
                    placeholder="Mohamed"
                  />
                </View>
                <View style={styles.fieldHalf}>
                  <Text style={styles.label}>Last name</Text>
                  <TextInput
                    style={styles.input}
                    value={regLast}
                    onChangeText={setRegLast}
                    placeholder="Benzina"
                  />
                </View>
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Email address</Text>
                <TextInput
                  style={styles.input}
                  value={regEmail}
                  onChangeText={setRegEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  placeholder="name@example.com"
                />
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Mobile phone (optional)</Text>
                <TextInput
                  style={styles.input}
                  value={regMobile}
                  onChangeText={setRegMobile}
                  keyboardType="phone-pad"
                  placeholder="+213 550 00 00 00"
                />
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Password</Text>
                <View style={styles.pwWrap}>
                  <TextInput
                    style={[styles.input, { paddingRight: 60 }]}
                    value={regPassword}
                    onChangeText={setRegPassword}
                    secureTextEntry={!showPw}
                    placeholder="At least 6 characters"
                  />
                  <TouchableOpacity
                    style={styles.pwToggle}
                    onPress={() => setShowPw(v => !v)}
                  >
                    <Text style={styles.pwToggleText}>
                      {showPw ? "HIDE" : "SHOW"}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Confirm password</Text>
                <TextInput
                  style={styles.input}
                  value={regPassword2}
                  onChangeText={setRegPassword2}
                  secureTextEntry={!showPw}
                  placeholder="Repeat your password"
                />
              </View>

              <TouchableOpacity
                style={styles.primaryBtn}
                disabled={loading}
                onPress={handleRegister}
              >
                {loading ? (
                  <ActivityIndicator color={colors.white} />
                ) : (
                  <Text style={styles.primaryBtnText}>CREATE ACCOUNT</Text>
                )}
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </View>
    )
  }

  // =========================================================================
  // SIGNED IN: Editorial Account & Personal Info Portal
  // =========================================================================
  const fullName =
    customer.full_name ||
    `${customer.first_name || ""} ${customer.last_name || ""}`.trim()

  const renderAddr = (addr: Address) => {
    if (!hasAddr(addr)) {
      return <Text style={styles.mutedCopy}>No address saved yet.</Text>
    }
    return (
      <View style={styles.addrLines}>
        {addr.full_name ? (
          <Text style={styles.addrStrong}>{addr.full_name}</Text>
        ) : null}
        {addr.address1 ? <Text style={styles.addrLine}>{addr.address1}</Text> : null}
        {addr.address2 ? <Text style={styles.addrLine}>{addr.address2}</Text> : null}
        <Text style={styles.addrLine}>
          {[addr.city, addr.state, addr.postal_code].filter(Boolean).join(", ")}
        </Text>
        {addr.country ? <Text style={styles.addrLine}>{addr.country}</Text> : null}
        {addr.phone ? <Text style={styles.addrPhone}>{addr.phone}</Text> : null}
      </View>
    )
  }

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.acctHeader}>
        <View style={{ flex: 1 }}>
          <Text style={styles.acctName}>{fullName}</Text>
          <Text style={styles.acctMeta}>{customer.email}</Text>
        </View>
        <TouchableOpacity onPress={() => dispatch(logoutCustomer())}>
          <Text style={styles.signOutText}>SIGN OUT</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.portalTabs}>
        {(
          [
            ["personal", "Personal info"],
            ["addresses", "Shipping"],
            ["orders", `Orders (${orders.length})`],
          ] as const
        ).map(([id, label]) => (
          <TouchableOpacity
            key={id}
            style={[styles.portalTab, tab === id && styles.portalTabActive]}
            onPress={() => {
              setTab(id)
              setLocalErr("")
              dispatch(clearAuthMessages())
            }}
          >
            <Text
              style={[
                styles.portalTabText,
                tab === id && styles.portalTabTextActive,
              ]}
            >
              {label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        contentContainerStyle={styles.portalScroll}
        showsVerticalScrollIndicator={false}
      >
        {saveMessage ? (
          <View style={styles.alertSuccess}>
            <Text style={styles.alertSuccessText}>{saveMessage}</Text>
          </View>
        ) : null}
        {localErr || error ? (
          <View style={styles.alertError}>
            <Text style={styles.alertErrorText}>{localErr || error}</Text>
          </View>
        ) : null}

        {/* TAB 1: PERSONAL INFO */}
        {tab === "personal" && !editingPersonal && (
          <View>
            <View style={styles.sectionHead}>
              <Text style={styles.sectionTitle}>Personal details</Text>
              <TouchableOpacity
                style={styles.smallDarkBtn}
                onPress={() => {
                  dispatch(clearAuthMessages())
                  setEditingPersonal(true)
                }}
              >
                <Text style={styles.smallDarkBtnText}>EDIT PROFILE</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.specList}>
              {[
                ["First name", customer.first_name || "Not provided"],
                ["Last name", customer.last_name || "Not provided"],
                ["Email address", customer.email || "Not provided"],
                ["Mobile phone", customer.mobile || "Not provided"],
                [
                  "Gender",
                  GENDERS.find(g => g.value === (customer.gender || ""))
                    ?.label ||
                    customer.gender ||
                    "Not specified",
                ],
                ["Date of birth", formatDate(customer.birthdate)],
                [
                  "Delivery preferences",
                  customer.note || "No delivery preferences recorded yet.",
                ],
                ["Member since", formatDate(customer.date_created)],
              ].map(([k, v]) => (
                <View key={k} style={styles.specItem}>
                  <Text style={styles.specLabel}>{k}</Text>
                  <Text style={styles.specValue}>{v}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {tab === "personal" && editingPersonal && (
          <View>
            <Text style={[styles.sectionTitle, { marginBottom: 16 }]}>
              Edit personal details
            </Text>

            <View style={styles.row2}>
              <View style={styles.fieldHalf}>
                <Text style={styles.label}>First name</Text>
                <TextInput
                  style={styles.input}
                  value={pForm.first_name}
                  onChangeText={v => setPForm({ ...pForm, first_name: v })}
                />
              </View>
              <View style={styles.fieldHalf}>
                <Text style={styles.label}>Last name</Text>
                <TextInput
                  style={styles.input}
                  value={pForm.last_name}
                  onChangeText={v => setPForm({ ...pForm, last_name: v })}
                />
              </View>
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Email address</Text>
              <TextInput
                style={styles.input}
                value={pForm.email}
                onChangeText={v => setPForm({ ...pForm, email: v })}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Mobile phone</Text>
              <TextInput
                style={styles.input}
                value={pForm.mobile}
                onChangeText={v => setPForm({ ...pForm, mobile: v })}
                keyboardType="phone-pad"
                placeholder="+213 550 00 00 00"
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Gender</Text>
              <View style={styles.genderRow}>
                {GENDERS.map(g => {
                  const active = pForm.gender === g.value
                  return (
                    <TouchableOpacity
                      key={g.value || "none"}
                      style={[
                        styles.genderOpt,
                        active && styles.genderOptActive,
                      ]}
                      onPress={() => setPForm({ ...pForm, gender: g.value })}
                    >
                      <Text
                        style={[
                          styles.genderText,
                          active && styles.genderTextActive,
                        ]}
                      >
                        {g.label}
                      </Text>
                    </TouchableOpacity>
                  )
                })}
              </View>
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Date of birth (YYYY-MM-DD)</Text>
              <TextInput
                style={styles.input}
                value={pForm.birthdate}
                onChangeText={v => setPForm({ ...pForm, birthdate: v })}
                placeholder="1998-05-14"
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Delivery preferences</Text>
              <TextInput
                style={[styles.input, { minHeight: 74, textAlignVertical: "top" }]}
                multiline
                value={pForm.note}
                onChangeText={v => setPForm({ ...pForm, note: v })}
                placeholder="Preferred delivery window or courier instructions"
              />
            </View>

            <View style={styles.dividerBlock}>
              <Text style={styles.subHeading}>Update password (optional)</Text>
              <Text style={styles.mutedCopy}>
                Leave blank to keep your current password.
              </Text>
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>New password</Text>
              <TextInput
                style={styles.input}
                secureTextEntry={!showPw}
                value={pForm.password}
                onChangeText={v => setPForm({ ...pForm, password: v })}
                placeholder="At least 6 characters"
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Confirm new password</Text>
              <TextInput
                style={styles.input}
                secureTextEntry={!showPw}
                value={pForm.password_verify}
                onChangeText={v => setPForm({ ...pForm, password_verify: v })}
                placeholder="Repeat new password"
              />
            </View>

            <View style={styles.btnRow}>
              <TouchableOpacity
                style={[styles.primaryBtn, { flex: 1 }]}
                disabled={saving}
                onPress={handleSavePersonal}
              >
                <Text style={styles.primaryBtnText}>
                  {saving ? "SAVING..." : "SAVE CHANGES"}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.outlineBtn}
                onPress={() => setEditingPersonal(false)}
              >
                <Text style={styles.outlineBtnText}>CANCEL</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* TAB 2: SHIPPING & ADDRESSES */}
        {tab === "addresses" && (
          <View>
            {!editingAddresses ? (
              <>
                <View style={styles.sectionHead}>
                  <Text style={styles.sectionTitle}>Saved addresses</Text>
                  <TouchableOpacity
                    style={styles.smallDarkBtn}
                    onPress={() => setEditingAddresses(true)}
                  >
                    <Text style={styles.smallDarkBtnText}>EDIT ADDRESSES</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.addrBlock}>
                  <Text style={styles.subHeading}>Shipping address</Text>
                  {renderAddr(savedShipping)}
                </View>

                <View style={styles.addrBlock}>
                  <Text style={styles.subHeading}>Billing address</Text>
                  {renderAddr(savedBilling)}
                </View>
              </>
            ) : (
              <View>
                <Text style={[styles.sectionTitle, { marginBottom: 14 }]}>
                  Edit shipping address
                </Text>
                <View style={styles.field}>
                  <Text style={styles.label}>Recipient full name</Text>
                  <TextInput
                    style={styles.input}
                    value={sForm.full_name}
                    onChangeText={v => setSForm({ ...sForm, full_name: v })}
                  />
                </View>
                <View style={styles.field}>
                  <Text style={styles.label}>Street address</Text>
                  <TextInput
                    style={styles.input}
                    value={sForm.address1}
                    onChangeText={v => setSForm({ ...sForm, address1: v })}
                    placeholder="14 Rue Didouche Mourad"
                  />
                </View>
                <View style={styles.row2}>
                  <View style={styles.fieldHalf}>
                    <Text style={styles.label}>City</Text>
                    <TextInput
                      style={styles.input}
                      value={sForm.city}
                      onChangeText={v => setSForm({ ...sForm, city: v })}
                    />
                  </View>
                  <View style={styles.fieldHalf}>
                    <Text style={styles.label}>Postal code</Text>
                    <TextInput
                      style={styles.input}
                      value={sForm.postal_code}
                      onChangeText={v => setSForm({ ...sForm, postal_code: v })}
                    />
                  </View>
                </View>
                <View style={styles.row2}>
                  <View style={styles.fieldHalf}>
                    <Text style={styles.label}>Country</Text>
                    <TextInput
                      style={styles.input}
                      value={sForm.country}
                      onChangeText={v => setSForm({ ...sForm, country: v })}
                    />
                  </View>
                  <View style={styles.fieldHalf}>
                    <Text style={styles.label}>Phone</Text>
                    <TextInput
                      style={styles.input}
                      value={sForm.phone}
                      onChangeText={v => setSForm({ ...sForm, phone: v })}
                    />
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.checkRow}
                  onPress={() => setSameAsShipping(v => !v)}
                >
                  <View
                    style={[
                      styles.checkbox,
                      sameAsShipping && styles.checkboxChecked,
                    ]}
                  />
                  <Text style={styles.checkLabel}>
                    Use the same address for billing
                  </Text>
                </TouchableOpacity>

                {!sameAsShipping && (
                  <View style={{ marginTop: 10 }}>
                    <Text style={styles.subHeading}>Billing address</Text>
                    <View style={styles.field}>
                      <Text style={styles.label}>Street address</Text>
                      <TextInput
                        style={styles.input}
                        value={bForm.address1}
                        onChangeText={v => setBForm({ ...bForm, address1: v })}
                      />
                    </View>
                    <View style={styles.row2}>
                      <View style={styles.fieldHalf}>
                        <Text style={styles.label}>City</Text>
                        <TextInput
                          style={styles.input}
                          value={bForm.city}
                          onChangeText={v => setBForm({ ...bForm, city: v })}
                        />
                      </View>
                      <View style={styles.fieldHalf}>
                        <Text style={styles.label}>Postal code</Text>
                        <TextInput
                          style={styles.input}
                          value={bForm.postal_code}
                          onChangeText={v =>
                            setBForm({ ...bForm, postal_code: v })
                          }
                        />
                      </View>
                    </View>
                  </View>
                )}

                <View style={styles.btnRow}>
                  <TouchableOpacity
                    style={[styles.primaryBtn, { flex: 1 }]}
                    disabled={saving}
                    onPress={handleSaveAddresses}
                  >
                    <Text style={styles.primaryBtnText}>
                      {saving ? "SAVING..." : "SAVE ADDRESSES"}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.outlineBtn}
                    onPress={() => setEditingAddresses(false)}
                  >
                    <Text style={styles.outlineBtnText}>CANCEL</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* Available Shipping Options Directory */}
            {shippingMethods.length > 0 && (
              <View style={styles.shippingDir}>
                <Text style={styles.sectionTitle}>
                  Available shipping options
                </Text>
                <Text style={[styles.mutedCopy, { marginBottom: 12 }]}>
                  Select any of these dispatch tiers during checkout.
                </Text>
                <View style={styles.specList}>
                  {shippingMethods.map(m => (
                    <View key={m.id} style={styles.shipRow}>
                      <View style={{ flex: 1, paddingRight: 12 }}>
                        <Text style={styles.shipName}>{m.name}</Text>
                        {m.description ? (
                          <Text style={styles.shipDesc}>{m.description}</Text>
                        ) : null}
                      </View>
                      <Text style={styles.shipPrice}>
                        {Number(m.price) > 0
                          ? formatMoney(m.price)
                          : "Complimentary"}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            )}
          </View>
        )}

        {/* TAB 3: ORDER HISTORY */}
        {tab === "orders" && (
          <View>
            <Text style={[styles.sectionTitle, { marginBottom: 14 }]}>
              Order history
            </Text>
            {orders.length === 0 ? (
              <View style={styles.emptyOrders}>
                <Text style={[styles.mutedCopy, { marginBottom: 16 }]}>
                  You have not placed any orders yet.
                </Text>
                <TouchableOpacity
                  style={styles.primaryBtn}
                  onPress={() => navigation.navigate("Shop")}
                >
                  <Text style={styles.primaryBtnText}>BROWSE COLLECTION</Text>
                </TouchableOpacity>
              </View>
            ) : (
              orders.map(order => (
                <View key={order.id} style={styles.orderBox}>
                  <View style={styles.orderHead}>
                    <View>
                      <Text style={styles.orderNum}>Order #{order.number}</Text>
                      <Text style={styles.orderDate}>
                        {formatDate(order.date_placed || order.date_created)}
                      </Text>
                    </View>
                    <Text style={styles.orderTotal}>
                      {formatMoney(order.grand_total)}
                    </Text>
                  </View>
                  {(order.items || []).map(item => {
                    const img = resolveImageUrl(
                      item.product_image?.[0]?.url || item.image_url,
                      180
                    )
                    return (
                      <View key={item.id} style={styles.orderItemRow}>
                        {img ? (
                          <Image
                            source={{ uri: img }}
                            style={styles.orderThumb}
                            resizeMode="cover"
                          />
                        ) : null}
                        <View style={{ flex: 1 }}>
                          <Text style={styles.orderItemName}>{item.name}</Text>
                          <Text style={styles.orderItemMeta}>
                            Qty {item.quantity} at {formatMoney(item.price)}
                          </Text>
                        </View>
                        <Text style={styles.orderItemPrice}>
                          {formatMoney(item.price_total)}
                        </Text>
                      </View>
                    )
                  })}
                </View>
              ))
            )}
          </View>
        )}
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    height: 54,
    paddingHorizontal: 18,
    justifyContent: "center",
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  brandWordmark: {
    fontSize: 17,
    fontWeight: "600",
    letterSpacing: 4.5,
    color: colors.ink,
  },
  authScroll: {
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 120,
  },
  authTabs: {
    flexDirection: "row",
    gap: 24,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
    marginBottom: 24,
  },
  authTab: {
    paddingBottom: 12,
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
  },
  authTabActive: {
    borderBottomColor: colors.ink,
  },
  authTabText: {
    fontSize: 11,
    fontWeight: "600",
    letterSpacing: 1,
    color: colors.inkMuted,
  },
  authTabTextActive: {
    color: colors.ink,
  },
  authHeading: {
    fontSize: 23,
    fontWeight: "500",
    letterSpacing: -0.5,
    color: colors.ink,
    marginBottom: 6,
  },
  authSub: {
    fontSize: 14,
    color: colors.inkMuted,
    lineHeight: 20,
    marginBottom: 22,
  },
  alertError: {
    backgroundColor: colors.dangerBg,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    padding: 12,
    marginBottom: 16,
  },
  alertErrorText: {
    color: "#991b1b",
    fontSize: 13,
  },
  alertSuccess: {
    backgroundColor: colors.surfacePhoto,
    borderWidth: 1,
    borderColor: colors.ink,
    padding: 12,
    marginBottom: 16,
  },
  alertSuccessText: {
    color: colors.ink,
    fontSize: 13,
    lineHeight: 19,
  },
  row2: {
    flexDirection: "row",
    gap: 12,
  },
  fieldHalf: {
    flex: 1,
    marginBottom: 14,
  },
  field: {
    marginBottom: 14,
  },
  label: {
    fontSize: 12,
    fontWeight: "500",
    color: colors.ink,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: colors.white,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    color: colors.ink,
  },
  pwWrap: {
    position: "relative",
  },
  pwToggle: {
    position: "absolute",
    right: 12,
    top: 0,
    bottom: 0,
    justifyContent: "center",
  },
  pwToggleText: {
    fontSize: 11,
    fontWeight: "600",
    letterSpacing: 0.7,
    color: colors.inkMuted,
  },
  primaryBtn: {
    backgroundColor: colors.ink,
    paddingVertical: 14,
    paddingHorizontal: 20,
    alignItems: "center",
    marginTop: 6,
  },
  primaryBtnText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 1.1,
  },
  outlineBtn: {
    borderWidth: 1,
    borderColor: colors.ink,
    paddingVertical: 14,
    paddingHorizontal: 18,
    alignItems: "center",
    marginTop: 6,
  },
  outlineBtnText: {
    color: colors.ink,
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 1.1,
  },
  acctHeader: {
    paddingHorizontal: 18,
    paddingVertical: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  acctName: {
    fontSize: 21,
    fontWeight: "500",
    letterSpacing: -0.4,
    color: colors.ink,
  },
  acctMeta: {
    fontSize: 12,
    color: colors.inkMuted,
    marginTop: 2,
  },
  signOutText: {
    fontSize: 11,
    fontWeight: "600",
    letterSpacing: 1,
    color: colors.inkMuted,
    textDecorationLine: "underline",
  },
  portalTabs: {
    flexDirection: "row",
    paddingHorizontal: 18,
    gap: 22,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  portalTab: {
    paddingVertical: 13,
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
  },
  portalTabActive: {
    borderBottomColor: colors.ink,
  },
  portalTabText: {
    fontSize: 11,
    fontWeight: "600",
    letterSpacing: 0.9,
    textTransform: "uppercase",
    color: colors.inkMuted,
  },
  portalTabTextActive: {
    color: colors.ink,
  },
  portalScroll: {
    paddingHorizontal: 18,
    paddingTop: 20,
    paddingBottom: 120,
  },
  sectionHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "500",
    color: colors.ink,
  },
  smallDarkBtn: {
    backgroundColor: colors.ink,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  smallDarkBtnText: {
    color: colors.white,
    fontSize: 10,
    fontWeight: "600",
    letterSpacing: 0.9,
  },
  specList: {
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  specItem: {
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  specLabel: {
    fontSize: 11,
    fontWeight: "500",
    letterSpacing: 0.8,
    textTransform: "uppercase",
    color: colors.inkSubtle,
    marginBottom: 4,
  },
  specValue: {
    fontSize: 14,
    color: colors.ink,
    lineHeight: 20,
  },
  genderRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  genderOpt: {
    borderWidth: 1,
    borderColor: colors.lineStrong,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  genderOptActive: {
    borderColor: colors.ink,
    backgroundColor: colors.ink,
  },
  genderText: {
    fontSize: 12,
    color: colors.ink,
  },
  genderTextActive: {
    color: colors.white,
  },
  dividerBlock: {
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    marginBottom: 12,
  },
  subHeading: {
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 0.8,
    textTransform: "uppercase",
    color: colors.ink,
    marginBottom: 6,
  },
  mutedCopy: {
    fontSize: 13,
    color: colors.inkMuted,
  },
  btnRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 10,
  },
  addrBlock: {
    borderTopWidth: 1,
    borderTopColor: colors.ink,
    paddingTop: 14,
    marginBottom: 22,
  },
  addrLines: {
    gap: 3,
  },
  addrStrong: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.ink,
  },
  addrLine: {
    fontSize: 14,
    color: colors.inkBody,
  },
  addrPhone: {
    fontSize: 13,
    color: colors.inkMuted,
    marginTop: 4,
  },
  checkRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginVertical: 10,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderWidth: 1.5,
    borderColor: colors.ink,
  },
  checkboxChecked: {
    backgroundColor: colors.ink,
  },
  checkLabel: {
    fontSize: 13,
    color: colors.ink,
  },
  shippingDir: {
    marginTop: 16,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  shipRow: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  shipName: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.ink,
  },
  shipDesc: {
    fontSize: 12,
    color: colors.inkMuted,
    marginTop: 3,
  },
  shipPrice: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.ink,
  },
  emptyOrders: {
    borderWidth: 1,
    borderColor: colors.line,
    padding: 28,
    alignItems: "center",
  },
  orderBox: {
    borderWidth: 1,
    borderColor: colors.line,
    marginBottom: 16,
  },
  orderHead: {
    backgroundColor: colors.surfacePhoto,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  orderNum: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.ink,
  },
  orderDate: {
    fontSize: 12,
    color: colors.inkMuted,
    marginTop: 2,
  },
  orderTotal: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.ink,
  },
  orderItemRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  orderThumb: {
    width: 48,
    height: 60,
    zIndex: 1,
    backgroundColor: colors.surfacePhoto,
    borderWidth: 1,
    borderColor: colors.line,
  },
  orderItemName: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.ink,
  },
  orderItemMeta: {
    fontSize: 12,
    color: colors.inkMuted,
    marginTop: 2,
  },
  orderItemPrice: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.ink,
  },
})
