import React, { FC, useState } from "react"
import { themeSettings } from "../../lib/settings"
import Register from "./register"

interface Props {
  state: { settings; registerProperties }
  registerUser
  history
  location
}

const RegisterForm: FC<Props> = props => {
  const [verifiedToken, setVerifiedToken] = useState(false)

  const {
    state: { registerProperties },
    registerUser,
    history,
    location,
  } = props

  const handleContactsSubmit = values => {
    registerUser({
      first_name: values.first_name,
      last_name: values.last_name,
      email: values.email,
      mobile: values.mobile || "",
      password: values.password,
      history,
    })
  }

  const verifyToken = () => {
    setVerifiedToken(true)
    registerUser({
      token: location.search.split("=")[1],
    })
  }

  if (location.search !== "" && location.search.indexOf("?token=") !== -1) {
    if (!verifiedToken) verifyToken()
  }

  return (
    <Register
      registerProperties={registerProperties}
      onSubmit={handleContactsSubmit}
    />
  )
}

export default RegisterForm
