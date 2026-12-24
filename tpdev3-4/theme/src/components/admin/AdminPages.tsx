import React, { FC, useState } from "react"

const formatCurrency = (val: number) =>
  `$${Number(val || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`

const formatDate = (raw: any) => {
  if (!raw) return "—"
  const d = new Date(raw)
  if (isNaN(d.getTime())) return "—"
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

/* ==========================================================================
   ORDERS PAGE
   ========================================================================== */
export const AdminOrdersPage: FC<{
  orders: any[]
  onToggleOrderStatus: (orderId: string, patch: any) => void
}> = ({ orders, onToggleOrderStatus }) => {
  const [query, setQuery] = useState("")

  const filtered = orders.filter(o => {
    const q = query.trim().toLowerCase()
    if (!q) return true
    return (
      String(o.number || "").includes(q) ||
      String(o.email || "")
        .toLowerCase()
        .includes(q) ||
      String(o.shipping_address?.full_name || "")
        .toLowerCase()
        .includes(q)
    )
  })

  return (
    <div className="adm-page">
      <div className="adm-toolbar">
        <h2 className="adm-panel-title">Orders ({filtered.length})</h2>
        <input
          type="text"
          className="adm-search"
          placeholder="Filter by order number or customer email"
          value={query}
          onChange={e => setQuery(e.target.value)}
        />
      </div>

      {filtered.length === 0 ? (
        <p className="acct-empty-note">No matching orders found.</p>
      ) : (
        <div className="adm-table-scroll">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Customer</th>
                <th>Items</th>
                <th>Status</th>
                <th className="has-text-right">Total</th>
                <th className="has-text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(order => (
                <tr key={order.id}>
                  <td>
                    <div className="adm-strong">#{order.number}</div>
                    <div className="adm-subcell">
                      {formatDate(order.date_placed || order.date_created)}
                    </div>
                  </td>
                  <td>
                    <div>
                      {order.shipping_address?.full_name ||
                        `${order.first_name || ""} ${
                          order.last_name || ""
                        }`.trim() ||
                        order.email}
                    </div>
                    <div className="adm-subcell">{order.email}</div>
                  </td>
                  <td>
                    <div className="adm-order-items-mini">
                      {(order.items || []).map(item => (
                        <div key={item.id} className="adm-order-mini-line">
                          {item.name} x{item.quantity}
                        </div>
                      ))}
                    </div>
                  </td>
                  <td>
                    <div className="adm-status-group">
                      <span className="adm-status-tag">
                        {order.paid ? "Paid" : "Unpaid"}
                      </span>
                      <span className="adm-status-tag">
                        {order.delivered ? "Delivered" : "Processing"}
                      </span>
                    </div>
                  </td>
                  <td className="has-text-right adm-mono">
                    {formatCurrency(order.grand_total)}
                  </td>
                  <td className="has-text-right">
                    <div className="adm-action-row">
                      <button
                        type="button"
                        className="adm-inline-btn"
                        onClick={() =>
                          onToggleOrderStatus(order.id, { paid: !order.paid })
                        }
                      >
                        {order.paid ? "Mark unpaid" : "Mark paid"}
                      </button>
                      <button
                        type="button"
                        className="adm-inline-btn"
                        onClick={() =>
                          onToggleOrderStatus(order.id, {
                            delivered: !order.delivered,
                          })
                        }
                      >
                        {order.delivered ? "Undo delivery" : "Mark delivered"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

/* ==========================================================================
   PRODUCTS PAGE
   ========================================================================== */
export const AdminProductsPage: FC<{
  products: any[]
  categories: any[]
  onUpdateProduct: (id: string, patch: any) => void
  onCreateProduct: (draft: any, onDone: () => void) => void
  onDeleteProduct: (id: string) => void
}> = ({
  products,
  categories,
  onUpdateProduct,
  onCreateProduct,
  onDeleteProduct,
}) => {
  const [query, setQuery] = useState("")
  const [categoryFilter, setCategoryFilter] = useState("all")
  const [showCreate, setShowCreate] = useState(false)
  const [draft, setDraft] = useState({
    name: "",
    sku: "",
    category_id: categories[0]?.id || "",
    regular_price: "",
    stock_quantity: "10",
    description: "",
  })

  const filtered = products.filter(p => {
    if (categoryFilter !== "all" && p.category_id !== categoryFilter) {
      return false
    }
    const q = query.trim().toLowerCase()
    if (!q) return true
    return (
      String(p.name || "")
        .toLowerCase()
        .includes(q) ||
      String(p.sku || "")
        .toLowerCase()
        .includes(q)
    )
  })

  const handleCreate = e => {
    e.preventDefault()
    if (!draft.name.trim() || !draft.regular_price) return
    onCreateProduct(
      {
        ...draft,
        category_id: draft.category_id || categories[0]?.id,
        regular_price: Number(draft.regular_price),
        stock_quantity: Number(draft.stock_quantity || 0),
      },
      () => {
        setShowCreate(false)
        setDraft({
          name: "",
          sku: "",
          category_id: categories[0]?.id || "",
          regular_price: "",
          stock_quantity: "10",
          description: "",
        })
      }
    )
  }

  return (
    <div className="adm-page">
      <div className="adm-toolbar">
        <h2 className="adm-panel-title">Catalog products ({filtered.length})</h2>
        <div className="adm-toolbar-controls">
          <select
            className="adm-select"
            value={categoryFilter}
            onChange={e => setCategoryFilter(e.target.value)}
          >
            <option value="all">All categories</option>
            {categories.map(c => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <input
            type="text"
            className="adm-search"
            placeholder="Search by product name or SKU"
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
          <button
            type="button"
            className="button is-primary"
            onClick={() => setShowCreate(v => !v)}
          >
            {showCreate ? "Close form" : "Add product"}
          </button>
        </div>
      </div>

      {showCreate && (
        <form onSubmit={handleCreate} className="adm-create-form">
          <div className="auth-row-3">
            <div className="auth-field">
              <label htmlFor="np-name">Product name</label>
              <input
                id="np-name"
                type="text"
                placeholder="Studio Desk Mat"
                value={draft.name}
                onChange={e => setDraft({ ...draft, name: e.target.value })}
                required
              />
            </div>
            <div className="auth-field">
              <label htmlFor="np-sku">SKU</label>
              <input
                id="np-sku"
                type="text"
                placeholder="PROD-017"
                value={draft.sku}
                onChange={e => setDraft({ ...draft, sku: e.target.value })}
              />
            </div>
            <div className="auth-field">
              <label htmlFor="np-cat">Category</label>
              <select
                id="np-cat"
                value={draft.category_id || categories[0]?.id || ""}
                onChange={e =>
                  setDraft({ ...draft, category_id: e.target.value })
                }
              >
                {categories.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="auth-row-2">
            <div className="auth-field">
              <label htmlFor="np-price">Price ($)</label>
              <input
                id="np-price"
                type="number"
                min="1"
                step="1"
                placeholder="145"
                value={draft.regular_price}
                onChange={e =>
                  setDraft({ ...draft, regular_price: e.target.value })
                }
                required
              />
            </div>
            <div className="auth-field">
              <label htmlFor="np-stock">Initial stock</label>
              <input
                id="np-stock"
                type="number"
                min="0"
                value={draft.stock_quantity}
                onChange={e =>
                  setDraft({ ...draft, stock_quantity: e.target.value })
                }
              />
            </div>
          </div>
          <div className="auth-field">
            <label htmlFor="np-desc">Description</label>
            <textarea
              id="np-desc"
              rows={2}
              placeholder="Concise materials and build description"
              value={draft.description}
              onChange={e =>
                setDraft({ ...draft, description: e.target.value })
              }
            />
          </div>
          <div className="acct-form-actions">
            <button type="submit" className="button is-primary">
              Create product
            </button>
          </div>
        </form>
      )}

      <div className="adm-table-scroll">
        <table className="adm-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Category</th>
              <th>Price</th>
              <th>Stock</th>
              <th>Visibility</th>
              <th className="has-text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(prod => (
              <tr key={prod.id}>
                <td>
                  <div className="adm-prod-cell">
                    {prod.images?.[0]?.url && (
                      <img
                        src={prod.images[0].url}
                        alt={prod.name}
                        className="adm-thumb"
                      />
                    )}
                    <div>
                      <div className="adm-strong">{prod.name}</div>
                      <div className="adm-subcell adm-mono">{prod.sku}</div>
                    </div>
                  </div>
                </td>
                <td>{prod.category_name || "—"}</td>
                <td className="adm-mono">{formatCurrency(prod.price)}</td>
                <td>
                  <div className="adm-stock-ctrl">
                    <button
                      type="button"
                      className="adm-step-btn"
                      onClick={() =>
                        onUpdateProduct(prod.id, {
                          stock_quantity: Math.max(
                            0,
                            Number(prod.stock_quantity || 0) - 1
                          ),
                        })
                      }
                    >
                      -
                    </button>
                    <span className="adm-mono">{prod.stock_quantity}</span>
                    <button
                      type="button"
                      className="adm-step-btn"
                      onClick={() =>
                        onUpdateProduct(prod.id, {
                          stock_quantity: Number(prod.stock_quantity || 0) + 1,
                        })
                      }
                    >
                      +
                    </button>
                  </div>
                </td>
                <td>
                  <button
                    type="button"
                    className="adm-inline-btn"
                    onClick={() =>
                      onUpdateProduct(prod.id, { enabled: !prod.enabled })
                    }
                  >
                    {prod.enabled ? "Active" : "Hidden"}
                  </button>
                </td>
                <td className="has-text-right">
                  <button
                    type="button"
                    className="adm-inline-btn adm-btn-danger"
                    onClick={() => onDeleteProduct(prod.id)}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

/* ==========================================================================
   CUSTOMERS PAGE
   ========================================================================== */
export const AdminCustomersPage: FC<{ customers: any[] }> = ({ customers }) => {
  const [query, setQuery] = useState("")

  const filtered = customers.filter(c => {
    const q = query.trim().toLowerCase()
    if (!q) return true
    return (
      String(c.full_name || "")
        .toLowerCase()
        .includes(q) ||
      String(c.email || "")
        .toLowerCase()
        .includes(q)
    )
  })

  return (
    <div className="adm-page">
      <div className="adm-toolbar">
        <h2 className="adm-panel-title">
          Registered customers ({filtered.length})
        </h2>
        <input
          type="text"
          className="adm-search"
          placeholder="Search customers by name or email"
          value={query}
          onChange={e => setQuery(e.target.value)}
        />
      </div>

      <div className="adm-table-scroll">
        <table className="adm-table">
          <thead>
            <tr>
              <th>Customer</th>
              <th>Phone</th>
              <th>Location</th>
              <th>Orders</th>
              <th className="has-text-right">Member since</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(c => {
              const primaryAddr = c.addresses?.[1] || c.addresses?.[0] || {}
              const locationText = [primaryAddr.city, primaryAddr.country]
                .filter(Boolean)
                .join(", ")
              return (
                <tr key={c.id}>
                  <td>
                    <div className="adm-strong">
                      {c.full_name || `${c.first_name} ${c.last_name}`}
                    </div>
                    <div className="adm-subcell">{c.email}</div>
                  </td>
                  <td>{c.mobile || "—"}</td>
                  <td>{locationText || "Not provided"}</td>
                  <td className="adm-mono">{c.orders_count || 0}</td>
                  <td className="has-text-right">
                    {formatDate(c.date_created)}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

/* ==========================================================================
   SHIPPING PAGE
   ========================================================================== */
export const AdminShippingPage: FC<{
  shippingMethods: any[]
  onUpdateShipping: (id: string, patch: any) => void
}> = ({ shippingMethods, onUpdateShipping }) => {
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({})

  return (
    <div className="adm-page">
      <div className="adm-toolbar">
        <h2 className="adm-panel-title">
          Shipping options ({shippingMethods.length})
        </h2>
      </div>

      <div className="adm-table-scroll">
        <table className="adm-table">
          <thead>
            <tr>
              <th>Method</th>
              <th>Rate ($)</th>
              <th>Status</th>
              <th className="has-text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {shippingMethods.map(method => {
              const draftPrice =
                priceDrafts[method.id] !== undefined
                  ? priceDrafts[method.id]
                  : String(method.price ?? 0)
              return (
                <tr key={method.id}>
                  <td>
                    <div className="adm-strong">{method.name}</div>
                    <div className="adm-subcell">{method.description}</div>
                  </td>
                  <td>
                    <div className="adm-price-edit">
                      <input
                        type="number"
                        min="0"
                        step="1"
                        className="adm-price-input"
                        value={draftPrice}
                        onChange={e =>
                          setPriceDrafts({
                            ...priceDrafts,
                            [method.id]: e.target.value,
                          })
                        }
                      />
                      <button
                        type="button"
                        className="adm-inline-btn"
                        onClick={() =>
                          onUpdateShipping(method.id, {
                            price: Number(draftPrice || 0),
                          })
                        }
                      >
                        Save
                      </button>
                    </div>
                  </td>
                  <td>
                    <span className="adm-status-tag">
                      {method.enabled ? "Active" : "Paused"}
                    </span>
                  </td>
                  <td className="has-text-right">
                    <button
                      type="button"
                      className="adm-inline-btn"
                      onClick={() =>
                        onUpdateShipping(method.id, {
                          enabled: !method.enabled,
                        })
                      }
                    >
                      {method.enabled ? "Pause" : "Enable"}
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
