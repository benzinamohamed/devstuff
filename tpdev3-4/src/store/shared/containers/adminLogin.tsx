import React from "react"
import { connect } from "react-redux"
import { withRouter } from "react-router-dom"
import { AdminLoginContainer } from "theme"
import { mapDispatchToProps, mapStateToProps } from "../containerProps"

export default withRouter(
  connect(mapStateToProps, mapDispatchToProps)(AdminLoginContainer)
)
