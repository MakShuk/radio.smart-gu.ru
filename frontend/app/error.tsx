"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function Error({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  useEffect(() => {
    /* eslint-disable no-console */
    console.error(error);
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="max-w-md w-full text-center">
        <h1 className="text-4xl font-extrabold tracking-tight">Ошибка</h1>
        <p className="mt-3 text-lg text-gray-600">Что-то пошло не так. Попробуйте ещё раз.</p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            onClick={() => reset()}
            className="rounded-md px-4 py-2 bg-blue-600 text-white font-medium hover:opacity-90 transition"
          >
            Попробовать снова
          </button>
          <Link
            href="/"
            className="rounded-md px-4 py-2 border border-gray-300 text-gray-700 hover:bg-gray-50 transition"
          >
            На главную
          </Link>
        </div>
      </div>
    </div>
  );
}
