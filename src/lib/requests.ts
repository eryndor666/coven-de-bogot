import { z } from "zod";

export const REASONS = [
  { value: "unirse", label: "Quiero unirme al coven" },
  { value: "ritual", label: "Quiero asistir a un ritual" },
  { value: "servicio", label: "Quiero pedir un servicio" },
  { value: "otra", label: "Otra consulta" },
] as const;

export const requestSchema = z.object({
  reason: z.enum(["unirse", "ritual", "servicio", "otra"]),
  name: z.string().trim().min(2).max(100),
  email: z.email().max(255),
  message: z.string().trim().min(10).max(2000),
  // Hidden field a person leaves empty; bots fill it.
  trap: z.string().max(200).default(""),
});

export type RequestInput = z.input<typeof requestSchema>;
