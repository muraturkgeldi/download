import Link from "next/link";

export default function Forbidden() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-background text-foreground">
      <h1 className="text-4xl font-bold mb-4">403 - Erişim Reddedildi</h1>
      <p className="mb-8 text-muted-foreground">Bu sayfayı görüntülemek için yetkiniz yok.</p>
      <Link href="/" className="px-4 py-2 rounded-md bg-primary text-primary-foreground hover:bg-primary/90">
        Ana Sayfaya Dön
      </Link>
    </div>
  );
}
