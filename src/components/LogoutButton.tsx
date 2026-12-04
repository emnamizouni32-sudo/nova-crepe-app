"use client";

import { useRouter } from "next/navigation";

export default function LogoutButton() {
  const router = useRouter();

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <button
      onClick={logout}
      className="rounded-full border-2 border-[#7B5EC9] px-5 py-2 font-semibold text-[#7B5EC9] transition hover:bg-[#7B5EC9] hover:text-white"
    >
      Se déconnecter
    </button>
  );
}