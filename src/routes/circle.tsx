import { createFileRoute } from "@tanstack/react-router";
import { RoleNav } from "@/components/role/role-shell";
// Circle page (owner, 1 Dec 2026): whole-screen Circles for the Bharose AI Store; opened from the bot button with a one-time link.
import { useEffect } from "react";
import { CircleScreen } from "@/components/circle/circle-screen";
import { useAppManifest } from "@/components/app-install";

export const Route = createFileRoute("/circle")({
  head: () => ({
    meta: [
      { title: "సర్కిల్స్" },
      { name: "robots", content: "noindex" },
      { name: "referrer", content: "no-referrer" },
      { name: "theme-color", content: "#f6efe3" },
    ],
  }),
  component: CirclePage,
});

function CirclePage() {
  useAppManifest("/apps/circle.webmanifest");
  useEffect(() => { document.documentElement.lang = "te"; }, []);
  return (
    <>
      <RoleNav role="youth" />
      <a href="/circle/games" className="mx-auto flex min-h-12 max-w-md items-center justify-center bg-[#9be15d] text-base font-bold text-[#1e1b33]">ఆటలు · Games — tic-tac-toe, memory, quizzes</a>
      <CircleScreen />
    </>
  );
}
