import parse from "html-react-parser"
import { sanitize } from "isomorphic-dompurify"
import PropTypes from "prop-types"
import React from "react"
import { NavLink } from "react-router-dom"
import HomeSlider from "../components/homeSlider"
import MetaTags from "../components/metaTags"
import CustomProducts from "../components/products/custom"
import { themeSettings } from "../lib/settings"

const IndexContainer = props => {
  const {
    addCartItem,
    state: { pageDetails, settings },
  } = props

  return (
    <>
      <MetaTags
        title={pageDetails.meta_title}
        description={pageDetails.meta_description}
        canonicalUrl={pageDetails.url}
        ogTitle={pageDetails.meta_title}
        ogDescription={pageDetails.meta_description}
      />

      <HomeSlider images={themeSettings.home_slider} />

      {pageDetails.content && pageDetails.content.length > 10 && (
        <section className="section">
          <div className="container">
            <div className="content">
              {parse(sanitize(pageDetails.content))}
            </div>
          </div>
        </section>
      )}

      <section className="section editorial-catalog-section">
        <div className="container">
          <div className="editorial-section-head">
            <h2 className="editorial-section-title">
              {themeSettings.home_products_title}
            </h2>
            <NavLink to="/premium-audio" className="editorial-section-link">
              View all categories
            </NavLink>
          </div>
          <CustomProducts
            sku={themeSettings.home_products_sku}
            sort={themeSettings.home_products_sort}
            limit={themeSettings.home_products_limit}
            settings={settings}
            addCartItem={addCartItem}
          />
        </div>
      </section>

      <section className="section editorial-lookbook-section">
        <div className="container">
          <div className="editorial-split">
            <NavLink to="/premium-audio" className="editorial-panel">
              <img
                src="/assets/images/cat-audio.jpg"
                alt="Premium Audio Collection"
              />
              <div className="editorial-panel-overlay">
                <h3 className="editorial-panel-title">Premium Audio</h3>
                <span className="editorial-panel-cta">Explore category</span>
              </div>
            </NavLink>
            <NavLink to="/desk-workspace" className="editorial-panel">
              <img
                src="/assets/images/cat-workspace.jpg"
                alt="Desk and Workspace Collection"
              />
              <div className="editorial-panel-overlay">
                <h3 className="editorial-panel-title">Desk and Workspace</h3>
                <span className="editorial-panel-cta">Explore category</span>
              </div>
            </NavLink>
          </div>
        </div>
      </section>
    </>
  )
}

IndexContainer.propTypes = {
  addCartItem: PropTypes.func.isRequired,
  state: PropTypes.shape({
    settings: PropTypes.shape({}),
    pageDetails: PropTypes.shape({}),
  }).isRequired,
}

export default IndexContainer
