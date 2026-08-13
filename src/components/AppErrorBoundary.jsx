import React from 'react';

export default class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, details) {
    console.error('AFNZ application render error', error, details);
  }

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <main className="grid min-h-screen place-items-center bg-slate-100 p-6 text-slate-800">
        <section className="w-full max-w-lg rounded-md border border-slate-200 bg-white p-8 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wide text-factory-teal">AFNZ Downtime Management System</div>
          <h1 className="mt-3 text-2xl font-semibold">This page could not be displayed</h1>
          <p className="mt-3 text-sm text-slate-600">The application shell is available, but this module encountered an unexpected error. Reload the page or return to the Dashboard.</p>
          <div className="mt-6 flex gap-3">
            <button type="button" onClick={() => window.location.reload()} className="rounded-md bg-factory-teal px-4 py-2 text-sm font-semibold text-white">Reload</button>
            <a href="/" className="rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold">Dashboard</a>
          </div>
        </section>
      </main>
    );
  }
}
