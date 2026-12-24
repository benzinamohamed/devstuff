import React, { FC } from "react"
import { text } from "../../lib/settings"

const LoginIcon = () => {
  return (
    <img
      src="/assets/images/login.svg"
      className="login-icon"
      alt={text.login}
      title={text.login}
      style={{
        width: "20px",
        height: "20px",
        display: "block",
      }}
    />
  )
}

interface Props {
  onClick
}

const Login: FC<Props> = props => {
  const { onClick } = props

  return (
    <span className="login-button" onClick={onClick}>
      <LoginIcon />
    </span>
  )
}

export default Login
