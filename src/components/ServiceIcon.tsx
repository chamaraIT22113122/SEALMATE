"use client";

import {
  Bath,
  Droplets,
  Grid3X3,
  Hammer,
  Home,
  Layers,
  Paintbrush,
  Shield,
  Sun,
  Waves,
  Wrench,
  Zap,
  type LucideProps,
} from "lucide-react";

const ICON_MAP = {
  Droplets,
  Bath,
  Sun,
  Shield,
  Waves,
  Paintbrush,
  Grid3X3,
  Wrench,
  Zap,
  Hammer,
  Home,
  Layers,
} as const;

export function ServiceIcon({
  name,
  ...props
}: { name: string } & LucideProps) {
  const Icon = ICON_MAP[name as keyof typeof ICON_MAP] ?? Droplets;
  return <Icon {...props} />;
}
