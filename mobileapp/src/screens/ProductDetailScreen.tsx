import { Feather } from "@expo/vector-icons"
import React, { useEffect, useRef, useState } from "react"
import {
  ActivityIndicator,
  Dimensions,
  Image,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { ProductTile } from "../components/ProductTile"
import { resolveImageUrl, stripHtmlToParagraphs } from "../services/api"
import { addToBag } from "../store/cartSlice"
import { loadProductDetail } from "../store/catalogSlice"
import { useAppDispatch, useAppSelector } from "../store/hooks"
import { colors, formatMoney } from "../theme"

export const ProductDetailScreen: React.FC<{
  route: any
  navigation: any
}> = ({ route, navigation }) => {
  const { productId } = route.params
  const insets = useSafeAreaInsets()
  const dispatch = useAppDispatch()
  const { products, selectedProduct, relatedProducts, detailLoading } =
    useAppSelector(s => s.catalog)
  const cartItemsCount = useAppSelector(s =>
    (s.cart.cart?.items || []).reduce((sum, i) => sum + Number(i.quantity), 0)
  )

  const [quantity, setQuantity] = useState(1)
  const [activeImage, setActiveImage] = useState(0)
  const [addedBanner, setAddedBanner] = useState(false)
  const galleryRef = useRef<any>(null)
  const screenWidth = Dimensions.get("window").width

  useEffect(() => {
    setActiveImage(0)
    setQuantity(1)
    setAddedBanner(false)
    dispatch(loadProductDetail(productId))
  }, [productId, dispatch])

  const product =
    (selectedProduct && selectedProduct.id === productId
      ? selectedProduct
      : products.find(p => p.id === productId)) || null

  const images = product?.images || []
  const paragraphs = stripHtmlToParagraphs(product?.description)

  const onGalleryScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const idx = Math.round(e.nativeEvent.contentOffset.x / screenWidth)
    if (idx !== activeImage && idx >= 0 && idx < images.length) {
      setActiveImage(idx)
    }
  }

  const selectThumb = (idx: number) => {
    setActiveImage(idx)
    galleryRef.current?.scrollTo({ x: idx * screenWidth, animated: true })
  }

  const handleAddToBag = async () => {
    if (!product) return
    await dispatch(addToBag({ product_id: product.id, quantity }))
    setAddedBanner(true)
    setTimeout(() => setAddedBanner(false), 2600)
  }

  if (!product && detailLoading) {
    return (
      <View style={[styles.screen, styles.center, { paddingTop: insets.top }]}>
        <ActivityIndicator color={colors.ink} />
      </View>
    )
  }

  if (!product) {
    return (
      <View style={[styles.screen, styles.center, { paddingTop: insets.top }]}>
        <Text style={styles.mutedText}>Product not found.</Text>
      </View>
    )
  }

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      {/* Clean top bar */}
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.topBtn}
          onPress={() => navigation.goBack()}
        >
          <Feather name="chevron-left" size={22} color={colors.ink} />
          <Text style={styles.topBtnText}>Back</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.topBtn}
          onPress={() => navigation.navigate("MainTabs", { screen: "Bag" })}
        >
          <Feather name="shopping-bag" size={18} color={colors.ink} />
          <Text style={styles.topBtnText}>Bag ({cartItemsCount})</Text>
        </TouchableOpacity>
      </View>

      {addedBanner && (
        <View style={styles.addedBanner}>
          <Text style={styles.addedBannerText}>
            Added {quantity} to your shopping bag
          </Text>
          <TouchableOpacity
            onPress={() => navigation.navigate("MainTabs", { screen: "Bag" })}
          >
            <Text style={styles.addedBannerLink}>VIEW BAG</Text>
          </TouchableOpacity>
        </View>
      )}

      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Multi-angle Image Gallery */}
        <View style={styles.galleryWrap}>
          <ScrollView
            ref={galleryRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={onGalleryScroll}
          >
            {images.length > 0 ? (
              images.map(img => (
                <View
                  key={img.id}
                  style={[styles.gallerySlide, { width: screenWidth }]}
                >
                  <Image
                    source={{ uri: resolveImageUrl(img.url, 1000) }}
                    style={styles.galleryImg}
                    resizeMode="cover"
                  />
                </View>
              ))
            ) : (
              <View style={[styles.gallerySlide, { width: screenWidth }]} />
            )}
          </ScrollView>

          {images.length > 1 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.thumbRow}
            >
              {images.map((img, idx) => (
                <TouchableOpacity
                  key={img.id}
                  onPress={() => selectThumb(idx)}
                  style={[
                    styles.thumbWrap,
                    idx === activeImage && styles.thumbActive,
                  ]}
                >
                  <Image
                    source={{ uri: resolveImageUrl(img.url, 240) }}
                    style={styles.thumbImg}
                    resizeMode="cover"
                  />
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </View>

        {/* Product Info */}
        <View style={styles.body}>
          <View style={styles.metaRow}>
            <Text style={styles.metaText}>{product.category_name || ""}</Text>
            <Text style={styles.metaText}>{product.sku || ""}</Text>
          </View>

          <Text style={styles.productName}>{product.name}</Text>

          <View style={styles.priceBar}>
            <View style={styles.priceGroup}>
              {product.on_sale ? (
                <>
                  <Text style={styles.salePrice}>
                    {formatMoney(product.price)}
                  </Text>
                  <Text style={styles.oldPrice}>
                    {formatMoney(product.regular_price)}
                  </Text>
                </>
              ) : (
                <Text style={styles.price}>{formatMoney(product.price)}</Text>
              )}
            </View>
            <Text style={styles.stockText}>
              {product.stock_status === "available"
                ? "In stock, ships within 24 hours"
                : "Currently unavailable"}
            </Text>
          </View>

          {/* Description */}
          {paragraphs.length > 0 && (
            <View style={styles.descWrap}>
              {paragraphs.map((p, idx) => (
                <Text key={idx} style={styles.descParagraph}>
                  {p}
                </Text>
              ))}
            </View>
          )}

          {/* Quantity + Add to bag */}
          <View style={styles.buyRow}>
            <View style={styles.qtyBox}>
              <TouchableOpacity
                style={styles.qtyBtn}
                onPress={() => setQuantity(q => Math.max(1, q - 1))}
              >
                <Text style={styles.qtySymbol}>-</Text>
              </TouchableOpacity>
              <Text style={styles.qtyValue}>{quantity}</Text>
              <TouchableOpacity
                style={styles.qtyBtn}
                onPress={() =>
                  setQuantity(q =>
                    Math.min(Math.max(1, product.stock_quantity || 10), q + 1)
                  )
                }
              >
                <Text style={styles.qtySymbol}>+</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              activeOpacity={0.85}
              style={[
                styles.addBtn,
                product.stock_status !== "available" && styles.btnDisabled,
              ]}
              disabled={product.stock_status !== "available"}
              onPress={handleAddToBag}
            >
              <Text style={styles.addBtnText}>ADD TO BAG</Text>
            </TouchableOpacity>
          </View>

          {/* Specifications */}
          {product.attributes && product.attributes.length > 0 && (
            <View style={styles.specSection}>
              <Text style={styles.specHeading}>PRODUCT DETAILS</Text>
              {product.attributes.map((attr, idx) => (
                <View key={idx} style={styles.specRow}>
                  <Text style={styles.specKey}>{attr.name}</Text>
                  <Text style={styles.specVal}>{attr.value}</Text>
                </View>
              ))}
            </View>
          )}

          {/* Service terms */}
          <View style={styles.serviceSection}>
            <View style={styles.specRow}>
              <Text style={styles.serviceKey}>Shipping</Text>
              <Text style={styles.serviceVal}>
                Complimentary standard shipping on orders over $150
              </Text>
            </View>
            <View style={styles.specRow}>
              <Text style={styles.serviceKey}>Returns</Text>
              <Text style={styles.serviceVal}>
                30-day returns in original unworn condition
              </Text>
            </View>
            <View style={styles.specRow}>
              <Text style={styles.serviceKey}>Warranty</Text>
              <Text style={styles.serviceVal}>
                Two-year hardware replacement coverage
              </Text>
            </View>
          </View>
        </View>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <View style={styles.relatedSection}>
            <View style={styles.relatedHead}>
              <Text style={styles.relatedTitle}>You may also like</Text>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.relatedScroll}
            >
              {relatedProducts.map(rel => (
                <ProductTile
                  key={rel.id}
                  product={rel}
                  width={175}
                  onPress={() =>
                    navigation.push("ProductDetail", {
                      productId: rel.id,
                      productName: rel.name,
                    })
                  }
                />
              ))}
            </ScrollView>
          </View>
        )}
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  center: {
    alignItems: "center",
    justifyContent: "center",
  },
  mutedText: {
    color: colors.inkMuted,
    fontSize: 14,
  },
  topBar: {
    height: 52,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  topBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    padding: 6,
  },
  topBtnText: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.ink,
  },
  addedBanner: {
    backgroundColor: colors.ink,
    paddingHorizontal: 18,
    paddingVertical: 11,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  addedBannerText: {
    color: colors.white,
    fontSize: 12,
  },
  addedBannerLink: {
    color: colors.white,
    fontSize: 11,
    fontWeight: "600",
    letterSpacing: 1,
    textDecorationLine: "underline",
  },
  galleryWrap: {
    backgroundColor: colors.bg,
  },
  gallerySlide: {
    aspectRatio: 4 / 4,
    backgroundColor: colors.surfacePhoto,
  },
  galleryImg: {
    width: "100%",
    height: "100%",
    zIndex: 1,
  },
  thumbRow: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    gap: 10,
  },
  thumbWrap: {
    width: 60,
    height: 60,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surfacePhoto,
    overflow: "hidden",
  },
  thumbActive: {
    borderWidth: 1.5,
    borderColor: colors.ink,
  },
  thumbImg: {
    width: "100%",
    height: "100%",
    zIndex: 1,
  },
  body: {
    paddingHorizontal: 18,
    paddingTop: 12,
  },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  metaText: {
    fontSize: 11,
    letterSpacing: 1,
    textTransform: "uppercase",
    color: colors.inkSubtle,
  },
  productName: {
    fontSize: 24,
    fontWeight: "500",
    letterSpacing: -0.5,
    lineHeight: 29,
    color: colors.ink,
    marginBottom: 12,
  },
  priceBar: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 8,
    paddingBottom: 16,
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  priceGroup: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 8,
  },
  price: {
    fontSize: 19,
    fontWeight: "500",
    color: colors.ink,
  },
  salePrice: {
    fontSize: 19,
    fontWeight: "600",
    color: colors.danger,
  },
  oldPrice: {
    fontSize: 15,
    color: "#999999",
    textDecorationLine: "line-through",
  },
  stockText: {
    fontSize: 12,
    color: colors.inkMuted,
  },
  descWrap: {
    gap: 10,
    marginBottom: 20,
  },
  descParagraph: {
    fontSize: 14,
    lineHeight: 22,
    color: colors.inkBody,
  },
  buyRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 28,
  },
  qtyBox: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.lineStrong,
    height: 48,
  },
  qtyBtn: {
    width: 38,
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  qtySymbol: {
    fontSize: 16,
    color: colors.ink,
  },
  qtyValue: {
    width: 34,
    textAlign: "center",
    fontSize: 14,
    fontWeight: "500",
    color: colors.ink,
  },
  addBtn: {
    flex: 1,
    height: 48,
    backgroundColor: colors.ink,
    alignItems: "center",
    justifyContent: "center",
  },
  btnDisabled: {
    opacity: 0.4,
  },
  addBtnText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 1.2,
  },
  specSection: {
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingTop: 18,
    marginBottom: 20,
  },
  specHeading: {
    fontSize: 11,
    fontWeight: "600",
    letterSpacing: 1,
    color: colors.ink,
    marginBottom: 10,
  },
  specRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  specKey: {
    fontSize: 13,
    color: colors.inkMuted,
  },
  specVal: {
    fontSize: 13,
    color: colors.ink,
    textAlign: "right",
    flexShrink: 1,
  },
  serviceSection: {
    borderTopWidth: 1,
    borderTopColor: colors.line,
    marginBottom: 12,
  },
  serviceKey: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.ink,
  },
  serviceVal: {
    fontSize: 13,
    color: colors.inkMuted,
    textAlign: "right",
    flex: 1,
  },
  relatedSection: {
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingTop: 24,
    marginTop: 16,
  },
  relatedHead: {
    paddingHorizontal: 18,
    marginBottom: 14,
  },
  relatedTitle: {
    fontSize: 17,
    fontWeight: "500",
    color: colors.ink,
  },
  relatedScroll: {
    paddingHorizontal: 18,
    gap: 14,
  },
})
