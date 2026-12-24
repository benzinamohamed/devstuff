import React from "react"
import {
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native"
import { Product, resolveImageUrl } from "../services/api"
import { colors, formatMoney } from "../theme"

interface Props {
  product: Product
  onPress: () => void
  onQuickAdd?: () => void
  width?: number
}

export const ProductTile: React.FC<Props> = ({
  product,
  onPress,
  onQuickAdd,
  width,
}) => {
  const rawImg = product.images?.[0]?.url
  const imageUrl = resolveImageUrl(rawImg, 680)
  const brandAttr = product.attributes?.find(
    a => a.name && a.name.toLowerCase() === "brand"
  )
  const subLabel = brandAttr?.value || product.category_name || ""

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      style={[styles.container, width ? { width } : styles.flexItem]}
    >
      <View style={styles.imageFrame}>
        {imageUrl ? (
          <Image
            source={{ uri: imageUrl }}
            style={styles.image}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.placeholder} />
        )}
        {product.on_sale && (
          <View style={styles.saleBadge}>
            <Text style={styles.saleBadgeText}>SALE</Text>
          </View>
        )}
        {onQuickAdd && product.stock_status === "available" && (
          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.quickAddBtn}
            onPress={e => {
              e.stopPropagation?.()
              onQuickAdd()
            }}
          >
            <Text style={styles.quickAddText}>ADD</Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.caption}>
        <Text style={styles.name} numberOfLines={2}>
          {product.name}
        </Text>
        <View style={styles.priceRow}>
          {product.on_sale ? (
            <>
              <Text style={styles.salePrice}>{formatMoney(product.price)}</Text>
              <Text style={styles.oldPrice}>
                {formatMoney(product.regular_price)}
              </Text>
            </>
          ) : (
            <Text style={styles.price}>{formatMoney(product.price)}</Text>
          )}
        </View>
        {subLabel ? (
          <Text style={styles.subLabel} numberOfLines={1}>
            {subLabel}
          </Text>
        ) : null}
      </View>
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 24,
  },
  flexItem: {
    width: "48%",
  },
  imageFrame: {
    width: "100%",
    aspectRatio: 4 / 5,
    backgroundColor: colors.surfacePhoto,
    borderWidth: 1,
    borderColor: colors.photoBorder,
    overflow: "hidden",
    position: "relative",
  },
  image: {
    width: "100%",
    height: "100%",
    zIndex: 1,
  },
  placeholder: {
    flex: 1,
    backgroundColor: colors.surfacePhoto,
  },
  saleBadge: {
    position: "absolute",
    top: 8,
    left: 8,
    zIndex: 2,
    backgroundColor: colors.ink,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  saleBadgeText: {
    color: colors.white,
    fontSize: 10,
    fontWeight: "600",
    letterSpacing: 0.8,
  },
  quickAddBtn: {
    position: "absolute",
    right: 8,
    bottom: 8,
    zIndex: 2,
    backgroundColor: "rgba(17, 17, 17, 0.88)",
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  quickAddText: {
    color: colors.white,
    fontSize: 10,
    fontWeight: "600",
    letterSpacing: 0.9,
  },
  caption: {
    marginTop: 10,
  },
  name: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.ink,
    lineHeight: 18,
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 6,
    marginTop: 4,
  },
  price: {
    fontSize: 13,
    color: colors.ink,
    fontWeight: "500",
  },
  salePrice: {
    fontSize: 13,
    color: colors.danger,
    fontWeight: "600",
  },
  oldPrice: {
    fontSize: 12,
    color: "#999999",
    textDecorationLine: "line-through",
  },
  subLabel: {
    fontSize: 11,
    color: colors.inkSubtle,
    marginTop: 3,
  },
})
