import { MongoClient } from "mongodb"
import winston from "winston"
import "./lib/logger"
import { mongodbConnection } from "./lib/settings"

const mongoPathName = new URL(mongodbConnection).pathname
const dbName = mongoPathName.substring(mongoPathName.lastIndexOf("/") + 1)

const CONNECT_OPTIONS = {
  useNewUrlParser: true,
}

const DEFAULT_LANGUAGE = "english"

const addPage = async (db, pageObject) => {
  const count = await db
    .collection("pages")
    .countDocuments({ slug: pageObject.slug })
  const docExists = +count > 0
  if (!docExists) {
    await db.collection("pages").insertOne(pageObject)
    winston.info(`- Added page: /${pageObject.slug}`)
  }
}

const addAllPages = async db => {
  await addPage(db, {
    slug: "",
    meta_title: "Home",
    enabled: true,
    is_system: true,
  })
  await addPage(db, {
    slug: "checkout",
    meta_title: "Checkout",
    enabled: true,
    is_system: true,
  })
  await addPage(db, {
    slug: "checkout-success",
    meta_title: "Thank You!",
    enabled: true,
    is_system: true,
  })
  await addPage(db, {
    slug: "about",
    meta_title: "About AURA Store",
    content:
      "<h1>About AURA Store</h1><p>AURA Store is a full-stack e-commerce platform built on the MERN monorepo architecture, continuing the IBM Design Language & Carbon v11 identity introduced in TP2.</p>",
    enabled: true,
    is_system: false,
  })
  await addPage(db, {
    slug: "tos",
    meta_title: "Terms of Service",
    content:
      "<h1>Terms of Service</h1><p>Standard terms of service for AURA Store orders, warranty coverage, and returns.</p>",
    enabled: true,
    is_system: false,
  })
  await addPage(db, {
    slug: "privacy-policy",
    meta_title: "Privacy Policy",
    content:
      "<h1>Privacy Policy</h1><p>AURA Store respects customer privacy and handles order and account data securely.</p>",
    enabled: true,
    is_system: false,
  })
  await addPage(db, {
    slug: "login",
    meta_title: "Login",
    enabled: true,
    is_system: true,
  })
  await addPage(db, {
    slug: "register",
    meta_title: "Register",
    enabled: true,
    is_system: true,
  })
  await addPage(db, {
    slug: "customer-account",
    meta_title: "Customer Account",
    enabled: true,
    is_system: true,
  })
  await addPage(db, {
    slug: "forgot-password",
    meta_title: "Forgot Password",
    enabled: true,
    is_system: true,
  })
  await addPage(db, {
    slug: "reset-password",
    meta_title: "Reset Password",
    enabled: true,
    is_system: true,
  })
}

const addAllProducts = async db => {
  const productCategoriesCount = await db
    .collection("productCategories")
    .countDocuments({})

  const productsCount = await db.collection("products").countDocuments({})

  const productsNotExists = productCategoriesCount === 0 && productsCount === 0

  if (productsNotExists) {
    const catAudio = await db.collection("productCategories").insertOne({
      name: "Premium Audio",
      slug: "premium-audio",
      image: "",
      parent_id: null,
      enabled: true,
    })

    const catWearables = await db.collection("productCategories").insertOne({
      name: "Wearables",
      slug: "wearables",
      image: "",
      parent_id: null,
      enabled: true,
    })

    const catWorkspace = await db.collection("productCategories").insertOne({
      name: "Desk & Workspace",
      slug: "desk-workspace",
      image: "",
      parent_id: null,
      enabled: true,
    })

    const catLifestyle = await db.collection("productCategories").insertOne({
      name: "Everyday Carry",
      slug: "everyday-carry",
      image: "",
      parent_id: null,
      enabled: true,
    })

    await db.collection("products").insertOne({
      name: "AcousticPro Studio Wireless",
      slug: "acousticpro-studio-wireless",
      sku: "PROD-001",
      category_id: catAudio.insertedId,
      regular_price: 349,
      sale_price: 299,
      stock_quantity: 18,
      enabled: true,
      discontinued: false,
      description:
        "Precision engineered 40mm titanium drivers deliver transcendent acoustics with 4-tier adaptive active noise cancellation.",
      attributes: [
        { name: "Brand", value: "AURA Audio" },
        { name: "Driver", value: "40mm Titanium" },
      ],
    })

    await db.collection("products").insertOne({
      name: "Chronos Horizon Smartwatch",
      slug: "chronos-horizon-smartwatch",
      sku: "PROD-002",
      category_id: catWearables.insertedId,
      regular_price: 429,
      sale_price: 389,
      stock_quantity: 12,
      enabled: true,
      discontinued: false,
      description:
        "Forged from aerospace-grade titanium with an always-on 1.43-inch AMOLED sapphire crystal touchscreen.",
      attributes: [
        { name: "Brand", value: "Chronos" },
        { name: "Material", value: "Grade 5 Titanium" },
      ],
    })

    await db.collection("products").insertOne({
      name: "Lumio Minimal Mechanical Keyboard",
      slug: "lumio-minimal-mechanical-keyboard",
      sku: "PROD-003",
      category_id: catWorkspace.insertedId,
      regular_price: 219,
      sale_price: 179,
      stock_quantity: 24,
      enabled: true,
      discontinued: false,
      description:
        "Gasket-mounted hot-swap wireless mechanical keyboard with CNC-machined anodized aluminum chassis.",
      attributes: [
        { name: "Brand", value: "Lumio" },
        { name: "Layout", value: "75% Compact" },
      ],
    })

    await db.collection("products").insertOne({
      name: "Terra Leather Everyday Pack",
      slug: "terra-leather-everyday-pack",
      sku: "PROD-004",
      category_id: catLifestyle.insertedId,
      regular_price: 290,
      sale_price: 245,
      stock_quantity: 8,
      enabled: true,
      discontinued: false,
      description:
        "Handcrafted full-grain vegetable-tanned leather 22L commuter pack with padded 16-inch laptop compartment.",
      attributes: [
        { name: "Brand", value: "Terra" },
        { name: "Capacity", value: "22L" },
      ],
    })

    winston.info("- Added AURA Store categories and products")
  }
}

const addOrderConfirmationEmailTemplates = async db => {
  const emailTemplatesCount = await db
    .collection("emailTemplates")
    .countDocuments({ name: "order_confirmation" })
  const emailTemplatesNotExists = emailTemplatesCount === 0
  if (emailTemplatesNotExists) {
    await db.collection("emailTemplates").insertOne({
      name: "order_confirmation",
      subject: "Order confirmation",
      body: `<div>
			<div><b>Order number</b>: {{number}}</div>
			<div><b>Shipping method</b>: {{shipping_method}}</div>
			<div><b>Payment method</b>: {{payment_method}}</div>
		  
			<div style="width: 100%; margin-top: 20px;">
			  Shipping to<br /><br />
			  <b>Full name</b>: {{shipping_address.full_name}}<br />
			  <b>Address 1</b>: {{shipping_address.address1}}<br />
			  <b>Address 2</b>: {{shipping_address.address2}}<br />
			  <b>Postal code</b>: {{shipping_address.postal_code}}<br />
			  <b>City</b>: {{shipping_address.city}}<br />
			  <b>State</b>: {{shipping_address.state}}<br />
			  <b>Phone</b>: {{shipping_address.phone}}
			</div>
		  
			<table style="width: 100%; margin-top: 20px;">
			  <tr>
				<td style="width: 40%; padding: 10px 0px; border-top: 1px solid #ccc; border-bottom: 1px solid #ccc; text-align: left;">Item</td>
				<td style="width: 25%; padding: 10px 0px; border-top: 1px solid #ccc; border-bottom: 1px solid #ccc; text-align: right;">Price</td>
				<td style="width: 10%; padding: 10px 0px; border-top: 1px solid #ccc; border-bottom: 1px solid #ccc; text-align: right;">Qty</td>
				<td style="width: 25%; padding: 10px 0px; border-top: 1px solid #ccc; border-bottom: 1px solid #ccc; text-align: right;">Total</td>
			  </tr>
		  
			  {{#each items}}
			  <tr>
				<td style="padding: 10px 0px; border-bottom: 1px solid #ccc; text-align: left;">{{name}}<br />{{variant_name}}</td>
				<td style="padding: 10px 0px; border-bottom: 1px solid #ccc; text-align: right;">$ {{price}}</td>
				<td style="padding: 10px 0px; border-bottom: 1px solid #ccc; text-align: right;">{{quantity}}</td>
				<td style="padding: 10px 0px; border-bottom: 1px solid #ccc; text-align: right;">$ {{price_total}}</td>
			  </tr>
			  {{/each}}
		  
			</table>
		  
			<table style="width: 100%; margin: 20px 0;">
			  <tr>
				<td style="width: 80%; padding: 10px 0px; text-align: right;"><b>Subtotal</b></td>
				<td style="width: 20%; padding: 10px 0px; text-align: right;">$ {{subtotal}}</td>
			  </tr>
			  <tr>
				<td style="width: 80%; padding: 10px 0px; text-align: right;"><b>Shipping</b></td>
				<td style="width: 20%; padding: 10px 0px; text-align: right;">$ {{shipping_total}}</td>
			  </tr>
			  <tr>
				<td style="width: 80%; padding: 10px 0px; text-align: right;"><b>Included Tax (VAT) @{{tax_rate}}</b></td>
				<td style="width: 20%; padding: 10px 0px; text-align: right;">$ {{tax_total}}</td>
			  </tr>
			  <tr>
				<td style="width: 80%; padding: 10px 0px; text-align: right;"><b>Grand total</b></td>
				<td style="width: 20%; padding: 10px 0px; text-align: right;">$ {{grand_total}}</td>
			  </tr>
			</table>
		  
		  </div>`,
    })

    winston.info("- Added email template for Order Confirmation")
  }
}

const addForgotPasswordEmailTemplates_en = async db => {
  const emailTemplatesCount = await db
    .collection("emailTemplates")
    .countDocuments({ name: "forgot_password_en" })
  const emailTemplatesNotExists = emailTemplatesCount === 0
  if (emailTemplatesNotExists) {
    await db.collection("emailTemplates").insertOne({
      name: "forgot_password_en",
      link: "reset password",
      subject: `Password Reset on `,
      body: `<div style="line-height: 30px">
			<div><b>You requested on {{shop_name}} a password reset.</b><div>
			<div><b>Please click on the link bellow to get back to {{shop_name}} to reset your password.</b><div>
			<div><b>Link:</b> {{forgot_password_link}}<div>

		  </div>`,
    })

    winston.info("- Added email template for Password Reset English")
  }
}

const addForgotPasswordEmailTemplates_ru = async db => {
  const emailTemplatesCount = await db
    .collection("emailTemplates")
    .countDocuments({ name: "forgot_password_ru" })
  const emailTemplatesNotExists = emailTemplatesCount === 0
  if (emailTemplatesNotExists) {
    await db.collection("emailTemplates").insertOne({
      name: "forgot_password_ru",
      link: "Сбросить пароль",
      subject: `Сброс пароля`,
      body: `<div style="line-height: 30px">
			<div><b>Вы запросили сброс пароля.</b><div>
			<div><b>Пожалуйста, перейдите по указанной ссылке для сброса пароля.</b><div>
			<div><b>Ссылка:</b> {{forgot_password_link}}<div>

		  </div>`,
    })

    winston.info("- Added email template for Password Reset Russian")
  }
}

const addForgotPasswordEmailTemplates_de = async db => {
  const emailTemplatesCount = await db
    .collection("emailTemplates")
    .countDocuments({ name: "forgot_password_de" })
  const emailTemplatesNotExists = emailTemplatesCount === 0
  if (emailTemplatesNotExists) {
    await db.collection("emailTemplates").insertOne({
      name: "forgot_password_de",
      link: "passwort erneuern",
      subject: `Passwort Erneuern auf `,
      body: `<div style="line-height: 30px">
			<div><b><h2>{{shop_name}}</h2></b><div>
			<div><b>Wir haben Ihre Bitte um Zurücksetzung des mit dieser E-Mail-Adresse verbundenen Passworts erhalten.</b><div>
			<div><b>Klicken Sie auf den folgenden Link, um Ihr Passwort zurückzusetzen:</b><br />{{forgot_password_link}}<div>
			<br />
			<div><b>Bei Fragen kontaktieren Sie gerne unseren Kundenservice.</b></div>
			<br />
			<div><b>Beste Grüße</b></div>
			<br />
			<div><b><h3>{{shop_name}}</h3></b><div>
		  </div>`,
    })

    winston.info("- Added email template for Password Reset German")
  }
}

const addRegisterDoiEmailTemplates_en = async db => {
  const emailTemplatesCount = await db
    .collection("emailTemplates")
    .countDocuments({ name: "register_doi_en" })
  const emailTemplatesNotExists = emailTemplatesCount === 0
  if (emailTemplatesNotExists) {
    await db.collection("emailTemplates").insertOne({
      name: "register_doi_en",
      link: "register now",
      subject: `Registration on `,
      body: `<div style="line-height: 30px">
			<div><b>You requested on {{shop_name}} to set up a new account.</b><div>
			<div><b>Please click on the link bellow to get finish the account setup.</b><div>
			<div><b>Link:</b><br />
			{{register_doi_link}}
			<br />
			<div><b>If you have any questions please dont hasitate and call our customerservice.</b></div>
			<br />
			<div><b>Best regards</b></div>
			<br />
			<div><b><h3>{{shop_name}}</h3></b><div>

		  </div>`,
    })

    winston.info("- Added email template for Account Activation English")
  }
}

const addRegisterDoiEmailTemplates_ru = async db => {
  const emailTemplatesCount = await db
    .collection("emailTemplates")
    .countDocuments({ name: "register_doi_ru" })
  const emailTemplatesNotExists = emailTemplatesCount === 0
  if (emailTemplatesNotExists) {
    await db.collection("emailTemplates").insertOne({
      name: "register_doi_ru",
      link: "Активировать аккаунт",
      subject: `Регистрация`,
      body: `<div style="line-height: 30px">
			<div><b>Вы успешно зарегистрировались в нашем магазине.</b><div>
			<div><b>Пожалуйста, перейдите по указанной ссылке для активации Вашего аккаунта.</b><div>
			<div><b>Ссылка:</b><br />
			{{register_doi_link}}
			<br />
			<div><b>Если у Вас есть какие-либо вопросы, задайте нам их в ответном письме.</b></div>

		  </div>`,
    })

    winston.info("- Added email template for Account Activation Russian")
  }
}

const addRegisterDoiEmailTemplates_de = async db => {
  const emailTemplatesCount = await db
    .collection("emailTemplates")
    .countDocuments({ name: "register_doi_de" })
  const emailTemplatesNotExists = emailTemplatesCount === 0
  if (emailTemplatesNotExists) {
    await db.collection("emailTemplates").insertOne({
      name: "register_doi_de",
      link: "jetzt registrieren",
      subject: `Neuanmeldung auf `,
      body: `<div style="line-height: 30px">
			<div><b><h2>{{shop_name}}</h2></b><div>
			<div><b>Sie sind dabei auf {{shop_name}} ein neues Konto zu eröffnen.</b><div>
			<div><b>Klicken Sie auf den folgenden Link, um die neu Anmeldung zu bestätigen und Ihr Konto zu eröffnen:</b><br />
			{{register_doi_link}}
			<br />
			<div><b>Bei Fragen kontaktieren Sie gerne unseren Kundenservice.</b></div>
			<br />
			<div><b>Beste Grüße</b></div>
			<br />
			<div><b><h3>{{shop_name}}</h3></b><div>
		  </div>`,
    })

    winston.info("- Added email template for Account Activation German")
  }
}

const addShippingMethods = async db => {
  const shippingMethodsCount = await db
    .collection("shippingMethods")
    .countDocuments({})
  const shippingMethodsNotExists = shippingMethodsCount === 0
  if (shippingMethodsNotExists) {
    const standardFields = [
      { key: "full_name", label: "Full name", required: true },
      { key: "address1", label: "Street address", required: true },
      { key: "address2", label: "Apartment, suite, floor", required: false },
      { key: "city", label: "City", required: true },
      { key: "state", label: "State / Province", required: false },
      { key: "postal_code", label: "Postal code", required: true },
      { key: "phone", label: "Phone number", required: true },
    ]
    const defaultConditions = {
      countries: [],
      states: [],
      cities: [],
      subtotal_min: 0,
      subtotal_max: 0,
      weight_total_min: 0,
      weight_total_max: 0,
    }
    await db.collection("shippingMethods").insertMany([
      {
        name: "Standard Ground Delivery",
        description: "3 to 5 business days with full parcel tracking",
        price: 0,
        position: 1,
        enabled: true,
        conditions: defaultConditions,
        fields: standardFields,
      },
      {
        name: "Express Courier (24-48h)",
        description: "Priority door-to-door air and road courier with signature",
        price: 15,
        position: 2,
        enabled: true,
        conditions: defaultConditions,
        fields: standardFields,
      },
      {
        name: "Same-Day City Courier",
        description:
          "Direct courier dispatch within Algiers on orders placed before 15:00",
        price: 25,
        position: 3,
        enabled: true,
        conditions: defaultConditions,
        fields: standardFields,
      },
      {
        name: "Studio Pickup (Algiers)",
        description: "Ready within 2 hours at 14 Rue Didouche Mourad, Algiers",
        price: 0,
        position: 4,
        enabled: true,
        conditions: defaultConditions,
        fields: [
          { key: "full_name", label: "Recipient full name", required: true },
          {
            key: "phone",
            label: "Mobile phone for pickup notice",
            required: true,
          },
        ],
      },
    ])
    winston.info("- Added shipping methods")
  }
}

const addPaymentMethods = async db => {
  const paymentMethodsCount = await db
    .collection("paymentMethods")
    .countDocuments({})
  const paymentMethodsNotExists = paymentMethodsCount === 0
  if (paymentMethodsNotExists) {
    await db.collection("paymentMethods").insertMany([
      {
        name: "Cash on Delivery",
        description: "Pay in cash directly to the courier upon delivery",
        position: 1,
        enabled: true,
        conditions: {
          countries: [],
          shipping_method_ids: [],
          subtotal_min: 0,
          subtotal_max: 0,
        },
      },
      {
        name: "Card on Delivery / Bank Transfer",
        description:
          "Pay via mobile card terminal on handoff or direct bank transfer",
        position: 2,
        enabled: true,
        conditions: {
          countries: [],
          shipping_method_ids: [],
          subtotal_min: 0,
          subtotal_max: 0,
        },
      },
    ])
    winston.info("- Added payment methods")
  }
}

const createIndex = (db, collectionName, fields, options?) =>
  db.collection(collectionName).createIndex(fields, options)

const createAllIndexes = async db => {
  const pagesIndexes = await db.collection("pages").listIndexes().toArray()

  if (pagesIndexes.length === 1) {
    await createIndex(db, "pages", { enabled: 1 })
    await createIndex(db, "pages", { slug: 1 })
    winston.info("- Created indexes for: pages")
  }

  const productCategoriesIndexes = await db
    .collection("productCategories")
    .listIndexes()
    .toArray()

  if (productCategoriesIndexes.length === 1) {
    await createIndex(db, "productCategories", { enabled: 1 })
    await createIndex(db, "productCategories", { slug: 1 })
    winston.info("- Created indexes for: productCategories")
  }

  const productsIndexes = await db
    .collection("products")
    .listIndexes()
    .toArray()

  if (productsIndexes.length === 1) {
    await createIndex(db, "products", { slug: 1 })
    await createIndex(db, "products", { enabled: 1 })
    await createIndex(db, "products", { category_id: 1 })
    await createIndex(db, "products", { sku: 1 })
    await createIndex(db, "products", {
      "attributes.name": 1,
      "attributes.value": 1,
    })
    await createIndex(
      db,
      "products",
      {
        name: "text",
        description: "text",
      },
      { default_language: DEFAULT_LANGUAGE, name: "textIndex" }
    )
    winston.info("- Created indexes for: products")
  }

  const customersIndexes = await db
    .collection("customers")
    .listIndexes()
    .toArray()

  if (customersIndexes.length === 1) {
    await createIndex(db, "customers", { group_id: 1 })
    await createIndex(db, "customers", { email: 1 }, { unique: true })
    await createIndex(db, "customers", { mobile: 1 })
    await createIndex(db, "customers", { first_name: 1 })
    await createIndex(db, "customers", { last_name: 1 })
    await createIndex(db, "customers", { password: 1 })
    await createIndex(
      db,
      "customers",
      {
        full_name: "text",
        "addresses.address1": "text",
      },
      { default_language: DEFAULT_LANGUAGE, name: "textIndex" }
    )
    winston.info("- Created indexes for: customers")
  }

  const ordersIndexes = await db.collection("orders").listIndexes().toArray()

  if (ordersIndexes.length === 1) {
    await createIndex(db, "orders", { draft: 1 })
    await createIndex(db, "orders", { number: 1 })
    await createIndex(db, "orders", { customer_id: 1 })
    await createIndex(db, "orders", { email: 1 })
    await createIndex(db, "orders", { mobile: 1 })
    await createIndex(db, "orders", { first_name: 1 })
    await createIndex(db, "orders", { last_name: 1 })
    await createIndex(db, "orders", { password: 1 })
    await createIndex(
      db,
      "orders",
      {
        "shipping_address.full_name": "text",
        "shipping_address.address1": "text",
      },
      { default_language: DEFAULT_LANGUAGE, name: "textIndex" }
    )
    winston.info("- Created indexes for: orders")
  }
}

const addUser = async (db, userEmail) => {
  if (userEmail && userEmail.includes("@")) {
    const tokensCount = await db.collection("tokens").countDocuments({
      email: userEmail,
    })
    const tokensNotExists = tokensCount === 0

    if (tokensNotExists) {
      await db.collection("tokens").insertOne({
        is_revoked: false,
        date_created: new Date(),
        expiration: 72,
        name: "Owner",
        email: userEmail,
        scopes: ["admin"],
      })
      winston.info(`- Added token with email: ${userEmail}`)
    }
  }
}

const addAdminUser = async db => {
  const adminsCount = await db.collection("admins").countDocuments({})
  if (adminsCount === 0) {
    const { hash } = await import("./lib/utils")
    const passwordHash = await hash("Admin123!")
    await db.collection("admins").insertOne({
      name: "Store Administrator",
      email: "admin@aurastore.dev",
      role: "admin",
      password: passwordHash,
      date_created: new Date(),
    })
    winston.info("- Added default admin account: admin@aurastore.dev")
  }
}

const addSettings = async (db, { domain }) => {
  if (domain && (domain.includes("https://") || domain.includes("http://"))) {
    await db.collection("settings").updateOne(
      {},
      {
        $set: {
          domain,
        },
      },
      { upsert: true }
    )
    winston.info(`- Set domain: ${domain}`)
  }
}

;(async () => {
  let client = null
  let db = null

  try {
    client = await MongoClient.connect(mongodbConnection, CONNECT_OPTIONS)
    db = client.db(dbName)
    winston.info(`Successfully connected to ${mongodbConnection}`)
  } catch (e) {
    winston.error(`MongoDB connection was failed. ${e.message}`)
    return
  }

  const userEmail = process.argv.length > 2 ? process.argv[2] : null
  const domain = process.argv.length > 3 ? process.argv[3] : null

  await db.createCollection("customers")
  await db.createCollection("orders")
  await addAllPages(db)
  await addAllProducts(db)
  await addOrderConfirmationEmailTemplates(db)
  await addForgotPasswordEmailTemplates_en(db)
  await addForgotPasswordEmailTemplates_ru(db)
  await addForgotPasswordEmailTemplates_de(db)
  await addRegisterDoiEmailTemplates_en(db)
  await addRegisterDoiEmailTemplates_ru(db)
  await addRegisterDoiEmailTemplates_de(db)
  await addShippingMethods(db)
  await addPaymentMethods(db)
  await createAllIndexes(db)
  await addUser(db, userEmail)
  await addAdminUser(db)
  await addSettings(db, {
    domain,
  })

  client.close()
})()
