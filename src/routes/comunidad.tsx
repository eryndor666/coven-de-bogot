import { createFileRoute } from "@tanstack/react-router";
import { CommunityApp } from "@/components/CommunityApp";

export const Route = createFileRoute("/comunidad")({
  head: () => ({
    meta: [
      { title: "Comunidad — Coven Bogotá" },
      {
        name: "description",
        content: "Un espacio privado para compartir y encontrarnos como comunidad en Bogotá.",
      },
    ],
  }),
  component: CommunityApp,
});
