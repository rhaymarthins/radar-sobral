"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITENS = [
    { href: "/", icone: "🗺️", rotulo: "Mapa" },
    { href: "/perto", icone: "🧭", rotulo: "Perto de mim" },
    { href: "/registrar", icone: "➕", rotulo: "Registrar" },
    { href: "/ocorrencias", icone: "📋", rotulo: "Minhas" },
];

export default function NavInferior() {
    const caminho = usePathname();

    return (
        <nav className="nav-inferior">
            {ITENS.map((item) => (
                <Link
                    key={item.href}
                    href={item.href}
                    className={`nav-item ${caminho === item.href ? "ativo" : ""} ${item.href === "/registrar" ? "destaque" : ""}`}
                >
                    <span className="nav-icone">{item.icone}</span>
                    <span>{item.rotulo}</span>
                </Link>
            ))}
        </nav>
    );
}
