import parse from "html-react-parser"
import { sanitize } from "isomorphic-dompurify"
import React, { FC, useState } from "react"
import * as helper from "../../lib/helper"
import { themeSettings } from "../../lib/settings"
import ViewedProducts from "../products/viewed"
import AddToCartButton from "./addToCartButton"
import Attributes from "./attributes"
import Breadcrumbs from "./breadcrumbs"
import DiscountCountdown from "./discountCountdown"
import Gallery from "./gallery"
import Options from "./options"
import Price from "./price"
import Quantity from "./quantity"
import RelatedProducts from "./relatedProducts"
import Tags from "./tags"

const Description = ({ description }) =>
  description ? (
    <div className="product-content pdp-description">
      {parse(sanitize(description))}
    </div>
  ) : null

interface Props {
  product
  settings
  categories
  addCartItem
}

const ProductDetails: FC<Props> = props => {
  const [selectedOptions, setSelectedOptions] = useState({})
  const [selectedVariant, setSelectedVariant] = useState(null)
  const [isAllOptionsSelected, setIsAllOptionsSelected] = useState(false)
  const [quantity, setQuantity] = useState(1)

  const { product, settings, categories, addCartItem } = props

  const onOptionChange = (optionId, valueId) => {
    if (valueId === "") {
      delete selectedOptions[optionId]
    } else {
      selectedOptions[optionId] = valueId
    }

    setSelectedOptions(selectedOptions)
    findVariantBySelectedOptions()
    checkSelectedOptions()
  }

  const findVariantBySelectedOptions = () => {
    for (const variant of product.variants) {
      const variantMutchSelectedOptions = variant.options.every(
        variantOption =>
          selectedOptions[variantOption.option_id] === variantOption.value_id
      )
      if (variantMutchSelectedOptions) {
        setSelectedVariant(variant)
        return
      }
    }

    setSelectedVariant(null)
  }

  const addToCart = () => {
    let item = {
      product_id: product.id,
      quantity: quantity,
      variant_id: selectedVariant?.id,
    }

    addCartItem(item)
  }

  const checkSelectedOptions = () => {
    const allOptionsSelected =
      Object.keys(selectedOptions).length === product.options.length
    setIsAllOptionsSelected(allOptionsSelected)
  }

  const maxQuantity =
    product.stock_status === "discontinued"
      ? 0
      : product.stock_backorder
      ? themeSettings.maxCartItemQty
      : selectedVariant
      ? selectedVariant.stock_quantity
      : product.stock_quantity

  if (!product) return null

  const secondaryImages =
    product.images && product.images.length > 1 ? product.images.slice(1) : []

  return (
    <>
      <section className="section section-product">
        <div className="container">
          {themeSettings.show_product_breadcrumbs && (
            <div className="pdp-breadcrumbs-wrap">
              <Breadcrumbs product={product} categories={categories} />
            </div>
          )}

          <div className="columns is-variable is-7">
            <div className="column is-7">
              <Gallery images={product.images} />

              {secondaryImages.length > 0 && (
                <div className="pdp-editorial-frames">
                  {secondaryImages.map((img, idx) => (
                    <div key={img.id || idx} className="pdp-editorial-frame">
                      <img
                        src={helper.getThumbnailUrl(
                          img.url,
                          themeSettings.bigThumbnailWidth
                        )}
                        alt={img.alt || `${product.name} detail view`}
                        loading="lazy"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="column is-5">
              <div className="content pdp-info-sticky">
                <Tags tags={product.tags} />

                <div className="pdp-meta-line">
                  {product.category_name && (
                    <span>{product.category_name}</span>
                  )}
                  {product.sku && (
                    <span className="pdp-sku">{product.sku}</span>
                  )}
                </div>

                <h1 className="title product-name">{product.name}</h1>

                <div className="pdp-price-bar">
                  <Price
                    product={product}
                    variant={selectedVariant}
                    isAllOptionsSelected={isAllOptionsSelected}
                    settings={settings}
                  />
                  <span className="pdp-stock-line">
                    {product.stock_status === "available"
                      ? "In stock, ships within 24 hours"
                      : "Currently unavailable"}
                  </span>
                </div>

                {themeSettings.show_discount_countdown &&
                  product.on_sale === true && (
                    <DiscountCountdown product={product} />
                  )}

                <Description description={product.description} />

                <Options options={product.options} onChange={onOptionChange} />

                <div className="pdp-buy-row">
                  <Quantity maxQuantity={maxQuantity} onChange={setQuantity} />
                  <div className="button-addtocart">
                    <AddToCartButton
                      product={product}
                      variant={selectedVariant}
                      addCartItem={addToCart}
                      isAllOptionsSelected={isAllOptionsSelected}
                    />
                  </div>
                </div>

                <div className="pdp-specs-wrap">
                  <Attributes attributes={product.attributes} />
                </div>

                <div className="pdp-service-list">
                  <div className="pdp-service-item">
                    <span>Shipping</span>
                    <span>Complimentary standard shipping on orders over $150</span>
                  </div>
                  <div className="pdp-service-item">
                    <span>Returns</span>
                    <span>30-day returns in original unworn condition</span>
                  </div>
                  <div className="pdp-service-item">
                    <span>Warranty</span>
                    <span>Two-year hardware replacement coverage</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <RelatedProducts
        settings={settings}
        addCartItem={addCartItem}
        ids={product.related_product_ids}
        limit={4}
      />

      {themeSettings.show_viewed_products && (
        <ViewedProducts
          settings={settings}
          addCartItem={addCartItem}
          product={product}
          limit={themeSettings.limit_viewed_products || 4}
        />
      )}
    </>
  )
}

export default ProductDetails
