import React, { FC } from "react"
import { Link } from "react-router-dom"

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

interface StatsProps {
  stats: any
  onQuickRestock: (productId: string, newStock: number) => void
}

const AdminStatistics: FC<StatsProps> = ({ stats, onQuickRestock }) => {
  if (!stats || !stats.summary) {
    return <div className="acct-loading">Loading store statistics...</div>
  }

  const {
    summary,
    categoryBreakdown = [],
    priceBuckets = [],
    lowStockProducts = [],
    recentOrders = [],
  } = stats

  const maxCatValue = Math.max(
    1,
    ...categoryBreakdown.map(c => Number(c.catalogValue || 0))
  )
  const maxBucketCount = Math.max(
    1,
    ...priceBuckets.map(b => Number(b.count || 0))
  )

  return (
    <div className="adm-overview">
      {/* Live KPI Summary Strip */}
      <div className="adm-kpi-strip">
        <div className="adm-kpi">
          <div className="adm-kpi-label">Total revenue</div>
          <div className="adm-kpi-value">
            {formatCurrency(summary.totalRevenue)}
          </div>
          <div className="adm-kpi-sub">
            Average order {formatCurrency(summary.avgOrderValue)}
          </div>
        </div>

        <div className="adm-kpi">
          <div className="adm-kpi-label">Orders placed</div>
          <div className="adm-kpi-value">{summary.totalOrders}</div>
          <div className="adm-kpi-sub">
            {summary.pendingOrders} pending, {summary.deliveredOrders} delivered
          </div>
        </div>

        <div className="adm-kpi">
          <div className="adm-kpi-label">Catalog inventory</div>
          <div className="adm-kpi-value">{summary.totalProducts} items</div>
          <div className="adm-kpi-sub">
            {summary.totalInventoryUnits} units valued at{" "}
            {formatCurrency(summary.totalInventoryValue)}
          </div>
        </div>

        <div className="adm-kpi">
          <div className="adm-kpi-label">Registered customers</div>
          <div className="adm-kpi-value">{summary.totalCustomers}</div>
          <div className="adm-kpi-sub">
            {summary.activeShippingMethods} active shipping tiers
          </div>
        </div>
      </div>

      {/* Statistics Charts Row */}
      <div className="adm-charts-grid">
        {/* Horizontal Bar Breakdown by Category */}
        <div className="adm-chart-panel">
          <div className="adm-panel-head">
            <h2 className="adm-panel-title">Inventory value by category</h2>
            <span className="adm-panel-meta">Live catalog breakdown</span>
          </div>

          <div className="adm-bars-list">
            {categoryBreakdown.map(cat => {
              const pct = Math.max(
                4,
                Math.round((Number(cat.catalogValue || 0) / maxCatValue) * 100)
              )
              return (
                <div key={cat.id} className="adm-bar-item">
                  <div className="adm-bar-row-top">
                    <span className="adm-bar-label">{cat.name}</span>
                    <span className="adm-bar-val">
                      {formatCurrency(cat.catalogValue)}
                    </span>
                  </div>
                  <div className="adm-bar-track">
                    <div
                      className="adm-bar-fill"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="adm-bar-row-sub">
                    <span>
                      {cat.productCount} products ({cat.stockUnits} units in
                      stock)
                    </span>
                    <span>Sales {formatCurrency(cat.revenue)}</span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* SVG Vertical Column Chart: Catalog Price Distribution */}
        <div className="adm-chart-panel">
          <div className="adm-panel-head">
            <h2 className="adm-panel-title">Catalog price distribution</h2>
            <span className="adm-panel-meta">
              {summary.totalProducts} products across tiers
            </span>
          </div>

          <div className="adm-svg-chart-wrap">
            <svg
              viewBox="0 0 420 220"
              className="adm-svg-chart"
              role="img"
              aria-label="Catalog price tier distribution"
            >
              {[0, 1, 2, 3, 4].map(step => {
                const y = 175 - step * 35
                return (
                  <line
                    key={step}
                    x1="20"
                    y1={y}
                    x2="400"
                    y2={y}
                    stroke="#ebebeb"
                    strokeWidth="1"
                  />
                )
              })}

              {priceBuckets.map((bucket, idx) => {
                const barWidth = 54
                const gap = 36
                const x = 42 + idx * (barWidth + gap)
                const h = Math.max(
                  4,
                  Math.round((bucket.count / maxBucketCount) * 135)
                )
                const y = 175 - h
                return (
                  <g key={bucket.label}>
                    <rect
                      x={x}
                      y={y}
                      width={barWidth}
                      height={h}
                      fill="#111111"
                    />
                    <text
                      x={x + barWidth / 2}
                      y={y - 8}
                      textAnchor="middle"
                      fontSize="12"
                      fontWeight="600"
                      fill="#111111"
                    >
                      {bucket.count}
                    </text>
                    <text
                      x={x + barWidth / 2}
                      y={198}
                      textAnchor="middle"
                      fontSize="11"
                      fill="#666666"
                    >
                      {bucket.label}
                    </text>
                  </g>
                )
              })}
            </svg>
          </div>
        </div>
      </div>

      {/* Bottom Data Tables: Low Stock & Recent Orders */}
      <div className="adm-tables-grid">
        <div className="adm-table-panel">
          <div className="adm-panel-head">
            <h2 className="adm-panel-title">Low stock watchlist</h2>
            <Link to="/admin/products" className="adm-panel-link">
              Manage catalog
            </Link>
          </div>

          {lowStockProducts.length === 0 ? (
            <p className="acct-empty-note">
              All catalog products currently hold healthy stock levels.
            </p>
          ) : (
            <div className="adm-table-scroll">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>SKU</th>
                    <th>Stock</th>
                    <th className="has-text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {lowStockProducts.map(item => (
                    <tr key={item.id}>
                      <td>
                        <div className="adm-prod-cell">
                          {item.image && (
                            <img
                              src={item.image}
                              alt={item.name}
                              className="adm-thumb"
                            />
                          )}
                          <span>{item.name}</span>
                        </div>
                      </td>
                      <td className="adm-mono">{item.sku}</td>
                      <td className="adm-stock-low">{item.stock_quantity}</td>
                      <td className="has-text-right">
                        <button
                          type="button"
                          className="adm-inline-btn"
                          onClick={() =>
                            onQuickRestock(
                              item.id,
                              Number(item.stock_quantity || 0) + 5
                            )
                          }
                        >
                          Restock +5
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="adm-table-panel">
          <div className="adm-panel-head">
            <h2 className="adm-panel-title">Recent orders</h2>
            <Link to="/admin/orders" className="adm-panel-link">
              View all orders
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <p className="acct-empty-note">No completed orders recorded yet.</p>
          ) : (
            <div className="adm-table-scroll">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Customer</th>
                    <th>Status</th>
                    <th className="has-text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map(order => {
                    const statusLabel = order.cancelled
                      ? "Cancelled"
                      : order.delivered
                      ? "Delivered"
                      : order.paid
                      ? "Paid"
                      : "Pending"
                    return (
                      <tr key={order.id}>
                        <td>
                          <div className="adm-strong">#{order.number}</div>
                          <div className="adm-subcell">
                            {formatDate(order.date_placed)}
                          </div>
                        </td>
                        <td>
                          <div>{order.customer_name}</div>
                          <div className="adm-subcell">
                            {order.items_count} item
                            {order.items_count === 1 ? "" : "s"}
                          </div>
                        </td>
                        <td>
                          <span className="adm-status-tag">{statusLabel}</span>
                        </td>
                        <td className="has-text-right adm-mono">
                          {formatCurrency(order.grand_total)}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default AdminStatistics
