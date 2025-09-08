import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="max-w-md w-full text-center">
        <h1 className="text-5xl font-extrabold tracking-tight">404</h1>
        <p className="mt-3 text-lg text-gray-600">Страница не найдена.</p>
        <div className="mt-6">
          <Link
            href="/"
            className="rounded-md px-4 py-2 bg-blue-600 text-white font-medium hover:opacity-90 transition"
          >
            На главную
          </Link>
        </div>
      </div>
    </div>
  );
}