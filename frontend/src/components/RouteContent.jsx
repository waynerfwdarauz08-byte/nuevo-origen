import { Component, Suspense } from "react";
import { useLocation } from "react-router-dom";
import { uiText } from "../services/i18n.js";
class PageBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed)
      return (
        <section className="section" role="alert">
          <p>{uiText("No pudimos cargar esta página. Volvé a intentarlo.")}</p>
          <button className="button" onClick={() => window.location.reload()}>
            {uiText("Volver a cargar la página")}
          </button>
        </section>
      );
    return this.props.children;
  }
}
export default function RouteContent({ children }) {
  const { pathname } = useLocation();
  return (
    <PageBoundary key={pathname}>
      <Suspense
        fallback={
          <p className="section" role="status">
            {uiText("Cargando página…")}
          </p>
        }
      >
        {children}
      </Suspense>
    </PageBoundary>
  );
}
