"use client";
import { useEffect, type RefObject } from "react";

/** Avisa ao botão flutuante quanto espaço um painel preso no pé da tela está ocupando (variável CSS no <html>). */
export function useBaseFixa(nome: "--base-app" | "--base-aviso", ref: RefObject<HTMLElement | null>, aberto: boolean) {
  useEffect(() => {
    const el = ref.current;
    if (!aberto || !el) return;
    const raiz = document.documentElement.style;
    const medir = () => raiz.setProperty(nome, `${el.offsetHeight}px`);
    const ro = new ResizeObserver(medir);
    medir(); ro.observe(el);
    return () => { ro.disconnect(); raiz.removeProperty(nome); };
  }, [nome, ref, aberto]);
}
