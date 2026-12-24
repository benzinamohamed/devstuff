import PropTypes from "prop-types"
import React from "react"
import ImageGallery from "react-image-gallery"
import { NavLink } from "react-router-dom"
import { themeSettings } from "../lib/settings"

const renderItem = item => (
  <div className="image-gallery-image editorial-slide">
    <img src={item.original} alt={item.title} />
    <div
      className="caption"
      style={{ color: themeSettings.home_slider_color || "#ffffff" }}
    >
      <div className="container">
        <div className="caption-inner">
          <h1 className="caption-title">{item.title}</h1>
          {item.description && (
            <p className="caption-description">{item.description}</p>
          )}
          <div className="caption-button">
            <NavLink to={item.path || "/premium-audio"}>
              {item.button || "Shop collection"}
            </NavLink>
          </div>
        </div>
      </div>
    </div>
  </div>
)

const HomeSlider = ({ images }) => {
  if (images && images.length > 0) {
    const items = images.map(item => ({
      original: `/assets/images/${item.image}`,
      title: item.title,
      description: item.description,
      path: item.path || "",
      button: item.button,
    }))

    return (
      <section className="editorial-hero">
        <div className="home-slider">
          <ImageGallery
            items={items}
            lazyLoad={false}
            showThumbnails={false}
            slideInterval={5000}
            showNav={themeSettings.home_gallery_shownav === true}
            showBullets={images.length > 1}
            showPlayButton={false}
            showFullscreenButton={false}
            slideOnThumbnailHover={false}
            renderItem={renderItem}
          />
        </div>
      </section>
    )
  }
  return null
}

HomeSlider.propTypes = {
  images: PropTypes.arrayOf(PropTypes.shape({})),
}

HomeSlider.defaultProps = {
  images: null,
}

export default HomeSlider
