import React from "react"
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { resolveImageUrl } from "../services/api"
import { removeFromBag, setItemQuantity } from "../store/cartSlice"
import { useAppDispatch, useAppSelector } from "../store/hooks"
import { colors, formatMoney } from "../theme"

export const BagScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const insets = useSafeAreaInsets()
  const dispatch = useAppDispatch()
  const { cart } = useAppSelector(s => s.cart)

  const items = cart?.items || []
  const subtotal = Number(cart?.subtotal || 0)
  const itemCount = items.reduce((sum, i) => sum + Number(i.quantity || 0), 0)

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Shopping bag</Text>
        <Text style={styles.count}>
          {itemCount} item{itemCount === 1 ? "" : "s"}
        </Text>
      </View>

      {items.length === 0 ? (
        <View style={styles.emptyWrap}>
          <Text style={styles.emptyTitle}>Your bag is empty</Text>
          <Text style={styles.emptyCopy}>
            Explore the collection and add objects to your bag to continue.
          </Text>
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() => navigation.navigate("Shop")}
          >
            <Text style={styles.primaryBtnText}>BROWSE COLLECTION</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {items.map(item => {
            const img = resolveImageUrl(
              item.image_url || item.product_image?.[0]?.url,
              300
            )
            return (
              <View key={item.id} style={styles.itemRow}>
                <TouchableOpacity
                  onPress={() =>
                    navigation.navigate("ProductDetail", {
                      productId: item.product_id,
                      productName: item.name,
                    })
                  }
                  style={styles.thumbBox}
                >
                  {img ? (
                    <Image
                      source={{ uri: img }}
                      style={styles.thumbImg}
                      resizeMode="cover"
                    />
                  ) : null}
                </TouchableOpacity>

                <View style={styles.itemBody}>
                  <View style={styles.itemTop}>
                    <Text style={styles.itemName} numberOfLines={2}>
                      {item.name}
                    </Text>
                    <Text style={styles.itemTotal}>
                      {formatMoney(item.price_total)}
                    </Text>
                  </View>

                  <Text style={styles.unitPrice}>
                    {formatMoney(item.price)} each
                  </Text>

                  <View style={styles.itemControls}>
                    <View style={styles.qtyBox}>
                      <TouchableOpacity
                        style={styles.qtyBtn}
                        onPress={() =>
                          dispatch(
                            setItemQuantity({
                              itemId: item.id,
                              quantity: Number(item.quantity) - 1,
                            })
                          )
                        }
                      >
                        <Text style={styles.qtySym}>-</Text>
                      </TouchableOpacity>
                      <Text style={styles.qtyVal}>{item.quantity}</Text>
                      <TouchableOpacity
                        style={styles.qtyBtn}
                        onPress={() =>
                          dispatch(
                            setItemQuantity({
                              itemId: item.id,
                              quantity: Number(item.quantity) + 1,
                            })
                          )
                        }
                      >
                        <Text style={styles.qtySym}>+</Text>
                      </TouchableOpacity>
                    </View>

                    <TouchableOpacity
                      onPress={() => dispatch(removeFromBag(item.id))}
                    >
                      <Text style={styles.removeText}>Remove</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )
          })}

          <View style={styles.summary}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Subtotal</Text>
              <Text style={styles.summaryValue}>{formatMoney(subtotal)}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Shipping</Text>
              <Text style={styles.summaryValue}>Selected at checkout</Text>
            </View>
            <View style={[styles.summaryRow, styles.summaryTotalRow]}>
              <Text style={styles.summaryTotalLabel}>Estimated total</Text>
              <Text style={styles.summaryTotalValue}>
                {formatMoney(subtotal)}
              </Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.checkoutBtn}
              onPress={() => navigation.navigate("Checkout")}
            >
              <Text style={styles.primaryBtnText}>PROCEED TO CHECKOUT</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      )}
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
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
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
  emptyWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    paddingBottom: 90,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "500",
    color: colors.ink,
    marginBottom: 8,
  },
  emptyCopy: {
    fontSize: 14,
    color: colors.inkMuted,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 24,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingBottom: 120,
  },
  itemRow: {
    flexDirection: "row",
    gap: 14,
    paddingVertical: 18,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  thumbBox: {
    width: 84,
    height: 105,
    backgroundColor: colors.surfacePhoto,
    borderWidth: 1,
    borderColor: colors.photoBorder,
    overflow: "hidden",
  },
  thumbImg: {
    width: "100%",
    height: "100%",
    zIndex: 1,
  },
  itemBody: {
    flex: 1,
    justifyContent: "space-between",
  },
  itemTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
  },
  itemName: {
    flex: 1,
    fontSize: 14,
    fontWeight: "500",
    color: colors.ink,
    lineHeight: 19,
  },
  itemTotal: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.ink,
  },
  unitPrice: {
    fontSize: 12,
    color: colors.inkSubtle,
    marginTop: 4,
  },
  itemControls: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 12,
  },
  qtyBox: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.lineStrong,
    height: 34,
  },
  qtyBtn: {
    width: 30,
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  qtySym: {
    fontSize: 15,
    color: colors.ink,
  },
  qtyVal: {
    width: 28,
    textAlign: "center",
    fontSize: 13,
    color: colors.ink,
  },
  removeText: {
    fontSize: 12,
    color: colors.inkMuted,
    textDecorationLine: "underline",
  },
  summary: {
    marginTop: 24,
    paddingTop: 18,
    borderTopWidth: 1,
    borderTopColor: colors.ink,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 7,
  },
  summaryLabel: {
    fontSize: 14,
    color: colors.inkMuted,
  },
  summaryValue: {
    fontSize: 14,
    color: colors.ink,
  },
  summaryTotalRow: {
    borderTopWidth: 1,
    borderTopColor: colors.line,
    marginTop: 8,
    paddingTop: 14,
  },
  summaryTotalLabel: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.ink,
  },
  summaryTotalValue: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.ink,
  },
  primaryBtn: {
    backgroundColor: colors.ink,
    paddingHorizontal: 26,
    paddingVertical: 14,
    alignItems: "center",
  },
  checkoutBtn: {
    marginTop: 20,
    backgroundColor: colors.ink,
    paddingVertical: 15,
    alignItems: "center",
  },
  primaryBtnText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 1.2,
  },
})
