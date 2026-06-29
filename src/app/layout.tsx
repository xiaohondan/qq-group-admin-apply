import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'QQ 群入群申请',
  description: '通过 GitHub 进行智能化审核的 QQ 群入群申请工具',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen bg-gray-50 text-gray-900">
        {children}
      </body>
    </html>
  );
}
