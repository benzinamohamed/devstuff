import { Feather } from "@expo/vector-icons"
import React, { useState } from "react"
import {
  ActivityIndicator,
  Dimensions,
  Image,
  NativeScrollEvent,
  NativeSyntheticEvent,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { ProductTile } from "../components/ProductTile"
import { resolveAssetUrl } from "../services/api"
import { addToBag } from "../store/cartSlice"
import { loadCatalog, setSelectedCategory } from "../store/catalogSlice"
import { useAppDispatch, useAppSelector } from "../store/hooks"
import { colors } from "../theme"

const HERO_SLIDES = [
  {
    id: "h1",
    image: "slide8.jpg",
    title: "Engineered for everyday use",
    description:
      "Personal audio, desk instruments, and carry goods crafted from durable materials.",
    cta: "SHOP COLLECTION",
    categorySlug: "premium-audio",
  },
  {
    id: "h2",
    image: "slide9.jpg",
    title: "Workspace objects with clear form",
    description:
      "Anodized mechanical keyboards, walnut stands, and tools designed for long studio sessions.",
    cta: "EXPLORE WORKSPACE",
    categorySlug: "desk-workspace",
  },
  {
    id: "h3",
    image: "slide7.jpg",
    title: "Carry essentials built to last",
    description:
      "Full-grain leather packs, polarized titanium eyewear, and compact rangefinder optics.",
    cta: "VIEW EVERYDAY CARRY",
    categorySlug: "everyday-carry",
  },
]

export const HomeScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const insets = useSafeAreaInsets()
  const dispatch = useAppDispatch()
  const { products, categories, loading } = useAppSelector(s => s.catalog)
  const [heroIndex, setHeroIndex] = useState(0)
  const [toast, setToast] = useState("")
  const screenWidth = Dimensions.get("window").width

  const featuredProducts = products.slice(0, 12)

  const handleOpenCategory = (slug?: string) => {
    const match = categories.find(c => c.slug === slug)
    dispatch(setSelectedCategory(match ? match.id : null))
    navigation.navigate("Shop")
  }

  const handleQuickAdd = (productId: string, productName: string) => {
    dispatch(addToBag({ product_id: productId, quantity: 1 }))
    setToast(`Added ${productName} to bag`)
    setTimeout(() => setToast(""), 2200)
  }

  const onHeroScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const idx = Math.round(e.nativeEvent.contentOffset.x / screenWidth)
    if (idx !== heroIndex && idx >= 0 && idx < HERO_SLIDES.length) {
      setHeroIndex(idx)
    }
  }

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      {/* Single-row editorial top bar */}
      <View style={styles.header}>
        <Text style={styles.brandWordmark}>AURA</Text>
        <TouchableOpacity
          style={styles.headerIconBtn}
          onPress={() => {
            dispatch(setSelectedCategory(null))
            navigation.navigate("Shop")
          }}
          accessibilityLabel="Search products"
        >
          <Feather name="search" size={19} color={colors.ink} />
        </TouchableOpacity>
      </View>

      {toast ? (
        <View style={styles.toast}>
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      ) : null}

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={() => {
              dispatch(loadCatalog())
            }}
            tintColor={colors.ink}
          />
        }
      >
        {/* Full-bleed editorial Hero Carousel */}
        <View style={styles.heroWrap}>
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={onHeroScroll}
          >
            {HERO_SLIDES.map(slide => (
              <View
                key={slide.id}
                style={[styles.heroSlide, { width: screenWidth }]}
              >
                <Image
                  source={{ uri: resolveAssetUrl(slide.image) }}
                  style={styles.heroImage}
                  resizeMode="cover"
                />
                <View style={styles.heroScrim}>
                  <Text style={styles.heroTitle}>{slide.title}</Text>
                  <Text style={styles.heroDescription}>
                    {slide.description}
                  </Text>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    style={styles.heroCta}
                    onPress={() => handleOpenCategory(slide.categorySlug)}
                  >
                    <Text style={styles.heroCtaText}>{slide.cta}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </ScrollView>

          <View style={styles.heroBars}>
            {HERO_SLIDES.map((s, idx) => (
              <View
                key={s.id}
                style={[
                  styles.heroBar,
                  idx === heroIndex && styles.heroBarActive,
                ]}
              />
            ))}
          </View>
        </View>

        {/* Quick Category Strip */}
        {categories.length > 0 && (
          <View style={styles.catStripWrap}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.catStrip}
            >
              {categories.map(cat => (
                <TouchableOpacity
                  key={cat.id}
                  style={styles.catLink}
                  onPress={() => handleOpenCategory(cat.slug)}
                >
                  <Text style={styles.catLinkText}>{cat.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Featured Collection Grid */}
        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <Text style={styles.sectionTitle}>Featured collection</Text>
            <TouchableOpacity onPress={() => handleOpenCategory()}>
              <Text style={styles.sectionLink}>VIEW ALL</Text>
            </TouchableOpacity>
          </View>

          {loading && featuredProducts.length === 0 ? (
            <View style={styles.loaderWrap}>
              <ActivityIndicator color={colors.ink} />
            </View>
          ) : (
            <View style={styles.grid}>
              {featuredProducts.map(product => (
                <ProductTile
                  key={product.id}
                  product={product}
                  onPress={() =>
                    navigation.navigate("ProductDetail", {
                      productId: product.id,
                      productName: product.name,
                    })
                  }
                  onQuickAdd={() => handleQuickAdd(product.id, product.name)}
                />
              ))}
            </View>
          )}
        </View>

        {/* Dual Editorial Category Lookbook */}
        <View style={styles.lookbookSection}>
          <TouchableOpacity
            activeOpacity={0.9}
            style={styles.lookbookPanel}
            onPress={() => handleOpenCategory("premium-audio")}
          >
            <Image
              source={{ uri: resolveAssetUrl("cat-audio.jpg") }}
              style={styles.lookbookImg}
              resizeMode="cover"
            />
            <View style={styles.lookbookScrim}>
              <Text style={styles.lookbookTitle}>Premium Audio</Text>
              <Text style={styles.lookbookCta}>EXPLORE CATEGORY</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.9}
            style={styles.lookbookPanel}
            onPress={() => handleOpenCategory("desk-workspace")}
          >
            <Image
              source={{ uri: resolveAssetUrl("cat-workspace.jpg") }}
              style={styles.lookbookImg}
              resizeMode="cover"
            />
            <View style={styles.lookbookScrim}>
              <Text style={styles.lookbookTitle}>Desk and Workspace</Text>
              <Text style={styles.lookbookCta}>EXPLORE CATEGORY</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Stark Obsidian Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerBrand}>AURA</Text>
          <Text style={styles.footerAbout}>
            Personal audio, workspace instruments, and everyday carry objects
            built with anodized aluminum, titanium, and full-grain leather.
          </Text>
          <Text style={styles.footerMeta}>Algiers, Algeria</Text>
          <Text style={styles.footerMeta}>sales@aurastore.dev</Text>
        </View>
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    height: 54,
    paddingHorizontal: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
    backgroundColor: colors.bg,
  },
  brandWordmark: {
    fontSize: 17,
    fontWeight: "600",
    letterSpacing: 4.5,
    color: colors.ink,
  },
  headerIconBtn: {
    padding: 6,
  },
  toast: {
    backgroundColor: colors.ink,
    paddingVertical: 10,
    paddingHorizontal: 18,
  },
  toastText: {
    color: colors.white,
    fontSize: 12,
    letterSpacing: 0.3,
  },
  scrollContent: {
    paddingBottom: 112,
  },
  heroWrap: {
    position: "relative",
    backgroundColor: colors.ink,
  },
  heroSlide: {
    height: 430,
    position: "relative",
    backgroundColor: colors.ink,
  },
  heroImage: {
    width: "100%",
    height: "100%",
    zIndex: 1,
  },
  heroScrim: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    zIndex: 2,
    backgroundColor: "rgba(10, 10, 10, 0.45)",
    justifyContent: "flex-end",
    paddingHorizontal: 20,
    paddingBottom: 42,
  },
  heroTitle: {
    color: colors.white,
    fontSize: 27,
    fontWeight: "500",
    lineHeight: 32,
    letterSpacing: -0.6,
    marginBottom: 10,
    maxWidth: 310,
  },
  heroDescription: {
    color: "rgba(255, 255, 255, 0.88)",
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 20,
    maxWidth: 320,
  },
  heroCta: {
    backgroundColor: colors.white,
    alignSelf: "flex-start",
    paddingHorizontal: 22,
    paddingVertical: 13,
  },
  heroCtaText: {
    color: colors.ink,
    fontSize: 11,
    fontWeight: "600",
    letterSpacing: 1.2,
  },
  heroBars: {
    position: "absolute",
    bottom: 16,
    left: 20,
    flexDirection: "row",
    gap: 8,
  },
  heroBar: {
    width: 24,
    height: 2,
    backgroundColor: "rgba(255, 255, 255, 0.38)",
  },
  heroBarActive: {
    backgroundColor: colors.white,
  },
  catStripWrap: {
    flexShrink: 0,
    minHeight: 48,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
    justifyContent: "center",
  },
  catStrip: {
    paddingHorizontal: 18,
    gap: 22,
    alignItems: "center",
  },
  catLink: {
    height: 48,
    justifyContent: "center",
  },
  catLinkText: {
    fontSize: 11,
    lineHeight: 16,
    fontWeight: "500",
    letterSpacing: 1,
    textTransform: "uppercase",
    color: colors.inkMuted,
  },
  section: {
    paddingHorizontal: 18,
    paddingTop: 28,
  },
  sectionHead: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
    paddingBottom: 12,
    marginBottom: 18,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "500",
    letterSpacing: -0.3,
    color: colors.ink,
  },
  sectionLink: {
    fontSize: 11,
    fontWeight: "500",
    letterSpacing: 1,
    color: colors.ink,
    textDecorationLine: "underline",
  },
  loaderWrap: {
    paddingVertical: 48,
    alignItems: "center",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  lookbookSection: {
    paddingHorizontal: 18,
    paddingTop: 8,
    gap: 14,
  },
  lookbookPanel: {
    width: "100%",
    aspectRatio: 4 / 3,
    backgroundColor: colors.surfacePhoto,
    overflow: "hidden",
    position: "relative",
  },
  lookbookImg: {
    width: "100%",
    height: "100%",
    zIndex: 1,
  },
  lookbookScrim: {
    position: "absolute",
    inset: 0,
    zIndex: 2,
    backgroundColor: "rgba(10, 10, 10, 0.34)",
    justifyContent: "flex-end",
    padding: 20,
  },
  lookbookTitle: {
    color: colors.white,
    fontSize: 21,
    fontWeight: "500",
    letterSpacing: -0.4,
    marginBottom: 6,
  },
  lookbookCta: {
    color: colors.white,
    fontSize: 11,
    fontWeight: "500",
    letterSpacing: 1.1,
    textDecorationLine: "underline",
  },
  footer: {
    marginTop: 36,
    backgroundColor: colors.footerBg,
    paddingHorizontal: 20,
    paddingTop: 32,
    paddingBottom: 42,
  },
  footerBrand: {
    color: colors.white,
    fontSize: 16,
    fontWeight: "600",
    letterSpacing: 4.5,
    marginBottom: 12,
  },
  footerAbout: {
    color: "#a3a3a3",
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 16,
  },
  footerMeta: {
    color: "#a3a3a3",
    fontSize: 12,
    lineHeight: 20,
  },
})
