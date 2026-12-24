# AURA Store — Mobile E-Commerce Application

**Student:** BENZINA MOHAMED

---

## Application Description

**AURA Store Mobile** is a cross-platform React Native e-commerce application that adapts the full-stack AURA Store web storefront (`tpdev3-4`) to mobile. Built around a monochrome editorial design language and a frosted-glass floating bottom dock, the app connects directly to the shared Node.js / Koa / MongoDB backend so customers can browse products, filter by category, inspect multi-angle product details, manage a persistent shopping bag, choose shipping and payment methods at checkout, and manage their personal profile and order history.

---

## Technologies Used

- **Mobile Framework:** React Native (`0.88.2`) & Expo (`~58.1.5`) with TypeScript
- **State Management:** Redux Toolkit (`@reduxjs/toolkit`, `react-redux`)
- **Navigation:** React Navigation v7 (`@react-navigation/native`, `@react-navigation/bottom-tabs`, `@react-navigation/native-stack`)
- **UI & Native Modules:** `expo-blur` (frosted-glass bottom dock), `@expo/vector-icons` (Feather icons), `react-native-safe-area-context`, `react-native-screens`
- **Local Persistence:** `@react-native-async-storage/async-storage` (cart `order_id` and customer JWT session)
- **Backend & Database (shared with `tpdev3-4`):** Node.js, Koa REST/AJAX API (`:3001`), MongoDB 5.0, and Sharp WebP image resizing (`:3000`)

---

## API Used

The mobile app communicates with the shared e-commerce backend at `http://<host>:3001/ajax` (and loads product & editorial photography from `http://<host>:3000`).

| Endpoint | Method | Purpose |
| --- | --- | --- |
| `/ajax/products` | `GET` | Fetch product catalog (supports `limit`, `category_id`, `search`, `sort`, `ids`) |
| `/ajax/products/:id` | `GET` | Fetch single product details, gallery images, specifications, and related product IDs |
| `/ajax/categories` | `GET` | Fetch enabled product categories |
| `/ajax/cart` | `GET`, `PUT` | Retrieve or update active cart (shipping/billing address, contact, shipping & payment methods) using `X-Order-Id` |
| `/ajax/cart/items` | `POST` | Add a product to the shopping bag (creates draft order if none exists) |
| `/ajax/cart/items/:itemId` | `PUT`, `DELETE` | Update item quantity or remove an item from the bag |
| `/ajax/cart/checkout` | `PUT` | Finalize checkout and convert draft cart into a completed order |
| `/ajax/shipping_methods` | `GET` | Fetch available shipping options (`Standard Ground`, `Express Courier`, `Same-Day`, `Studio Pickup`) |
| `/ajax/payment_methods` | `GET` | Fetch available payment options (`Cash on Delivery`, `Card on Delivery / Bank Transfer`) |
| `/ajax/register` | `POST` | Direct customer registration with `scrypt`-hashed password |
| `/ajax/login` | `POST` | Customer authentication returning a signed JWT token and profile |
| `/ajax/customer-account` | `POST`, `PUT` | Retrieve or update customer personal information, addresses, and order history |

---

## Main Features

- **Editorial Home Screen:** Swipeable hero carousel, horizontal category strip, featured 2-column product grid with quick `ADD` actions, dual category lookbook panels, and pull-to-refresh.
- **Product List & Catalog (`Shop` tab):** Live search across product names, SKUs, and categories; horizontal category tabs (`All`, `Premium Audio`, `Wearables`, `Desk & Workspace`, `Everyday Carry`); and price sorting (`Featured`, `Price: Low`, `Price: High`).
- **Product Details:** Swipeable multi-angle image gallery with thumbnail strip, sale/regular pricing, full product description, quantity stepper + `Add to bag`, technical specification table, shipping/returns/warranty info, and a horizontal **You may also like** shelf.
- **Shopping Bag & Checkout:** Persistent bag synced with MongoDB, live item count badge on the bottom dock, quantity steppers, item removal, full checkout form pre-filled from the user's profile, 4 shipping tiers with live total calculation, 2 payment methods, and an order confirmation receipt.
- **Customer Authentication & Personal Info Portal:** Customer Sign In and Create Account screens with show/hide password toggle, plus a signed-in account portal with tabs for **Personal info** (name, email, mobile, gender, date of birth, delivery preferences, optional password update), **Shipping & addresses** (shipping/billing address manager + available shipping options directory), and **Order history**.
- **Glassy Floating Bottom Dock:** Custom translucent `BlurView` floating bottom navigation bar built with React Navigation.

---

## Screenshots

Captured on a **Pixel 9 Pro** Android emulator running Expo Go:

### Home & Product List

| Home Screen | Product List (Catalog) |
| :---: | :---: |
| ![Home Screen](./screenshots/01-home.png) | ![Product List](./screenshots/02-product-list.png) |

### Product Details

| Product Gallery & Overview | Specifications & Related Products |
| :---: | :---: |
| ![Product Details](./screenshots/03-product-details.png) | ![Product Specifications](./screenshots/04-product-specs.png) |

### Shopping Bag, Checkout & Customer Account

| Shopping Bag | Checkout & Shipping Options | Customer Login / Account |
| :---: | :---: | :---: |
| ![Shopping Bag](./screenshots/05-bag.png) | ![Checkout & Shipping](./screenshots/06-checkout.png) | ![Customer Account](./screenshots/07-account.png) |

---

## Instructions for Running the Application

### 1. Start the Shared Backend & Database (`tpdev3-4`)

Make sure MongoDB (`localhost:27017`), the API server (`http://localhost:3001`), and the storefront image server (`http://localhost:3000`) from `tpdev3-4` are running first.

### 2. Install Mobile Dependencies

```bash
cd mobileapp
npm install --legacy-peer-deps
```

### 3. Launch the Mobile App

- **Android Emulator (uses `10.0.2.2` automatically to reach host `:3001` and `:3000`):**
  ```bash
  npm run android
  ```

- **Physical Phone via Expo Go (same Wi-Fi network):**
  Set `EXPO_PUBLIC_API_HOST` to your computer's local LAN IP address before starting Expo:
  ```bash
  EXPO_PUBLIC_API_HOST=192.168.1.X npx expo start
  ```
  Then scan the QR code with the **Expo Go** app.

- **iOS Simulator (macOS):**
  ```bash
  npm run ios
  ```

- **Web Preview (mobile viewport):**
  ```bash
  npm run web
  ```
