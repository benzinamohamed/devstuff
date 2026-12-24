import React from "react"
import * as helper from "../../lib/helper"
import { themeSettings } from "../../lib/settings"

const ItemImage = ({ images, productName, height }) => {
  if (images && images.length > 0) {
    const primary = images[0]
    const primaryUrl = helper.getThumbnailUrl(
      primary.url,
      themeSettings.listThumbnailWidth
    )
    const primaryAlt =
      primary.alt && primary.alt.length > 0 ? primary.alt : productName

    const secondary = images.length > 1 ? images[1] : null
    const secondaryUrl = secondary
      ? helper.getThumbnailUrl(secondary.url, themeSettings.listThumbnailWidth)
      : null

    return (
      <>
        <img
          src={primaryUrl}
          alt={primaryAlt}
          title={primaryAlt}
          loading="lazy"
          className={secondaryUrl ? "img-primary has-secondary" : "img-primary"}
        />
        {secondaryUrl && (
          <img
            src={secondaryUrl}
            alt={`${productName} alternate view`}
            loading="lazy"
            className="img-secondary"
          />
        )}
      </>
    )
  }
  return <div style={{ height }} className="small-image-placeholder" />
}

export default ItemImage
