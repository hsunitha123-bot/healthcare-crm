import { createRoot } from "react-dom/client"
import { Provider } from "react-redux"
import { RouterProvider } from "react-router-dom"
import { ThemeProvider, CssBaseline } from "@mui/material"
import { lightTheme, darkTheme } from "./theme"
import { store } from "./store"
import { router } from "./routes"
import { ToastContainer } from "./components/common/Toast"
import ErrorBoundary from "./utils/ErrorBoundary"
import { useState } from "react"

function AppTheme({ children }: { children: React.ReactNode }) {
  const [mode] = useState<"light" | "dark">(() => (localStorage.getItem("darkMode") === "true" ? "dark" : "light"))
  return (
    <ThemeProvider theme={mode === "dark" ? darkTheme : lightTheme}>
      <CssBaseline />
      {children}
    </ThemeProvider>
  )
}

createRoot(document.getElementById("root")!).render(
  <Provider store={store}>
    <AppTheme>
      <ErrorBoundary>
        <RouterProvider router={router} />
        <ToastContainer />
      </ErrorBoundary>
    </AppTheme>
  </Provider>,
)
