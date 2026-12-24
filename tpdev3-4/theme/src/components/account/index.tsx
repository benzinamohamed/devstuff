import Lscache from "lscache"
import React, { FC, useEffect, useState } from "react"
import { Redirect } from "react-router-dom"
import {
  adminFetch,
  clearAdminSession,
  getAdminToken,
  saveAdminSession,
} from "../../lib/adminApi"
import Account from "./account"

interface Props {
  customerData
  changecustomerProperties
  state
  history
  updateCart
}

const AccountForm: FC<Props> = props => {
  const { customerData, changecustomerProperties, state, history, updateCart } =
    props

  const {
    settings,
    cart,
    customerProperties,
    initialValues,
    cartlayerBtnInitialized,
  } = state

  const [adminProfileData, setAdminProfileData] = useState<any>(null)
  const [adminChecked, setAdminChecked] = useState(false)

  Lscache.flushExpired()
  const authToken = Lscache.get("auth_data")
  const adminToken = typeof window !== "undefined" ? getAdminToken() : null
  const isAdminMode = !authToken && Boolean(adminToken)

  useEffect(() => {
    if (
      authToken &&
      (!customerProperties || !customerProperties.customer_settings)
    ) {
      customerData({ token: authToken })
    }
  }, [authToken])

  useEffect(() => {
    if (!authToken && adminToken) {
      adminFetch("/admin/profile")
        .then(({ ok, data }) => {
          if (ok && data?.customer_settings) {
            setAdminProfileData(data)
          } else {
            setAdminProfileData(null)
          }
          setAdminChecked(true)
        })
        .catch(() => {
          setAdminProfileData(null)
          setAdminChecked(true)
        })
    } else {
      setAdminChecked(true)
    }
  }, [authToken, adminToken])

  const handleCustomerSubmit = (values, onComplete) => {
    const token = Lscache.get("auth_data")
    const payload: any = {
      token,
      first_name: values.first_name,
      last_name: values.last_name,
      email: values.email,
      mobile: values.mobile,
      gender: values.gender,
      birthdate: values.birthdate,
      note: values.note,
      password: values.password || "",
      shipping_address: values.shipping_address,
      billing_address: values.billing_address,
      saved_addresses: customerProperties?.order_statuses?.total_count || 0,
      history,
    }

    changecustomerProperties(payload, result => {
      if (result && result.token) {
        Lscache.setExpiryMilliseconds(1000)
        Lscache.set("auth_data", result.token, 6000)
      }
      if (typeof onComplete === "function") {
        onComplete(result)
      }
    })

    if (values.shipping_address || values.billing_address) {
      updateCart({
        shipping_address: values.shipping_address,
        billing_address: values.billing_address,
        payment_method_id: null,
        shipping_method_id: null,
      })
    }
  }

  const handleAdminSubmit = async (values, onComplete) => {
    const { ok, data } = await adminFetch("/admin/profile", {
      method: "PUT",
      body: JSON.stringify({
        first_name: values.first_name,
        last_name: values.last_name,
        email: values.email,
        mobile: values.mobile,
        gender: values.gender,
        birthdate: values.birthdate,
        note: values.note,
        password: values.password || "",
        shipping_address: values.shipping_address,
        billing_address: values.billing_address,
      }),
    })

    if (ok && data?.customer_settings) {
      if (data.token && data.admin) {
        saveAdminSession(data.token, data.admin)
      }
      setAdminProfileData(data)
    }

    if (typeof onComplete === "function") {
      onComplete(ok ? data : null)
    }
  }

  // Admin mode when no customer session exists
  if (isAdminMode) {
    if (!adminChecked) {
      return (
        <div className="acct-shell">
          <div className="acct-loading">Loading your personal details...</div>
        </div>
      )
    }

    if (!adminProfileData || !adminProfileData.customer_settings) {
      return <Redirect to={{ pathname: "/login/admin" }} />
    }

    return (
      <Account
        cart={cart}
        settings={settings}
        customerProperties={adminProfileData}
        initialValues={initialValues}
        cartlayerBtnInitialized={cartlayerBtnInitialized}
        isAdminSession={true}
        onLogout={() => {
          clearAdminSession()
          Lscache.flush()
          history.push("/")
        }}
        onSubmit={handleAdminSubmit}
      />
    )
  }

  // Customer mode
  if (authToken === null && customerProperties === undefined) {
    Lscache.flush()
    return <Redirect to={{ pathname: "/login" }} />
  }

  const cacheTimeStamp =
    typeof window !== "undefined"
      ? localStorage.getItem("lscache-auth_data-cacheexpiration")
      : null
  if (
    cacheTimeStamp &&
    Number(cacheTimeStamp) <= Math.floor(new Date().getTime() / 1000)
  ) {
    Lscache.flush()
    return <Redirect to={{ pathname: "/login" }} />
  }

  if (!customerProperties || !customerProperties.customer_settings) {
    return (
      <div className="acct-shell">
        <div className="acct-loading">Loading your account details...</div>
      </div>
    )
  }

  return (
    <Account
      cart={cart}
      settings={settings}
      customerProperties={customerProperties}
      initialValues={initialValues}
      cartlayerBtnInitialized={cartlayerBtnInitialized}
      isAdminSession={false}
      onSubmit={handleCustomerSubmit}
    />
  )
}

export default AccountForm
