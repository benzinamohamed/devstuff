import { Feather } from "@expo/vector-icons"
import React, { useState } from "react"
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { refreshCustomerAccount } from "../store/authSlice"
import { clearLastOrder, submitCheckout } from "../store/cartSlice"
import { useAppDispatch, useAppSelector } from "../store/hooks"
import { colors, formatMoney } from "../theme"

export const CheckoutScreen: React.FC<{ navigation: any }> = ({
  navigation,
}) => {
  const insets = useSafeAreaInsets()
  const dispatch = useAppDispatch()
  const { cart, shippingMethods, paymentMethods, checkingOut, lastOrder } =
    useAppSelector(s => s.cart)
  const { customer, authenticated } = useAppSelector(s => s.auth)

  const savedAddr =
    customer?.addresses?.[1] || customer?.addresses?.[0] || ({} as any)

  const [email, setEmail] = useState(customer?.email || "")
  const [firstName, setFirstName] = useState(customer?.first_name || "")
  const [lastName, setLastName] = useState(customer?.last_name || "")
  const [mobile, setMobile] = useState(
    customer?.mobile || savedAddr.phone || ""
  )
  const [address1, setAddress1] = useState(savedAddr.address1 || "")
  const [address2, setAddress2] = useState(savedAddr.address2 || "")
  const [city, setCity] = useState(savedAddr.city || "Algiers")
  const [stateName, setStateName] = useState(savedAddr.state || "Algiers")
  const [postalCode, setPostalCode] = useState(savedAddr.postal_code || "16000")
  const [country, setCountry] = useState(savedAddr.country || "Algeria")
  const [comments, setComments] = useState(customer?.note || "")

  const [shippingId, setShippingId] = useState(shippingMethods[0]?.id || "")
  const [paymentId, setPaymentId] = useState(paymentMethods[0]?.id || "")
  const [error, setError] = useState("")

  const selectedShipping =
    shippingMethods.find(m => m.id === shippingId) || shippingMethods[0]
  const selectedPayment =
    paymentMethods.find(m => m.id === paymentId) || paymentMethods[0]

  const subtotal = Number(cart?.subtotal || 0)
  const shippingCost = Number(selectedShipping?.price || 0)
  const total = subtotal + shippingCost

  const handlePlaceOrder = async () => {
    setError("")
    if (!email.trim() || !firstName.trim() || !lastName.trim()) {
      setError("Please fill in your name and email address.")
      return
    }
    if (!mobile.trim()) {
      setError("Please enter a mobile phone number for courier delivery.")
      return
    }
    const isPickup = (selectedShipping?.name || "")
      .toLowerCase()
      .includes("pickup")
    if (!isPickup && (!address1.trim() || !city.trim())) {
      setError("Please enter your street address and city.")
      return
    }

    const fullName = `${firstName.trim()} ${lastName.trim()}`
    const addrPayload = {
      full_name: fullName,
      address1: address1.trim() || "14 Rue Didouche Mourad",
      address2: address2.trim(),
      city: city.trim() || "Algiers",
      state: stateName.trim(),
      postal_code: postalCode.trim() || "16000",
      country: country.trim() || "Algeria",
      phone: mobile.trim(),
    }

    try {
      await dispatch(
        submitCheckout({
          email: email.trim().toLowerCase(),
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          mobile: mobile.trim(),
          shipping_method_id: selectedShipping?.id || "",
          payment_method_id: selectedPayment?.id || "",
          shipping_address: addrPayload,
          billing_address: addrPayload,
          comments: comments.trim(),
        })
      ).unwrap()
      if (authenticated) {
        dispatch(refreshCustomerAccount())
      }
    } catch (e: any) {
      setError(e?.message || "Could not complete checkout.")
    }
  }

  if (lastOrder) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        <View style={styles.topBar}>
          <Text style={styles.topTitle}>Order confirmed</Text>
        </View>
        <ScrollView contentContainerStyle={styles.receiptWrap}>
          <Text style={styles.receiptHeading}>
            Thank you for your order
          </Text>
          <Text style={styles.receiptSub}>
            Order #{lastOrder.number} has been recorded and sent for dispatch.
          </Text>

          <View style={styles.receiptBox}>
            {(lastOrder.items || []).map(item => (
              <View key={item.id} style={styles.receiptItem}>
                <Text style={styles.receiptItemName}>
                  {item.name} x{item.quantity}
                </Text>
                <Text style={styles.receiptItemVal}>
                  {formatMoney(item.price_total)}
                </Text>
              </View>
            ))}
            <View style={[styles.receiptItem, styles.receiptTotalRow]}>
              <Text style={styles.receiptTotalLabel}>Total paid</Text>
              <Text style={styles.receiptTotalVal}>
                {formatMoney(lastOrder.grand_total)}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.submitBtn}
            onPress={() => {
              dispatch(clearLastOrder())
              navigation.navigate("MainTabs", { screen: "Home" })
            }}
          >
            <Text style={styles.submitBtnText}>CONTINUE SHOPPING</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    )
  }

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}
        >
          <Feather name="chevron-left" size={22} color={colors.ink} />
          <Text style={styles.backText}>Bag</Text>
        </TouchableOpacity>
        <Text style={styles.topTitle}>Checkout</Text>
        <View style={{ width: 52 }} />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 40 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {/* Contact details */}
        <Text style={styles.blockTitle}>Contact details</Text>
        <View style={styles.row2}>
          <View style={styles.fieldHalf}>
            <Text style={styles.label}>First name</Text>
            <TextInput
              style={styles.input}
              value={firstName}
              onChangeText={setFirstName}
              placeholder="Mohamed"
            />
          </View>
          <View style={styles.fieldHalf}>
            <Text style={styles.label}>Last name</Text>
            <TextInput
              style={styles.input}
              value={lastName}
              onChangeText={setLastName}
              placeholder="Benzina"
            />
          </View>
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Email address</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            placeholder="name@example.com"
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Mobile phone</Text>
          <TextInput
            style={styles.input}
            value={mobile}
            onChangeText={setMobile}
            keyboardType="phone-pad"
            placeholder="+213 550 00 00 00"
          />
        </View>

        {/* Shipping Options */}
        <Text style={[styles.blockTitle, { marginTop: 22 }]}>
          Shipping method
        </Text>
        <View style={styles.optionList}>
          {shippingMethods.map(m => {
            const selected = (selectedShipping?.id || "") === m.id
            return (
              <TouchableOpacity
                key={m.id}
                style={[styles.optionRow, selected && styles.optionRowActive]}
                onPress={() => setShippingId(m.id)}
              >
                <View style={styles.radioOuter}>
                  {selected && <View style={styles.radioInner} />}
                </View>
                <View style={styles.optionInfo}>
                  <Text style={styles.optionName}>{m.name}</Text>
                  {m.description ? (
                    <Text style={styles.optionDesc}>{m.description}</Text>
                  ) : null}
                </View>
                <Text style={styles.optionPrice}>
                  {Number(m.price) > 0 ? formatMoney(m.price) : "Free"}
                </Text>
              </TouchableOpacity>
            )
          })}
        </View>

        {/* Delivery Address */}
        <Text style={[styles.blockTitle, { marginTop: 22 }]}>
          Shipping address
        </Text>
        <View style={styles.field}>
          <Text style={styles.label}>Street address</Text>
          <TextInput
            style={styles.input}
            value={address1}
            onChangeText={setAddress1}
            placeholder="14 Rue Didouche Mourad"
          />
        </View>
        <View style={styles.field}>
          <Text style={styles.label}>Apartment, suite, floor (optional)</Text>
          <TextInput
            style={styles.input}
            value={address2}
            onChangeText={setAddress2}
            placeholder="Building B, Floor 3"
          />
        </View>
        <View style={styles.row2}>
          <View style={styles.fieldHalf}>
            <Text style={styles.label}>City</Text>
            <TextInput
              style={styles.input}
              value={city}
              onChangeText={setCity}
              placeholder="Algiers"
            />
          </View>
          <View style={styles.fieldHalf}>
            <Text style={styles.label}>Postal code</Text>
            <TextInput
              style={styles.input}
              value={postalCode}
              onChangeText={setPostalCode}
              placeholder="16000"
            />
          </View>
        </View>
        <View style={styles.row2}>
          <View style={styles.fieldHalf}>
            <Text style={styles.label}>State / Province</Text>
            <TextInput
              style={styles.input}
              value={stateName}
              onChangeText={setStateName}
            />
          </View>
          <View style={styles.fieldHalf}>
            <Text style={styles.label}>Country</Text>
            <TextInput
              style={styles.input}
              value={country}
              onChangeText={setCountry}
            />
          </View>
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Delivery notes (optional)</Text>
          <TextInput
            style={styles.input}
            value={comments}
            onChangeText={setComments}
            placeholder="Gate code or preferred delivery window"
          />
        </View>

        {/* Payment Method */}
        <Text style={[styles.blockTitle, { marginTop: 22 }]}>
          Payment method
        </Text>
        <View style={styles.optionList}>
          {paymentMethods.map(p => {
            const selected = (selectedPayment?.id || "") === p.id
            return (
              <TouchableOpacity
                key={p.id}
                style={[styles.optionRow, selected && styles.optionRowActive]}
                onPress={() => setPaymentId(p.id)}
              >
                <View style={styles.radioOuter}>
                  {selected && <View style={styles.radioInner} />}
                </View>
                <View style={styles.optionInfo}>
                  <Text style={styles.optionName}>{p.name}</Text>
                  {p.description ? (
                    <Text style={styles.optionDesc}>{p.description}</Text>
                  ) : null}
                </View>
              </TouchableOpacity>
            )
          })}
        </View>

        {/* Order Totals */}
        <View style={styles.totalsBox}>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Subtotal</Text>
            <Text style={styles.totalVal}>{formatMoney(subtotal)}</Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Shipping</Text>
            <Text style={styles.totalVal}>
              {shippingCost > 0 ? formatMoney(shippingCost) : "Complimentary"}
            </Text>
          </View>
          <View style={[styles.totalRow, styles.grandRow]}>
            <Text style={styles.grandLabel}>Total</Text>
            <Text style={styles.grandVal}>{formatMoney(total)}</Text>
          </View>
        </View>

        <TouchableOpacity
          activeOpacity={0.85}
          style={styles.submitBtn}
          disabled={checkingOut}
          onPress={handlePlaceOrder}
        >
          {checkingOut ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={styles.submitBtnText}>PLACE ORDER</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  topBar: {
    height: 52,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  backBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  backText: {
    fontSize: 13,
    color: colors.ink,
  },
  topTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.ink,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 18,
  },
  errorBox: {
    backgroundColor: colors.dangerBg,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    padding: 12,
    marginBottom: 16,
  },
  errorText: {
    color: "#991b1b",
    fontSize: 13,
  },
  blockTitle: {
    fontSize: 16,
    fontWeight: "500",
    color: colors.ink,
    marginBottom: 12,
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
  optionList: {
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  optionRowActive: {
    backgroundColor: colors.surfacePhoto,
  },
  radioOuter: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: colors.ink,
    alignItems: "center",
    justifyContent: "center",
  },
  radioInner: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.ink,
  },
  optionInfo: {
    flex: 1,
  },
  optionName: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.ink,
  },
  optionDesc: {
    fontSize: 12,
    color: colors.inkMuted,
    marginTop: 2,
  },
  optionPrice: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.ink,
  },
  totalsBox: {
    marginTop: 24,
    borderTopWidth: 1,
    borderTopColor: colors.ink,
    paddingTop: 14,
    marginBottom: 18,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 6,
  },
  totalLabel: {
    fontSize: 14,
    color: colors.inkMuted,
  },
  totalVal: {
    fontSize: 14,
    color: colors.ink,
  },
  grandRow: {
    borderTopWidth: 1,
    borderTopColor: colors.line,
    marginTop: 8,
    paddingTop: 12,
  },
  grandLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.ink,
  },
  grandVal: {
    fontSize: 17,
    fontWeight: "600",
    color: colors.ink,
  },
  submitBtn: {
    backgroundColor: colors.ink,
    paddingVertical: 15,
    alignItems: "center",
  },
  submitBtnText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 1.2,
  },
  receiptWrap: {
    padding: 20,
  },
  receiptHeading: {
    fontSize: 22,
    fontWeight: "500",
    color: colors.ink,
    marginBottom: 6,
  },
  receiptSub: {
    fontSize: 14,
    color: colors.inkMuted,
    marginBottom: 24,
  },
  receiptBox: {
    borderTopWidth: 1,
    borderTopColor: colors.ink,
    marginBottom: 28,
  },
  receiptItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  receiptItemName: {
    fontSize: 14,
    color: colors.ink,
    flex: 1,
    paddingRight: 10,
  },
  receiptItemVal: {
    fontSize: 14,
    color: colors.ink,
  },
  receiptTotalRow: {
    borderBottomColor: colors.ink,
  },
  receiptTotalLabel: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.ink,
  },
  receiptTotalVal: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.ink,
  },
})
