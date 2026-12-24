import Lscache from "lscache"
import React, { FC, useEffect, useState } from "react"
import { NavLink } from "react-router-dom"
import { getAdminToken } from "../../lib/adminApi"
import { text } from "../../lib/settings"
import Cart from "./cart"
import CartIndicator from "./cartIndicator"
import HeadMenu from "./headMenu"
import Login from "./login"
import SearchBox from "./searchBox"

const Logo = ({ onClick }) => (
  <NavLink className="brand-wordmark" to="/" onClick={onClick}>
    AURA
  </NavLink>
)

const BurgerButton = ({ onClick, className }) => (
  <span className={className} onClick={onClick}>
    <span />
    <span />
    <span />
  </span>
)

const BackButton = ({ onClick }) => (
  <span
    className="navbar-item is-hidden-tablet is-flex-mobile"
    onClick={onClick}
  >
    <img
      className="icon"
      src="/assets/images/arrow_back.svg"
      style={{ width: 18 }}
    />
  </span>
)

const state = {
  MENU: "menu",
  CART: "cart",
  SITE: "site",
}

interface Props {
  state
  cartLayerInitialized
  loggedinUserTimeUp
  setLocation
  customerData
  setSearch
  goBack
  deleteCartItem
}

const Header: FC<Props> = props => {
  const [siteState, setSiteState] = useState(state.SITE)
  const [mobileSearchIsActive, setMobileSearchIsActive] = useState(false)
  const [initCart, setInitCart] = useState(props.state.cart)
  const [isAdminSignedIn, setIsAdminSignedIn] = useState(false)

  useEffect(() => {
    setIsAdminSignedIn(Boolean(getAdminToken()))
  }, [props.state.location])

  const {
    cartLayerInitialized,
    loggedinUserTimeUp,
    setLocation,
    customerData,
    setSearch,
    goBack,
    deleteCartItem,
  } = props

  useEffect(() => {
    if (
      props.state.currentPage.path !== "/checkout" &&
      props.state.currentPage.path !== "/checkout-success" &&
      props.state.cart !== initCart
    ) {
      updateSiteState(state.CART)
      setInitCart(props.state.cart)
    }
  }, [props.state.cart, props.state.currentPage])

  const mobileMenuIsActive = () => {
    return siteState === state.MENU
  }

  const cartIsActive = () => {
    return siteState === state.CART
  }

  const updateSiteState = state => {
    setSiteState(state)
    handleState(state)
  }

  const handleState = newState => {
    switch (newState) {
      case state.CART:
        document.body.classList.add("noscroll")
        if (mobileSearchIsActive) {
          searchToggle()
        }
        break
      case state.MENU:
        document.body.classList.add("noscroll")
        break
      case state.SITE:
        document.body.classList.remove("noscroll")
        break
    }
  }

  const menuToggle = () => {
    let newState = siteState == state.MENU ? state.SITE : state.MENU
    updateSiteState(newState)
  }

  const searchToggle = () => {
    setMobileSearchIsActive(value => !value)
    document.body.classList.toggle("search-active")
  }

  const cartToggle = () => {
    let newState = siteState == state.CART ? state.SITE : state.CART
    updateSiteState(newState)

    if (
      props.state.cart &&
      props.state.cart.items &&
      props.state.cart.items.length > 0
    ) {
      cartLayerInitialized({
        cartlayerBtnInitialized: true,
      })
    }
  }

  const handleLogin = () => {
    Lscache.flushExpired()
    if (Lscache.get("auth_data") !== null) {
      customerData({
        token: Lscache.get("auth_data"),
      })
      setLocation("/customer-account")
    } else if (getAdminToken()) {
      setLocation("/customer-account")
    } else {
      loggedinUserTimeUp({
        authenticated: false,
      })
      setLocation("/login")
    }
  }

  const handleSearch = search => {
    if (props.state.currentPage.path === "/search") {
      setSearch(search)
    } else {
      if (search && search !== "") {
        setLocation("/search?search=" + search)
      }
    }
  }

  const handleGoBack = () => {
    updateSiteState(state.SITE)
    goBack()
  }

  const {
    categories,
    cart,
    settings,
    currentPage,
    location,
    productFilter,
    cartlayerBtnInitialized,
  } = props.state

  const classToggle = mobileMenuIsActive()
    ? "navbar-burger is-hidden-tablet is-active"
    : "navbar-burger is-hidden-tablet"
  const showBackButton = currentPage.type === "product" && location.hasHistory

  return (
    <>
      <header className={mobileSearchIsActive ? "search-active" : ""}>
        <div className="container">
          <div className="header-bar">
            <div className="header-left">
              {!showBackButton && (
                <BurgerButton onClick={menuToggle} className={classToggle} />
              )}
              {showBackButton && <BackButton onClick={handleGoBack} />}
              <Logo onClick={() => updateSiteState(state.SITE)} />
            </div>

            <nav className="primary-nav is-hidden-mobile" aria-label="Primary">
              <HeadMenu categories={categories} isMobile={false} />
            </nav>

            <div className="header-block-right">
              <span
                className="icon icon-search is-hidden-tablet"
                onClick={searchToggle}
              >
                <img
                  src="/assets/images/search.svg"
                  alt={text.search}
                  title={text.search}
                  style={{ minWidth: 20 }}
                />
              </span>
              <SearchBox
                value={productFilter.search}
                onSearch={handleSearch}
                className={mobileSearchIsActive ? "search-active" : ""}
              />
              {isAdminSignedIn && (
                <NavLink to="/admin" className="header-admin-link">
                  Dashboard
                </NavLink>
              )}
              <Login onClick={handleLogin} />
              <CartIndicator
                cart={cart}
                onClick={cartToggle}
                cartIsActive={cartIsActive()}
              />
              <div className={cartIsActive() ? "mini-cart-open" : ""}>
                <Cart
                  cart={cart}
                  deleteCartItem={deleteCartItem}
                  settings={settings}
                  cartToggle={cartToggle}
                />
              </div>
            </div>
          </div>
        </div>
      </header>

      <div
        className={
          mobileMenuIsActive() || cartIsActive() ? "dark-overflow" : ""
        }
        onClick={() => updateSiteState(state.SITE)}
      />
      <div
        className={
          "mobile-nav is-hidden-tablet" +
          (mobileMenuIsActive() ? " mobile-nav-open" : "")
        }
      >
        <HeadMenu
          isMobile={true}
          categories={categories}
          onClick={() => updateSiteState(state.SITE)}
        />
      </div>
    </>
  )
}

export default Header
