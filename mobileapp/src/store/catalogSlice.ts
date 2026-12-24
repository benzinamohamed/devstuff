import { createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit"
import { api, Category, Product } from "../services/api"

export type SortOption = "featured" | "price_asc" | "price_desc"

interface CatalogState {
  products: Product[]
  categories: Category[]
  selectedProduct: Product | null
  relatedProducts: Product[]
  loading: boolean
  detailLoading: boolean
  error: string | null
  searchQuery: string
  selectedCategoryId: string | null
  sortBy: SortOption
}

const initialState: CatalogState = {
  products: [],
  categories: [],
  selectedProduct: null,
  relatedProducts: [],
  loading: false,
  detailLoading: false,
  error: null,
  searchQuery: "",
  selectedCategoryId: null,
  sortBy: "featured",
}

export const loadCatalog = createAsyncThunk("catalog/load", async () => {
  const [productsRes, categories] = await Promise.all([
    api.fetchProducts({ limit: 50 }),
    api.fetchCategories(),
  ])
  return {
    products: productsRes.data || [],
    categories: Array.isArray(categories) ? categories : [],
  }
})

export const loadProductDetail = createAsyncThunk(
  "catalog/loadDetail",
  async (productId: string) => {
    const product = await api.fetchProductById(productId)
    let related: Product[] = []
    if (product.related_product_ids && product.related_product_ids.length > 0) {
      const relRes = await api.fetchProducts({
        ids: product.related_product_ids,
        limit: 4,
      })
      related = relRes.data || []
    }
    return { product, related }
  }
)

const catalogSlice = createSlice({
  name: "catalog",
  initialState,
  reducers: {
    setSearchQuery(state, action: PayloadAction<string>) {
      state.searchQuery = action.payload
    },
    setSelectedCategory(state, action: PayloadAction<string | null>) {
      state.selectedCategoryId = action.payload
    },
    setSortBy(state, action: PayloadAction<SortOption>) {
      state.sortBy = action.payload
    },
  },
  extraReducers: builder => {
    builder
      .addCase(loadCatalog.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(loadCatalog.fulfilled, (state, action) => {
        state.loading = false
        state.products = action.payload.products
        state.categories = action.payload.categories
      })
      .addCase(loadCatalog.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message || "Failed to load catalog"
      })
      .addCase(loadProductDetail.pending, state => {
        state.detailLoading = true
      })
      .addCase(loadProductDetail.fulfilled, (state, action) => {
        state.detailLoading = false
        state.selectedProduct = action.payload.product
        state.relatedProducts = action.payload.related
      })
      .addCase(loadProductDetail.rejected, state => {
        state.detailLoading = false
      })
  },
})

export const { setSearchQuery, setSelectedCategory, setSortBy } =
  catalogSlice.actions
export default catalogSlice.reducer
