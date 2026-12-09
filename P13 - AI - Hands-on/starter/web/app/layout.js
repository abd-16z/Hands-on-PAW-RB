import "./globals.css";

export const metadata = {
  title: "Ringkas Pengumuman",
  description: "Ringkasan pengumuman kampus dengan bantuan AI.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}