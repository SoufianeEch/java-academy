"use client";

import { Component, type ReactNode } from "react";
import { ErrorState } from "./states";

/**
 * Catches a render crash inside one screen (e.g. an older API deploy missing a field)
 * and shows a clear message instead of a broken page. The rest of the console keeps working.
 */
export class ScreenBoundary extends Component<{ children: ReactNode; name: string }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) { return { error }; }
  componentDidCatch(error: Error) { console.error(`[screen:${this.props.name}]`, error); }
  render() {
    if (this.state.error) {
      return <ErrorState message={`L'écran « ${this.props.name} » n'a pas pu s'afficher (${this.state.error.message}). Le serveur renvoie peut-être un format plus ancien.`} onRetry={() => this.setState({ error: null })} />;
    }
    return this.props.children;
  }
}
