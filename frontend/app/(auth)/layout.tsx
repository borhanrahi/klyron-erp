export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background">
      <a href="#main-content" className="skip-link">Skip to content</a>
      {children}
    </div>
  );
}
