import { Feather } from "@expo/vector-icons"
import React, { useMemo, useState } from "react"
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { ProductTile } from "../components/ProductTile"
import { addToBag } from "../store/cartSlice"
import {
  loadCatalog,
  setSearchQuery,
  setSelectedCategory,
  setSortBy,
  SortOption,
} from "../store/catalogSlice"
import { useAppDispatch, useAppSelector } from "../store/hooks"
import { colors } from "../theme"

const SORT_OPTIONS: Array<{ id: SortOption; label: string }> = [
  { id: "featured", label: "Featured" },
  { id: "price_asc", label: "Price: Low" },
  { id: "price_desc", label: "Price: High" },
]

export const ShopScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const insets = useSafeAreaInsets()
  const dispatch = useAppDispatch()
  const {
    products,
    categories,
    loading,
    searchQuery,
    selectedCategoryId,
    sortBy,
  } = useAppSelector(s => s.catalog)
  const [toast, setToast] = useState("")

  const filteredProducts = useMemo(() => {
    let list = [...products]
    if (selectedCategoryId) {
      list = list.filter(p => p.category_id === selectedCategoryId)
    }
    const q = searchQuery.trim().toLowerCase()
    if (q) {
      list = list.filter(
        p =>
          p.name.toLowerCase().includes(q) ||
          (p.sku || "").toLowerCase().includes(q) ||
          (p.category_name || "").toLowerCase().includes(q)
      )
    }
    if (sortBy === "price_asc") {
      list.sort((a, b) => Number(a.price) - Number(b.price))
    } else if (sortBy === "price_desc") {
      list.sort((a, b) => Number(b.price) - Number(a.price))
    }
    return list
  }, [products, selectedCategoryId, searchQuery, sortBy])

  const handleQuickAdd = (productId: string, name: string) => {
    dispatch(addToBag({ product_id: productId, quantity: 1 }))
    setToast(`Added ${name} to bag`)
    setTimeout(() => setToast(""), 2000)
  }

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Catalog</Text>
        <Text style={styles.count}>
          {filteredProducts.length} item
          {filteredProducts.length === 1 ? "" : "s"}
        </Text>
      </View>

      {/* Search bar */}
      <View style={styles.searchWrap}>
        <Feather
          name="search"
          size={16}
          color={colors.inkSubtle}
          style={styles.searchIcon}
        />
        <TextInput
          style={styles.searchInput}
          placeholder="Search products"
          placeholderTextColor="#888888"
          value={searchQuery}
          onChangeText={t => dispatch(setSearchQuery(t))}
          returnKeyType="search"
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => dispatch(setSearchQuery(""))}>
            <Feather name="x" size={16} color={colors.inkMuted} />
          </TouchableOpacity>
        )}
      </View>

      {/* Category tabs */}
      <View style={styles.catBarWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.catBarContent}
        >
          <TouchableOpacity
            style={[
              styles.catTab,
              selectedCategoryId === null && styles.catTabActive,
            ]}
            onPress={() => dispatch(setSelectedCategory(null))}
          >
            <Text
              style={[
                styles.catTabText,
                selectedCategoryId === null && styles.catTabTextActive,
              ]}
            >
              All
            </Text>
          </TouchableOpacity>

          {categories.map(cat => {
            const active = selectedCategoryId === cat.id
            return (
              <TouchableOpacity
                key={cat.id}
                style={[styles.catTab, active && styles.catTabActive]}
                onPress={() => dispatch(setSelectedCategory(cat.id))}
              >
                <Text
                  style={[styles.catTabText, active && styles.catTabTextActive]}
                >
                  {cat.name}
                </Text>
              </TouchableOpacity>
            )
          })}
        </ScrollView>
      </View>

      {/* Sort bar */}
      <View style={styles.sortBar}>
        {SORT_OPTIONS.map(opt => {
          const active = sortBy === opt.id
          return (
            <TouchableOpacity
              key={opt.id}
              style={styles.sortBtn}
              onPress={() => dispatch(setSortBy(opt.id))}
            >
              <Text
                style={[styles.sortText, active && styles.sortTextActive]}
              >
                {opt.label}
              </Text>
            </TouchableOpacity>
          )
        })}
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
        {loading && filteredProducts.length === 0 ? (
          <View style={styles.centerBox}>
            <ActivityIndicator color={colors.ink} />
          </View>
        ) : filteredProducts.length === 0 ? (
          <View style={styles.centerBox}>
            <Text style={styles.emptyText}>
              No products matched your current filter.
            </Text>
            <TouchableOpacity
              style={styles.resetBtn}
              onPress={() => {
                dispatch(setSearchQuery(""))
                dispatch(setSelectedCategory(null))
              }}
            >
              <Text style={styles.resetBtnText}>RESET FILTERS</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.grid}>
            {filteredProducts.map(product => (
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
    alignItems: "baseline",
    justifyContent: "space-between",
    paddingTop: 14,
  },
  title: {
    fontSize: 22,
    fontWeight: "500",
    letterSpacing: -0.5,
    color: colors.ink,
  },
  count: {
    fontSize: 12,
    color: colors.inkSubtle,
  },
  searchWrap: {
    marginHorizontal: 18,
    marginTop: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.lineStrong,
    flexDirection: "row",
    alignItems: "center",
    height: 40,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: colors.ink,
    paddingVertical: 6,
  },
  catBarWrap: {
    flexShrink: 0,
    minHeight: 48,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
    marginTop: 10,
    justifyContent: "center",
  },
  catBarContent: {
    paddingHorizontal: 18,
    gap: 22,
    alignItems: "center",
  },
  catTab: {
    height: 48,
    justifyContent: "center",
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
  },
  catTabActive: {
    borderBottomColor: colors.ink,
  },
  catTabText: {
    fontSize: 11,
    lineHeight: 16,
    fontWeight: "500",
    letterSpacing: 1,
    textTransform: "uppercase",
    color: colors.inkMuted,
  },
  catTabTextActive: {
    color: colors.ink,
  },
  sortBar: {
    flexDirection: "row",
    paddingHorizontal: 18,
    paddingVertical: 10,
    gap: 18,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  sortBtn: {
    paddingVertical: 2,
  },
  sortText: {
    fontSize: 12,
    color: colors.inkSubtle,
  },
  sortTextActive: {
    color: colors.ink,
    fontWeight: "600",
    textDecorationLine: "underline",
  },
  toast: {
    backgroundColor: colors.ink,
    paddingVertical: 9,
    paddingHorizontal: 18,
  },
  toastText: {
    color: colors.white,
    fontSize: 12,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 112,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  centerBox: {
    paddingVertical: 56,
    alignItems: "center",
  },
  emptyText: {
    fontSize: 14,
    color: colors.inkMuted,
    marginBottom: 16,
  },
  resetBtn: {
    borderWidth: 1,
    borderColor: colors.ink,
    paddingHorizontal: 20,
    paddingVertical: 11,
  },
  resetBtnText: {
    fontSize: 11,
    fontWeight: "600",
    letterSpacing: 1,
    color: colors.ink,
  },
})
