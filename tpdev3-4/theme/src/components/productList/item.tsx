import React from "react"
import { NavLink } from "react-router-dom"
import { themeSettings } from "../../lib/settings"
import ItemImage from "./itemImage"
import ItemPrice from "./itemPrice"
import ItemTags from "./itemTags"

const Item = ({
  product,
  addCartItem,
  settings,
  columnCountOnMobile = 2,
  columnCountOnTablet = 3,
  columnCountOnDesktop = 4,
  columnCountOnWidescreen = 4,
  columnCountOnFullhd = 4,
}) => {
  const columnCount = 12

  const columnSizeOnMobile = columnCount / columnCountOnMobile
  const columnSizeOnTablet = columnCount / columnCountOnTablet
  const columnSizeOnDesktop = columnCount / columnCountOnDesktop
  const columnSizeOnWidescreen = columnCount / columnCountOnWidescreen
  const columnSizeOnFullhd = columnCount / columnCountOnFullhd

  const imageHeight =
    themeSettings.list_image_max_height &&
    themeSettings.list_image_max_height > 0
      ? themeSettings.list_image_max_height
      : "auto"
  const placeholderHeight =
    themeSettings.list_image_max_height &&
    themeSettings.list_image_max_height > 0
      ? themeSettings.list_image_max_height
      : 200

  const handleQuickAdd = e => {
    e.preventDefault()
    e.stopPropagation()
    if (addCartItem && product.stock_status === "available") {
      addCartItem({
        product_id: product.id,
        quantity: 1,
      })
    }
  }

  const brandAttr =
    product.attributes &&
    product.attributes.find(a => a.name && a.name.toLowerCase() === "brand")
  const subLabel = brandAttr?.value || product.category_name || ""

  return (
    <div
      className={`column is-${columnSizeOnMobile}-mobile is-${columnSizeOnTablet}-tablet is-${columnSizeOnDesktop}-desktop is-${columnSizeOnWidescreen}-widescreen is-${columnSizeOnFullhd}-fullhd ${product.stock_status}`}
    >
      <NavLink to={product.path} className="product-tile-link">
        <figure className="image" style={{ height: imageHeight }}>
          {product.on_sale && <span className="product-sale-flag">Sale</span>}
          <ItemTags tags={product.tags} />
          <ItemImage
            images={product.images}
            productName={product.name}
            height={placeholderHeight}
          />
          {product.stock_status === "available" && !product.variable && (
            <button
              type="button"
              className="product-quick-add"
              onClick={handleQuickAdd}
            >
              Add to bag
            </button>
          )}
        </figure>
        <div className="content product-caption">
          <div className="product-caption-row">
            <div className="product-name">{product.name}</div>
            <ItemPrice product={product} settings={settings} />
          </div>
          {subLabel && <div className="product-sublabel">{subLabel}</div>}
        </div>
      </NavLink>
    </div>
  )
}

export default Item
