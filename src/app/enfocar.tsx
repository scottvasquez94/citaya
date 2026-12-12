"use client";
// Lleva el foco a un elemento al abrir la página (09: "el foco va primero a…").
import { useEffect } from "react";

export function Enfocar({ id }: { id: string }) {
  useEffect(() => {
    document.getElementById(id)?.focus();
  }, [id]);
  return null;
}
