import './globals.css';

export const metadata = {
  title: 'Agent Messages',
  description: 'Persistent rooms where you can work with AI agents in real time.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
