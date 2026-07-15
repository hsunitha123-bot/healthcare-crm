import React from "react"
import { Snackbar, Alert, type AlertColor } from "@mui/material"

interface ToastOptions { message: string; severity?: AlertColor; duration?: number }
let toastCallback: ((options: ToastOptions) => void) | null = null

export function showToast(options: ToastOptions) { if (toastCallback) toastCallback(options) }

export function ToastContainer() {
  const [open, setOpen] = React.useState(false)
  const [options, setOptions] = React.useState<ToastOptions>({ message: "", severity: "info", duration: 4000 })
  React.useEffect(() => { toastCallback = (opts) => { setOptions(opts); setOpen(true) }; return () => { toastCallback = null } }, [])
  return (<Snackbar open={open} autoHideDuration={options.duration} onClose={() => setOpen(false)} anchorOrigin={{ vertical: "bottom", horizontal: "right" }}><Alert onClose={() => setOpen(false)} severity={options.severity} variant="filled" sx={{ width: "100%" }}>{options.message}</Alert></Snackbar>)
}

export default ToastContainer
