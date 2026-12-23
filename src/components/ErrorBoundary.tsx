import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Đã xảy ra lỗi không mong muốn trong giao diện.',
    };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Kept silent in production; user sees recovery UI below
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleResetSession = () => {
    try {
      localStorage.removeItem('ltl_vsat_active_exam_v1');
    } catch {
      // ignore
    }
    window.location.hash = '#/exams';
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <main className="container py-12" id="main-content">
        <section className="settings-card max-w-[540px] mx-auto text-center !p-8">
          <h1 className="text-[22px] font-extrabold m-0 mb-2" style={{ color: 'var(--tx)' }}>
            Ứng dụng gặp sự cố hiển thị
          </h1>
          <p className="text-[14px] m-0 mb-5" style={{ color: 'var(--mu)' }}>
            {this.state.message}
          </p>
          <div className="flex flex-wrap justify-center gap-2.5">
            <button type="button" className="btn btn-primary" onClick={this.handleReload}>
              Tải lại trang
            </button>
            <button type="button" className="btn btn-secondary" onClick={this.handleResetSession}>
              Xóa phiên làm dở &amp; về kho đề
            </button>
          </div>
        </section>
      </main>
    );
  }
}
