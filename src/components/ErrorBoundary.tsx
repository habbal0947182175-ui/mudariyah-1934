import React, { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'حدث خطأ غير متوقع.' };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('Application Error:', error, errorInfo);
  }

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="min-h-screen bg-[#FFF8EF] text-[#24161A] flex items-center justify-center p-6"
        >
          <div className="max-w-lg w-full bg-white border border-[#E4D5C3] p-8 text-center">
            <h1 className="font-display text-3xl text-[#8F1D24] mb-3">
              تعذّر عرض هذه الصفحة مؤقتًا
            </h1>
            <p className="text-sm text-[#5C464C] leading-relaxed mb-6">
              يرجى إعادة تحميل الصفحة أو العودة إلى الرئيسية. إن تكرر الخطأ أثناء استخدام لوحة
              الإدارة، تحقّق من صلاحيات الحساب والاتصال بقاعدة البيانات.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 bg-[#8F1D24] text-[#FFF8EF] text-sm font-medium hover:bg-[#6D1419] transition-colors cursor-pointer"
            >
              إعادة تحميل الصفحة
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
