import Router, { RouterContext } from "@koa/router"
import CezerinClient from "cezerin2-client"
import handlebars from "handlebars"
import jwt from "jsonwebtoken"
import { ObjectID } from "mongodb"
import { decodeUserLoginAuth, encodeUserLoginAuth } from "./lib/authHeader"
import { send } from "./lib/mailer"
import { db } from "./lib/mongo"
import serverSettings from "./lib/settings"
import { compare, hash } from "./lib/utils"
import OrderItemsService from "./services/orders/orderItems"
import EmailTemplatesService from "./services/settings/emailTemplates"
import SettingsService from "./services/settings/settings"

const ajaxRouter = new Router()
const TOKEN_PAYLOAD = { email: "store", scopes: ["admin"] }
const STORE_ACCESS_TOKEN = jwt.sign(TOKEN_PAYLOAD, serverSettings.jwtSecretKey)

const api = new CezerinClient({
  apiBaseUrl: serverSettings.apiBaseUrl,
  apiToken: STORE_ACCESS_TOKEN,
})

const DEFAULT_CACHE_CONTROL = "public, max-age=60"
const PRODUCTS_CACHE_CONTROL = "public, max-age=60"
const PRODUCT_DETAILS_CACHE_CONTROL = "public, max-age=60"

interface cookieOptions {
  maxAge: number
  httpOnly: true
  signed: true
  secure: boolean
  sameSite: "strict"
}

const getCartCookieOptions = (isHttps: boolean): cookieOptions => ({
  maxAge: 24 * 60 * 60 * 1000, // 24 hours
  httpOnly: true,
  signed: true,
  secure: isHttps,
  sameSite: "strict",
})

const getIP = (ctx: RouterContext) => {
  let { ip } = ctx

  if (ip && ip.includes(", ")) ip = ip.split(", ")[0]

  if (ip && ip.includes("::ffff:")) ip = ip.replace("::ffff:", "")

  return ip
}

const fillCartItemWithProductData = (products, cartItem) => {
  const product = products.find(p => p.id === cartItem.product_id)

  if (product) {
    cartItem.image_url =
      product.images && product.images.length > 0 ? product.images[0].url : null
    cartItem.path = product.path
    cartItem.stock_backorder = product.stock_backorder
    cartItem.stock_preorder = product.stock_preorder
    if (cartItem.variant_id && cartItem.variant_id.length > 0) {
      const variant = OrderItemsService.getVariantFromProduct(
        product,
        cartItem.variant_id
      )
      cartItem.stock_quantity = variant ? variant.stock_quantity : 0
    } else {
      cartItem.stock_quantity = product.stock_quantity
    }
  }

  return cartItem
}

const fillCartItems = async cartResponse => {
  const cart = cartResponse.json

  if (cart && cart.items && cart.items.length > 0) {
    const productIds = cart.items.map(item => item.product_id)
    const { json } = await api.products.list({
      ids: productIds,
      fields:
        "images,enabled,stock_quantity,variants,path,stock_backorder,stock_preorder",
    })

    const newCartItem = cart.items.map(cartItem =>
      fillCartItemWithProductData(json.data, cartItem)
    )

    cartResponse.json.items = newCartItem
    return cartResponse
  }
  return cartResponse
}

ajaxRouter.get("/products", async ctx => {
  const filter = ctx.query
  filter.enabled = "true"

  const { status, json } = await api.products.list(filter)

  ctx.body = json
  ctx.status = status
  ctx.set("Cache-Control", PRODUCTS_CACHE_CONTROL)
})

ajaxRouter.get("/products/:id", async ctx => {
  const { status, json } = await api.products.retrieve(ctx.params.id)

  ctx.body = json
  ctx.status = status
  ctx.set("Cache-Control", PRODUCT_DETAILS_CACHE_CONTROL)
})

const getOrderId = (ctx: RouterContext) =>
  ctx.cookies.get("order_id") || ctx.get("x-order-id") || undefined

ajaxRouter.get("/categories", async ctx => {
  const { status, json } = await api.productCategories.list({ enabled: true })
  ctx.body = json
  ctx.status = status
  ctx.set("Cache-Control", DEFAULT_CACHE_CONTROL)
})

ajaxRouter.get("/cart", async ctx => {
  const orderID = getOrderId(ctx)
  if (orderID) {
    const cartResponse = await api.orders.retrieve(orderID)

    const { status, json } = await fillCartItems(cartResponse)

    if (json) json.browser = undefined
    ctx.body = json
    ctx.status = status
  } else {
    ctx.body = null
    ctx.status = 200
  }
})

ajaxRouter.post("/reset-password", async ctx => {
  const passwordHash = ctx.request.body?.password
    ? await hash(ctx.request.body.password)
    : ""

  const data = {
    status: false,
    id: null,
    verified: false,
  }

  const userID =
    "token" in ctx.request.body
      ? decodeUserLoginAuth(ctx.request.body.token)
      : decodeUserLoginAuth(ctx.request.body.id).userID.userID

  const filter = {
    id: userID,
  }
  const customerDraft = {
    password: passwordHash,
  }

  // update customer password after checking customer id
  if ("id" in ctx.request.body) {
    const { status } = await api.customers.update(userID, customerDraft)

    data.status = true
    data.id = userID
    data.verified = true

    ctx.body = data
    ctx.status = status

    return false
  }

  // TODO: Spelling mistake
  if ("name" in userID && userID.name.indexOf("JsonWebTokenErro") !== -1) {
    ctx.body = data
    return false
  }

  // if customer email exists send status back
  const { status, json } = await api.customers.list(filter)
  if (json.total_count > 0) {
    data.status = true
    data.id = encodeUserLoginAuth(userID)
  }

  ctx.body = data
  ctx.status = status
})

ajaxRouter.post("/forgot-password", async ctx => {
  const filter = {
    email: ctx.request.body.email.toLowerCase(),
  }
  const data = {
    status: true,
  }

  // send forgot password email
  const sendEmail = async userID => {
    const countryCode = undefined
    const emailTemp = await EmailTemplatesService.getEmailTemplate(
      `forgot_password_${serverSettings.language}`
    )

    handlebars.registerHelper("forgot_password_link", obj => {
      const url = `${serverSettings.storeBaseUrl}${
        countryCode !== undefined ? `/${countryCode}/` : "/"
      }reset-password?token=${encodeUserLoginAuth(userID)}`
      let text = emailTemp.link
      if (text === undefined) {
        text = url
      }
      return new handlebars.SafeString(
        `<a style="position: relative;text-transform: uppercase;border: 1px solid #ccc;color: #000;padding: 5px;text-decoration: none;" value="${text}" href="${url}"> ${text} </a>`
      )
    })

    const bodyTemplate = handlebars.compile(emailTemp.body)
    const settings = SettingsService.getSettings()

    await send({
      to: ctx.request.body.email,
      subject: `${emailTemp.subject} ${settings.store_name}`,
      html: bodyTemplate({
        shop_name: settings.store_name,
      }),
    })

    ctx.body = data
  }

  // check if customer exists
  await api.customers.list(filter).then(async ({ status, json }) => {
    if (json.total_count < 1) {
      data.status = false
      ctx.body = data
      ctx.status = status
      return false
    }
    await sendEmail(json.data[0].id)
  })
})

ajaxRouter.post("/customer-account", async ctx => {
  const customerData: any = {
    token: "",
    authenticated: false,
    customer_settings: null,
    order_statuses: null,
  }

  if (ctx.request.body.token) {
    customerData.token = decodeUserLoginAuth(ctx.request.body.token)
    if (customerData.token.userID !== undefined) {
      const userID = JSON.stringify(customerData.token.userID).replace(
        /["']/g,
        ""
      )

      const filter = {
        customer_id: userID,
      }

      // retrieve customer data
      await api.customers.retrieve(userID).then(({ json }) => {
        customerData.customer_settings = json
        customerData.customer_settings.password = ""
        customerData.token = encodeUserLoginAuth(userID)
        customerData.authenticated = true
      })

      // retrieve orders data
      await api.orders.list(filter).then(({ status, json }) => {
        customerData.order_statuses = json
        ctx.body = JSON.stringify(customerData)
        ctx.status = status
      })
    }
  }
})

ajaxRouter.post("/login", async ctx => {
  const customerData = {
    token: "",
    authenticated: false,
    loggedin_failed: false,
    customer_settings: null,
    order_statuses: null,
    cartLayer:
      ctx.request.body.cartLayer !== undefined
        ? ctx.request.body.cartLayer
        : false,
  }

  // check if customer exists in database and grant or denie access
  const result = await db
    .collection("customers")
    .find({ email: ctx.request.body.email.toLowerCase() })
    .limit(1)
    .next()

  if (!result) {
    await api.customers.list().then(({ status }) => {
      customerData.loggedin_failed = true
      ctx.body = JSON.stringify(customerData)
      ctx.status = status
    })
    return
  }

  const customerPassword = result.password
  const inputPassword = ctx.request.body.password

  const out = await compare(inputPassword, customerPassword)

  if (out === true) {
    customerData.token = encodeUserLoginAuth(result._id)
    customerData.authenticated = true

    await api.customers.retrieve(result._id).then(async ({ json }) => {
      customerData.customer_settings = json
      customerData.customer_settings.password = ""

      const filter = {
        customer_id: json.id,
      }

      await api.orders.list(filter).then(({ status, json }) => {
        customerData.order_statuses = json
        ctx.body = JSON.stringify(customerData)
        ctx.status = status
      })
    })

    return
  }

  customerData.loggedin_failed = true
  ctx.body = JSON.stringify(customerData)
  ctx.status = 200
})

ajaxRouter.post("/register", async ctx => {
  // set data for response
  const data = {
    status: false,
    isRightToken: true,
    isCustomerSaved: false,
  }
  const filter = {
    email: ctx.request.body.email,
  }

  // check if url params contains token
  const requestToken =
    "token" in ctx.request.body ? ctx.request.body.token : false

  if (requestToken && !data.status) {
    const requestTokenArray = requestToken.split("xXx")

    // if requestToken array has no splitable part response token is wrong
    if (requestTokenArray.length < 2) {
      data.isRightToken = false
      ctx.body = data
      ctx.status = 200
      return false
    }

    // decode token parts and check if valid email is the second part of them
    const firstName = await decodeUserLoginAuth(requestTokenArray[0]).userID
    const lastName = await decodeUserLoginAuth(requestTokenArray[1]).userID
    const eMail = await decodeUserLoginAuth(requestTokenArray[2]).userID
    const passWord = requestTokenArray[3]

    if (
      requestTokenArray.length < 1 ||
      !/^(([^<>()\[\]\\.,;:\s@"]+(\.[^<>()\[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/.test(
        eMail
      )
    ) {
      data.isRightToken = false
      ctx.body = data
      ctx.status = 200
      return false
    }

    // check once if customer email is existig in database
    filter.email = eMail
    await api.customers.list(filter).then(({ json }) => {
      if (json.total_count > 0) {
        data.isCustomerSaved = true
        return false
      }
    })

    const customerDraft = {
      full_name: `${firstName} ${lastName}`,
      first_name: firstName,
      last_name: lastName,
      email: eMail.toLowerCase(),
      password: await hash(passWord),
    }

    // create new customer in database
    await api.customers.create(customerDraft)

    data.isCustomerSaved = true
    ctx.body = data
    ctx.status = 200
    return true
  }

  // Direct registration without SMTP double opt-in
  if (!requestToken) {
    const email = (ctx.request.body?.email || "").trim().toLowerCase()
    const firstName = (ctx.request.body?.first_name || "").trim()
    const lastName = (ctx.request.body?.last_name || "").trim()
    const mobile = (ctx.request.body?.mobile || "").trim()
    const password = ctx.request.body?.password || ""

    if (!email || !password) {
      ctx.body = data
      ctx.status = 400
      return false
    }

    const { status, json } = await api.customers.list({ email })
    if (json.total_count > 0) {
      ctx.body = data
      ctx.status = status
      return false
    }

    const customerDraft = {
      full_name: `${firstName} ${lastName}`.trim(),
      first_name: firstName,
      last_name: lastName,
      email,
      mobile,
      password: await hash(password),
    }

    await api.customers.create(customerDraft)

    data.isCustomerSaved = true
    ctx.body = data
    ctx.status = 200
    return true
  }
})

ajaxRouter.put("/customer-account", async ctx => {
  const customerData = ctx.request.body || {}
  const decoded = decodeUserLoginAuth(customerData.token)
  if (!decoded || !decoded.userID) {
    ctx.status = 401
    ctx.body = { authenticated: false, error: "Unauthorized" }
    return
  }

  const userID = JSON.stringify(decoded.userID).replace(/["']/g, "")
  const userObjectID = new ObjectID(userID)

  const inputPassword = customerData.password
  const shouldUpdatePassword =
    typeof inputPassword === "string" &&
    inputPassword.trim().length > 0 &&
    inputPassword !== "*******"
  const hashPassword = shouldUpdatePassword
    ? await hash(inputPassword)
    : undefined

  const firstName = (customerData.first_name || "").trim()
  const lastName = (customerData.last_name || "").trim()
  const nextEmail = (customerData.email || "").trim().toLowerCase()

  const customerDraftObj: any = {
    date_updated: new Date(),
  }

  if (firstName || lastName) {
    customerDraftObj.first_name = firstName
    customerDraftObj.last_name = lastName
    customerDraftObj.full_name = `${firstName} ${lastName}`.trim()
  }
  if (customerData.mobile !== undefined) {
    customerDraftObj.mobile = String(customerData.mobile || "").trim()
  }
  if (customerData.gender !== undefined) {
    customerDraftObj.gender = String(customerData.gender || "").trim()
  }
  if (customerData.birthdate !== undefined) {
    customerDraftObj.birthdate = customerData.birthdate
      ? new Date(customerData.birthdate)
      : null
  }
  if (customerData.note !== undefined) {
    customerDraftObj.note = String(customerData.note || "").trim()
  }
  if (
    customerData.billing_address !== undefined ||
    customerData.shipping_address !== undefined
  ) {
    const existing = await db
      .collection("customers")
      .findOne({ _id: userObjectID }, { projection: { addresses: 1 } })
    const prevAddresses = Array.isArray(existing?.addresses)
      ? existing.addresses
      : []
    const billing =
      customerData.billing_address !== undefined
        ? customerData.billing_address
        : prevAddresses[0] || {}
    const shipping =
      customerData.shipping_address !== undefined
        ? customerData.shipping_address
        : prevAddresses[1] || prevAddresses[0] || {}
    customerDraftObj.addresses = [billing, shipping]
  }
  if (hashPassword) {
    customerDraftObj.password = hashPassword
  }

  if (nextEmail) {
    const duplicate = await db.collection("customers").countDocuments({
      _id: { $ne: userObjectID },
      email: nextEmail,
    })
    if (duplicate === 0) {
      customerDraftObj.email = nextEmail
    }
  }

  await db
    .collection("customers")
    .updateOne({ _id: userObjectID }, { $set: customerDraftObj })

  const [{ json: updatedCustomer }, { status, json: ordersJson }] =
    await Promise.all([
      api.customers.retrieve(userID),
      api.orders.list({ customer_id: userID }),
    ])

  if (updatedCustomer) {
    updatedCustomer.password = ""
  }

  ctx.status = status || 200
  ctx.body = {
    token: encodeUserLoginAuth(userID),
    authenticated: true,
    saved: true,
    customer_settings: updatedCustomer,
    order_statuses: ordersJson,
  }
})

ajaxRouter.post("/cart/items", async ctx => {
  const isHttps = ctx.protocol === "https"
  const cartCookieOptions = getCartCookieOptions(isHttps)

  const orderID = getOrderId(ctx)
  const item = ctx.request.body
  if (orderID) {
    await api.orders.items
      .create(orderID, item)
      .then(cartResponse => fillCartItems(cartResponse))
      .then(({ status, json }) => {
        ctx.body = json
        ctx.status = status
      })
  } else {
    const orderDraft: any = {
      draft: true,
      referrer_url: ctx.cookies.get("referrer_url"),
      landing_url: ctx.cookies.get("landing_url"),
      browser: {
        ip: getIP(ctx),
        user_agent: ctx.get("user-agent"),
      },
      shipping_address: {},
    }

    const settingsResponse = await api.settings.retrieve()

    const storeSettings = settingsResponse.json

    orderDraft.shipping_address.address1 =
      storeSettings.default_shipping_address1
    orderDraft.shipping_address.address2 =
      storeSettings.default_shipping_address2
    orderDraft.shipping_address.country = storeSettings.default_shipping_country
    orderDraft.shipping_address.state = storeSettings.default_shipping_state
    orderDraft.shipping_address.city = storeSettings.default_shipping_city
    orderDraft.item_tax_included = storeSettings.tax_included
    orderDraft.tax_rate = storeSettings.tax_rate

    const orderResponse = await api.orders.create(orderDraft)
    const orderId = orderResponse.json?.id
    ctx.cookies.set("order_id", orderId, cartCookieOptions)

    await api.orders.items
      .create(orderId, item)
      .then(cartResponse => fillCartItems(cartResponse))
      .then(({ status, json }) => {
        ctx.body = json
        ctx.status = status
      })
  }
})

ajaxRouter.delete("/cart/items/:item_id", async ctx => {
  const orderID = getOrderId(ctx)
  const { item_id: itemID } = ctx.params

  if (orderID && itemID) {
    const cartResponse = await api.orders.items.delete(orderID, itemID)

    const { status, json } = await fillCartItems(cartResponse)

    ctx.body = json
    ctx.status = status
  }
})

ajaxRouter.put("/cart/items/:item_id", async ctx => {
  const orderID = getOrderId(ctx)
  const { item_id: itemID } = ctx.params
  const item = ctx.request.body

  if (orderID && itemID) {
    const cartResponse = await api.orders.items.update(orderID, itemID, item)

    const { status, json } = await fillCartItems(cartResponse)

    ctx.body = json
    ctx.status = status
  }
})

ajaxRouter.put("/cart/checkout", async ctx => {
  const orderID = getOrderId(ctx)

  if (orderID) {
    const cartResponse = await api.orders.checkout(orderID)

    const { status, json } = await fillCartItems(cartResponse)

    let paths = ""
    // generate pdp landing url for the ordered product. More than 1 product in ordered will return comma separated url.
    ;[].slice.call(json.items).forEach(items => {
      paths +=
        json.items.length < 2
          ? `${serverSettings.storeBaseUrl}${items.path}`
          : `${serverSettings.storeBaseUrl}${items.path},`
    })
    const data = {
      landing_url: paths,
    }
    api.orders.update(orderID, data)

    ctx.cookies.set("order_id")
    ctx.body = json
    ctx.status = status
  }
})

ajaxRouter.put("/cart", async ctx => {
  const cartData = ctx.request.body
  const { shipping_address: shippingAddress, billing_address: billingAddress } =
    cartData
  const orderID = getOrderId(ctx)
  if (orderID) {
    if (shippingAddress) {
      await api.orders.updateShippingAddress(orderID, shippingAddress)
    }
    if (billingAddress) {
      await api.orders.updateBillingAddress(orderID, billingAddress)
    }

    const cartResponse = await api.orders.update(orderID, cartData)

    const { status, json } = await fillCartItems(cartResponse)

    ctx.body = json
    ctx.status = status
  }
})

ajaxRouter.put("/cart/shipping_address", async ctx => {
  const orderID = ctx.cookies.get("order_id")

  if (orderID) {
    const cartResponse = await api.orders.updateShippingAddress(
      orderID,
      ctx.request.body
    )

    const { status, json } = await fillCartItems(cartResponse)

    ctx.body = json
    ctx.status = status
  }
})

ajaxRouter.put("/cart/billing_address", async ctx => {
  const orderID = ctx.cookies.get("order_id")

  if (orderID) {
    const cartResponse = await api.orders.updateBillingAddress(
      orderID,
      ctx.request.body
    )
    const { status, json } = await fillCartItems(cartResponse)

    ctx.body = json
    ctx.status = status
  }
})

ajaxRouter.post("/cart/charge", async ctx => {
  const orderID = ctx.cookies.get("order_id")

  if (orderID) {
    const { client } = api.orders
    const chargeResponse = await client.post(`/orders/${orderID}/charge`)

    ctx.body = chargeResponse.json
    ctx.status = chargeResponse.status
  }
})

ajaxRouter.get("/pages", async ctx => {
  const { status, json } = await api.pages.list(ctx.query)

  ctx.body = json
  ctx.status = status
  ctx.set("Cache-Control", DEFAULT_CACHE_CONTROL)
})

ajaxRouter.get("/pages/:id", async ctx => {
  const { status, json } = await api.pages.retrieve(ctx.params.id)

  ctx.body = json
  ctx.status = status
  ctx.set("Cache-Control", DEFAULT_CACHE_CONTROL)
})

ajaxRouter.get("/sitemap", async ctx => {
  let result = null
  const filter = ctx.query
  filter.enabled = "true"

  const sitemapResponse = await api.sitemap.retrieve(filter)
  if (sitemapResponse.status !== 404 || sitemapResponse.json) {
    result = sitemapResponse.json

    if (result.type === "product") {
      const productResponse = await api.products.retrieve(result.resource)
      result.data = productResponse.json
    } else if (result.type === "page") {
      const pageResponse = await api.pages.retrieve(result.resource)
      result.data = pageResponse.json
    }
  }

  ctx.body = result
  ctx.status = sitemapResponse.status
  ctx.set("Cache-Control", DEFAULT_CACHE_CONTROL)
})

ajaxRouter.get("/payment_methods", async ctx => {
  const filter = {
    enabled: true,
    order_id: getOrderId(ctx),
  }
  const { status, json } = await api.paymentMethods.list(filter)

  const methods = json.map(item => {
    delete item.conditions
    return item
  })

  ctx.body = methods
  ctx.status = status
})

ajaxRouter.get("/shipping_methods", async ctx => {
  const filter = {
    enabled: true,
    order_id: getOrderId(ctx),
  }
  const { status, json } = await api.shippingMethods.list(filter)

  ctx.body = json
  ctx.status = status
})

ajaxRouter.get("/payment_form_settings", async ctx => {
  const orderID = ctx.cookies.get("order_id")
  if (orderID) {
    const { status, json } = await api.orders.getPaymentFormSettings(orderID)

    ctx.body = json
    ctx.status = status
  }
})

// ============================================================================
// Admin Authentication & Dashboard Statistics API (Storefront-integrated)
// ============================================================================

const ensureDefaultAdmin = async () => {
  if (!db) return
  const count = await db.collection("admins").countDocuments({})
  if (count === 0) {
    await db.collection("admins").insertOne({
      name: "Store Administrator",
      first_name: "Store",
      last_name: "Administrator",
      email: "admin@aurastore.dev",
      mobile: "+213 550 00 00 00",
      gender: "",
      birthdate: null,
      note: "",
      addresses: [],
      role: "admin",
      password: await hash("Admin123!"),
      date_created: new Date(),
    })
  }
}

const verifyAdminRequest = (ctx: RouterContext) => {
  const auth = ctx.get("authorization") || ""
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : ""
  if (!token) {
    ctx.status = 401
    ctx.body = { authenticated: false, error: "Admin authentication required" }
    return null
  }
  try {
    const decoded: any = jwt.verify(token, serverSettings.jwtSecretKey)
    if (!decoded || decoded.role !== "admin") {
      ctx.status = 403
      ctx.body = { authenticated: false, error: "Forbidden" }
      return null
    }
    return decoded
  } catch {
    ctx.status = 401
    ctx.body = { authenticated: false, error: "Session expired" }
    return null
  }
}

ajaxRouter.post("/admin/login", async ctx => {
  await ensureDefaultAdmin()
  const email = String(ctx.request.body?.email || "")
    .trim()
    .toLowerCase()
  const password = String(ctx.request.body?.password || "")

  if (!email || !password) {
    ctx.status = 400
    ctx.body = { authenticated: false, error: "Email and password are required." }
    return
  }

  const admin = await db.collection("admins").findOne({ email })
  if (!admin) {
    ctx.status = 401
    ctx.body = { authenticated: false, error: "Invalid administrator credentials." }
    return
  }

  const valid = await compare(password, admin.password)
  if (!valid) {
    ctx.status = 401
    ctx.body = { authenticated: false, error: "Invalid administrator credentials." }
    return
  }

  const payload = {
    adminId: admin._id.toString(),
    email: admin.email,
    name: admin.name,
    role: "admin",
  }
  const token = jwt.sign(payload, serverSettings.jwtSecretKey, {
    expiresIn: "24h",
  })

  ctx.status = 200
  ctx.body = {
    authenticated: true,
    token,
    admin: {
      id: admin._id.toString(),
      name: admin.name,
      first_name: admin.first_name || (admin.name || "").split(" ")[0] || "",
      last_name:
        admin.last_name ||
        (admin.name || "").split(" ").slice(1).join(" ") ||
        "",
      email: admin.email,
      mobile: admin.mobile || "",
      gender: admin.gender || "",
      birthdate: admin.birthdate || null,
      note: admin.note || "",
      addresses: Array.isArray(admin.addresses) ? admin.addresses : [],
      date_created: admin.date_created || new Date(),
      role: admin.role,
    },
  }
})

ajaxRouter.get("/admin/profile", async ctx => {
  const decoded = verifyAdminRequest(ctx)
  if (!decoded) return

  const admin = await db
    .collection("admins")
    .findOne({ _id: new ObjectID(decoded.adminId) })
  if (!admin) {
    ctx.status = 404
    ctx.body = { error: "Administrator not found" }
    return
  }

  const ordersRes = await api.orders.list({ email: admin.email, limit: 100 })
  const orders = (ordersRes.json?.data || []).filter(o => o.draft !== true)

  ctx.status = 200
  ctx.body = {
    authenticated: true,
    isAdmin: true,
    customer_settings: {
      id: admin._id.toString(),
      full_name:
        admin.name ||
        `${admin.first_name || ""} ${admin.last_name || ""}`.trim(),
      first_name: admin.first_name || (admin.name || "").split(" ")[0] || "",
      last_name:
        admin.last_name ||
        (admin.name || "").split(" ").slice(1).join(" ") ||
        "",
      email: admin.email,
      mobile: admin.mobile || "",
      gender: admin.gender || "",
      birthdate: admin.birthdate || null,
      note: admin.note || "",
      addresses: Array.isArray(admin.addresses) ? admin.addresses : [],
      date_created: admin.date_created || new Date(),
      role: admin.role || "admin",
      password: "",
    },
    order_statuses: { total_count: orders.length, data: orders },
  }
})

ajaxRouter.put("/admin/profile", async ctx => {
  const decoded = verifyAdminRequest(ctx)
  if (!decoded) return

  const body = ctx.request.body || {}
  const adminObjectID = new ObjectID(decoded.adminId)
  const existing = await db.collection("admins").findOne({ _id: adminObjectID })
  if (!existing) {
    ctx.status = 404
    ctx.body = { error: "Administrator not found" }
    return
  }

  const firstName = (body.first_name ?? existing.first_name ?? "").trim()
  const lastName = (body.last_name ?? existing.last_name ?? "").trim()
  const fullName = `${firstName} ${lastName}`.trim() || existing.name
  const nextEmail = String(body.email || existing.email)
    .trim()
    .toLowerCase()

  const updateDoc: any = {
    first_name: firstName,
    last_name: lastName,
    name: fullName,
    date_updated: new Date(),
  }

  if (body.mobile !== undefined) updateDoc.mobile = String(body.mobile || "").trim()
  if (body.gender !== undefined) updateDoc.gender = String(body.gender || "").trim()
  if (body.birthdate !== undefined) {
    updateDoc.birthdate = body.birthdate ? new Date(body.birthdate) : null
  }
  if (body.note !== undefined) updateDoc.note = String(body.note || "").trim()

  if (body.billing_address !== undefined || body.shipping_address !== undefined) {
    const prevAddresses = Array.isArray(existing.addresses)
      ? existing.addresses
      : []
    const billing =
      body.billing_address !== undefined
        ? body.billing_address
        : prevAddresses[0] || {}
    const shipping =
      body.shipping_address !== undefined
        ? body.shipping_address
        : prevAddresses[1] || prevAddresses[0] || {}
    updateDoc.addresses = [billing, shipping]
  }

  if (
    typeof body.password === "string" &&
    body.password.trim().length >= 6 &&
    body.password !== "*******"
  ) {
    updateDoc.password = await hash(body.password)
  }

  if (nextEmail && nextEmail !== existing.email) {
    const dup = await db.collection("admins").countDocuments({
      _id: { $ne: adminObjectID },
      email: nextEmail,
    })
    if (dup === 0) {
      updateDoc.email = nextEmail
    }
  }

  await db
    .collection("admins")
    .updateOne({ _id: adminObjectID }, { $set: updateDoc })

  const updated = await db.collection("admins").findOne({ _id: adminObjectID })
  const newToken = jwt.sign(
    {
      adminId: updated._id.toString(),
      email: updated.email,
      name: updated.name,
      role: "admin",
    },
    serverSettings.jwtSecretKey,
    { expiresIn: "24h" }
  )

  const ordersRes = await api.orders.list({ email: updated.email, limit: 100 })
  const orders = (ordersRes.json?.data || []).filter(o => o.draft !== true)

  ctx.status = 200
  ctx.body = {
    authenticated: true,
    saved: true,
    isAdmin: true,
    token: newToken,
    admin: {
      id: updated._id.toString(),
      name: updated.name,
      email: updated.email,
      role: updated.role || "admin",
    },
    customer_settings: {
      id: updated._id.toString(),
      full_name: updated.name,
      first_name: updated.first_name || "",
      last_name: updated.last_name || "",
      email: updated.email,
      mobile: updated.mobile || "",
      gender: updated.gender || "",
      birthdate: updated.birthdate || null,
      note: updated.note || "",
      addresses: Array.isArray(updated.addresses) ? updated.addresses : [],
      date_created: updated.date_created || new Date(),
      role: updated.role || "admin",
      password: "",
    },
    order_statuses: { total_count: orders.length, data: orders },
  }
})

ajaxRouter.get("/admin/stats", async ctx => {
  const admin = verifyAdminRequest(ctx)
  if (!admin) return

  const [productsRes, categoriesRes, ordersRes, customersRes, shippingRes] =
    await Promise.all([
      api.products.list({ limit: 200 }),
      api.productCategories.list(),
      api.orders.list({ limit: 200 }),
      api.customers.list({ limit: 200 }),
      api.shippingMethods.list(),
    ])

  const products = productsRes.json?.data || []
  const categories = Array.isArray(categoriesRes.json) ? categoriesRes.json : []
  const allOrders = ordersRes.json?.data || []
  const orders = allOrders.filter(o => o.draft !== true)
  const customers = customersRes.json?.data || []
  const shippingMethods = Array.isArray(shippingRes.json) ? shippingRes.json : []

  const totalRevenue = orders.reduce(
    (sum, o) => sum + Number(o.grand_total || 0),
    0
  )
  const totalOrders = orders.length
  const paidOrders = orders.filter(o => o.paid === true).length
  const deliveredOrders = orders.filter(o => o.delivered === true).length
  const pendingOrders = orders.filter(
    o => !o.delivered && !o.cancelled && !o.closed
  ).length
  const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0

  const totalProducts = products.length
  const totalInventoryUnits = products.reduce(
    (sum, p) => sum + Number(p.stock_quantity || 0),
    0
  )
  const totalInventoryValue = products.reduce(
    (sum, p) => sum + Number(p.price || 0) * Number(p.stock_quantity || 0),
    0
  )
  const lowStockProducts = products
    .filter(p => Number(p.stock_quantity || 0) <= 10)
    .sort((a, b) => Number(a.stock_quantity || 0) - Number(b.stock_quantity || 0))
    .map(p => ({
      id: p.id,
      sku: p.sku,
      name: p.name,
      category_name: p.category_name,
      price: p.price,
      stock_quantity: p.stock_quantity,
      image: p.images?.[0]?.url || "",
    }))

  // Category breakdown (products count, stock units, catalog value, order revenue)
  const productCatMap: Record<string, string> = {}
  products.forEach(p => {
    productCatMap[p.id] = p.category_id
  })

  const revByCat: Record<string, number> = {}
  const unitsSoldByCat: Record<string, number> = {}
  orders.forEach(o => {
    ;(o.items || []).forEach(item => {
      const cid = productCatMap[item.product_id]
      if (cid) {
        revByCat[cid] = (revByCat[cid] || 0) + Number(item.price_total || 0)
        unitsSoldByCat[cid] =
          (unitsSoldByCat[cid] || 0) + Number(item.quantity || 0)
      }
    })
  })

  const categoryBreakdown = categories.map(cat => {
    const catProducts = products.filter(p => p.category_id === cat.id)
    const stockUnits = catProducts.reduce(
      (sum, p) => sum + Number(p.stock_quantity || 0),
      0
    )
    const catalogValue = catProducts.reduce(
      (sum, p) => sum + Number(p.price || 0) * Number(p.stock_quantity || 0),
      0
    )
    return {
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      productCount: catProducts.length,
      stockUnits,
      catalogValue,
      revenue: revByCat[cat.id] || 0,
      unitsSold: unitsSoldByCat[cat.id] || 0,
    }
  })

  // Price distribution across catalog
  const priceBuckets = [
    { label: "Under $150", count: 0 },
    { label: "$150 – $299", count: 0 },
    { label: "$300 – $499", count: 0 },
    { label: "$500+", count: 0 },
  ]
  products.forEach(p => {
    const pr = Number(p.price || 0)
    if (pr < 150) priceBuckets[0].count += 1
    else if (pr < 300) priceBuckets[1].count += 1
    else if (pr < 500) priceBuckets[2].count += 1
    else priceBuckets[3].count += 1
  })

  const recentOrders = orders.slice(0, 6).map(o => ({
    id: o.id,
    number: o.number,
    date_placed: o.date_placed || o.date_created,
    customer_name:
      o.shipping_address?.full_name ||
      `${o.first_name || ""} ${o.last_name || ""}`.trim() ||
      o.email,
    email: o.email,
    items_count: (o.items || []).reduce(
      (sum, i) => sum + Number(i.quantity || 0),
      0
    ),
    grand_total: o.grand_total,
    paid: Boolean(o.paid),
    delivered: Boolean(o.delivered),
    cancelled: Boolean(o.cancelled),
  }))

  ctx.status = 200
  ctx.body = {
    summary: {
      totalRevenue,
      totalOrders,
      paidOrders,
      deliveredOrders,
      pendingOrders,
      avgOrderValue,
      totalProducts,
      lowStockCount: lowStockProducts.length,
      totalInventoryUnits,
      totalInventoryValue,
      totalCustomers: customers.length,
      activeShippingMethods: shippingMethods.filter(m => m.enabled).length,
    },
    categoryBreakdown,
    priceBuckets,
    lowStockProducts,
    recentOrders,
  }
})

ajaxRouter.get("/admin/orders", async ctx => {
  const admin = verifyAdminRequest(ctx)
  if (!admin) return

  const { status, json } = await api.orders.list({ limit: 200 })
  const orders = (json?.data || []).filter(o => o.draft !== true)
  ctx.status = status || 200
  ctx.body = { total_count: orders.length, data: orders }
})

ajaxRouter.put("/admin/orders/:id/status", async ctx => {
  const admin = verifyAdminRequest(ctx)
  if (!admin) return

  const body = ctx.request.body || {}
  const update: any = {}
  if (typeof body.paid === "boolean") update.paid = body.paid
  if (typeof body.delivered === "boolean") update.delivered = body.delivered
  if (typeof body.cancelled === "boolean") update.cancelled = body.cancelled
  if (typeof body.closed === "boolean") update.closed = body.closed

  const { status, json } = await api.orders.update(ctx.params.id, update)
  ctx.status = status || 200
  ctx.body = json
})

ajaxRouter.get("/admin/products", async ctx => {
  const admin = verifyAdminRequest(ctx)
  if (!admin) return

  const [productsRes, categoriesRes] = await Promise.all([
    api.products.list({ limit: 200 }),
    api.productCategories.list(),
  ])
  ctx.status = 200
  ctx.body = {
    products: productsRes.json?.data || [],
    categories: Array.isArray(categoriesRes.json) ? categoriesRes.json : [],
  }
})

ajaxRouter.post("/admin/products", async ctx => {
  const admin = verifyAdminRequest(ctx)
  if (!admin) return

  const body = ctx.request.body || {}
  const { status, json } = await api.products.create({
    name: body.name,
    sku: body.sku,
    category_id: body.category_id,
    regular_price: Number(body.regular_price || 0),
    sale_price: Number(body.sale_price || 0),
    stock_quantity: Number(body.stock_quantity || 0),
    description: body.description || "",
    enabled: body.enabled !== false,
  })
  ctx.status = status || 200
  ctx.body = json
})

ajaxRouter.put("/admin/products/:id", async ctx => {
  const admin = verifyAdminRequest(ctx)
  if (!admin) return

  const { status, json } = await api.products.update(
    ctx.params.id,
    ctx.request.body || {}
  )
  ctx.status = status || 200
  ctx.body = json
})

ajaxRouter.delete("/admin/products/:id", async ctx => {
  const admin = verifyAdminRequest(ctx)
  if (!admin) return

  await api.products.delete(ctx.params.id)
  ctx.status = 200
  ctx.body = { deleted: true }
})

ajaxRouter.get("/admin/customers", async ctx => {
  const admin = verifyAdminRequest(ctx)
  if (!admin) return

  const { status, json } = await api.customers.list({ limit: 200 })
  const sanitized = (json?.data || []).map(c => {
    const copy = { ...c }
    delete copy.password
    return copy
  })
  ctx.status = status || 200
  ctx.body = { total_count: sanitized.length, data: sanitized }
})

ajaxRouter.get("/admin/shipping", async ctx => {
  const admin = verifyAdminRequest(ctx)
  if (!admin) return

  const { status, json } = await api.shippingMethods.list()
  ctx.status = status || 200
  ctx.body = json
})

ajaxRouter.put("/admin/shipping/:id", async ctx => {
  const admin = verifyAdminRequest(ctx)
  if (!admin) return

  const { status, json } = await api.shippingMethods.update(
    ctx.params.id,
    ctx.request.body || {}
  )
  ctx.status = status || 200
  ctx.body = json
})

export default ajaxRouter
