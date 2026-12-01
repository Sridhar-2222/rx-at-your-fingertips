import { createFileRoute } from "@tanstack/react-router";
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
  return <CircleScreen />;
}
