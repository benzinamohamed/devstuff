import React, { FC, useEffect, useState } from "react"
import { Link, NavLink, Redirect } from "react-router-dom"
import Account from "../components/account/account"
import {
  AdminCustomersPage,
  AdminOrdersPage,
  AdminProductsPage,
  AdminShippingPage,
} from "../components/admin/AdminPages"
import AdminStatistics from "../components/admin/AdminStatistics"
import {
  adminFetch,
  clearAdminSession,
  getAdminToken,
  getAdminUser,
  saveAdminSession,
} from "../lib/adminApi"

const AdminDashboardContainer: FC<any> = ({ location, history, state }) => {
  const [authorized, setAuthorized] = useState<boolean | null>(null)
  const [stats, setStats] = useState<any>(null)
  const [orders, setOrders] = useState<any[]>([])
  const [products, setProducts] = useState<any[]>([])
  const [categories, setCategories] = useState<any[]>([])
  const [customers, setCustomers] = useState<any[]>([])
  const [shippingMethods, setShippingMethods] = useState<any[]>([])
  const [adminProfile, setAdminProfile] = useState<any>(null)
  const [notice, setNotice] = useState("")
  const [loading, setLoading] = useState(true)

  const pathname = location?.pathname || "/admin"
  const activeSection = pathname.startsWith("/admin/orders")
    ? "orders"
    : pathname.startsWith("/admin/products")
    ? "products"
    : pathname.startsWith("/admin/customers")
    ? "customers"
    : pathname.startsWith("/admin/shipping")
    ? "shipping"
    : pathname.startsWith("/admin/profile")
    ? "profile"
    : "overview"

  const flashNotice = (msg: string) => {
    setNotice(msg)
    setTimeout(() => setNotice(""), 3000)
  }

  const loadAll = async () => {
    const token = getAdminToken()
    if (!token) {
      setAuthorized(false)
      setLoading(false)
      return
    }
    setAuthorized(true)
    setLoading(true)
    try {
      const [
        statsRes,
        ordersRes,
        productsRes,
        customersRes,
        shippingRes,
        profileRes,
      ] = await Promise.all([
        adminFetch("/admin/stats"),
        adminFetch("/admin/orders"),
        adminFetch("/admin/products"),
        adminFetch("/admin/customers"),
        adminFetch("/admin/shipping"),
        adminFetch("/admin/profile"),
      ])

      if (statsRes.status === 401) {
        setAuthorized(false)
        return
      }

      if (statsRes.ok) setStats(statsRes.data)
      if (ordersRes.ok) setOrders(ordersRes.data?.data || [])
      if (productsRes.ok) {
        setProducts(productsRes.data?.products || [])
        setCategories(productsRes.data?.categories || [])
      }
      if (customersRes.ok) setCustomers(customersRes.data?.data || [])
      if (shippingRes.ok && Array.isArray(shippingRes.data)) {
        setShippingMethods(shippingRes.data)
      }
      if (profileRes.ok && profileRes.data?.customer_settings) {
        setAdminProfile(profileRes.data)
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAll()
  }, [])

  const handleSignOut = () => {
    clearAdminSession()
    history.push("/login/admin")
  }

  const handleToggleOrderStatus = async (orderId: string, patch: any) => {
    const res = await adminFetch(`/admin/orders/${orderId}/status`, {
      method: "PUT",
      body: JSON.stringify(patch),
    })
    if (res.ok) {
      flashNotice("Order status updated.")
      loadAll()
    }
  }

  const handleUpdateProduct = async (productId: string, patch: any) => {
    const res = await adminFetch(`/admin/products/${productId}`, {
      method: "PUT",
      body: JSON.stringify(patch),
    })
    if (res.ok) {
      flashNotice("Product updated.")
      loadAll()
    }
  }

  const handleCreateProduct = async (draft: any, onDone: () => void) => {
    const res = await adminFetch("/admin/products", {
      method: "POST",
      body: JSON.stringify(draft),
    })
    if (res.ok) {
      flashNotice("New product added to catalog.")
      onDone()
      loadAll()
    }
  }

  const handleDeleteProduct = async (productId: string) => {
    const res = await adminFetch(`/admin/products/${productId}`, {
      method: "DELETE",
    })
    if (res.ok) {
      flashNotice("Product removed from catalog.")
      loadAll()
    }
  }

  const handleUpdateShipping = async (methodId: string, patch: any) => {
    const res = await adminFetch(`/admin/shipping/${methodId}`, {
      method: "PUT",
      body: JSON.stringify(patch),
    })
    if (res.ok) {
      flashNotice("Shipping option updated.")
      loadAll()
    }
  }

  const handleSaveAdminProfile = async (values: any, onComplete: any) => {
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
      setAdminProfile(data)
    }
    if (typeof onComplete === "function") {
      onComplete(ok ? data : null)
    }
  }

  if (authorized === false) {
    return <Redirect to="/login/admin" />
  }

  const adminUser = getAdminUser()

  return (
    <section className="section">
      <div className="container">
        <div className="adm-shell">
          <div className="adm-header">
            <div>
              <h1 className="adm-title">Store Administration</h1>
              <div className="acct-meta">
                <span>{adminUser?.name || "Store Administrator"}</span>
                <span className="acct-meta-sep">/</span>
                <span>{adminUser?.email || "admin@aurastore.dev"}</span>
              </div>
            </div>
            <div className="acct-header-actions">
              <Link to="/" className="continue-shopping-button button">
                View storefront
              </Link>
              <button
                type="button"
                className="acct-signout-link adm-signout-btn"
                onClick={handleSignOut}
              >
                Sign out
              </button>
            </div>
          </div>

          <nav className="acct-tabs adm-tabs" aria-label="Admin sections">
            <NavLink
              exact
              to="/admin"
              className="acct-tab"
              activeClassName="is-active"
            >
              Overview and statistics
            </NavLink>
            <NavLink
              to="/admin/orders"
              className="acct-tab"
              activeClassName="is-active"
            >
              Orders ({orders.length})
            </NavLink>
            <NavLink
              to="/admin/products"
              className="acct-tab"
              activeClassName="is-active"
            >
              Products ({products.length})
            </NavLink>
            <NavLink
              to="/admin/customers"
              className="acct-tab"
              activeClassName="is-active"
            >
              Customers ({customers.length})
            </NavLink>
            <NavLink
              to="/admin/shipping"
              className="acct-tab"
              activeClassName="is-active"
            >
              Shipping ({shippingMethods.length})
            </NavLink>
            <NavLink
              to="/admin/profile"
              className="acct-tab"
              activeClassName="is-active"
            >
              Personal info
            </NavLink>
          </nav>

          {notice && (
            <div className="auth-alert auth-alert-success" role="status">
              {notice}
            </div>
          )}

          {loading && !stats ? (
            <div className="acct-loading">Loading store data...</div>
          ) : (
            <>
              {activeSection === "overview" && (
                <AdminStatistics
                  stats={stats}
                  onQuickRestock={(id, nextQty) =>
                    handleUpdateProduct(id, { stock_quantity: nextQty })
                  }
                />
              )}
              {activeSection === "orders" && (
                <AdminOrdersPage
                  orders={orders}
                  onToggleOrderStatus={handleToggleOrderStatus}
                />
              )}
              {activeSection === "products" && (
                <AdminProductsPage
                  products={products}
                  categories={categories}
                  onUpdateProduct={handleUpdateProduct}
                  onCreateProduct={handleCreateProduct}
                  onDeleteProduct={handleDeleteProduct}
                />
              )}
              {activeSection === "customers" && (
                <AdminCustomersPage customers={customers} />
              )}
              {activeSection === "shipping" && (
                <AdminShippingPage
                  shippingMethods={shippingMethods}
                  onUpdateShipping={handleUpdateShipping}
                />
              )}
              {activeSection === "profile" && adminProfile && (
                <Account
                  settings={state?.settings}
                  customerProperties={adminProfile}
                  isAdminSession={true}
                  embeddedInAdmin={true}
                  onLogout={handleSignOut}
                  onSubmit={handleSaveAdminProfile}
                />
              )}
            </>
          )}
        </div>
      </div>
    </section>
  )
}

export default AdminDashboardContainer
