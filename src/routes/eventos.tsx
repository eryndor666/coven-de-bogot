import { createFileRoute } from "@tanstack/react-router";
import { PublicEventsPage } from "@/components/EventsPanels";

export const Route = createFileRoute("/eventos")({
  head: () => ({
    meta: [
      { title: "Próximos eventos — Coven Bogotá" },
      { name: "description", content: "Conoce los próximos eventos abiertos del Coven Bogotá y solicita participar sin crear una cuenta." },
      { property: "og:title", content: "Próximos eventos — Coven Bogotá" },
      { property: "og:description", content: "Encuentros abiertos del Coven Bogotá. Solicita tu lugar sin registrarte en la página." },
    ],
  }),
  component: PublicEventsPage,
});
