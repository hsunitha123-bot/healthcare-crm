import { Component, type ReactNode } from "react"

interface Props { children: ReactNode }
interface State { error: Error | null; info: { componentStack: string } | null }

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null, info: null }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { error }
  }

  componentDidCatch(error: Error, info: { componentStack: string }) {
    console.error("[ErrorBoundary] Render crash:", error, info)
    this.setState({ info })
  }

  render() {
    if (this.state.error) {
      return (
        <div style={{ padding: 24, fontFamily: "monospace", background: "#fff", color: "#b00020", minHeight: "100vh" }}>
          <h1>Runtime Render Error</h1>
          <pre style={{ whiteSpace: "pre-wrap", fontSize: 13 }}>{this.state.error.message}\n\n{this.state.error.stack}</pre>
          {this.state.info && (
            <details style={{ marginTop: 16 }}>
              <summary>Component stack</summary>
              <pre style={{ whiteSpace: "pre-wrap", fontSize: 12, color: "#555" }}>{this.state.info.componentStack}</pre>
            </details>
          )}
        </div>
      )
    }
    return this.props.children
  }
}
