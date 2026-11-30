import "./globals.css";
import NavInferior from "../components/NavInferior";

export const metadata = {
    title: "Radar Sobral",
    description: "SIG de serviços públicos e ouvidoria georreferenciada de Sobral-CE",
    manifest: "/manifest.json",
};

export const viewport = {
    themeColor: "#0f766e",
    width: "device-width",
    initialScale: 1,
};

export default function RootLayout({ children }) {
    return (
        <html lang="pt-BR">
            <head>
                <link rel="icon" href="/icons/icon.svg" type="image/svg+xml" />
                <link rel="apple-touch-icon" href="/icons/icon.svg" />
            </head>
            <body>
                <header className="topo">
                    <span className="topo-logo">📡</span>
                    <div>
                        <strong>Radar Sobral</strong>
                        <small>Serviços públicos e ouvidoria no mapa</small>
                    </div>
                </header>

                <main className="conteudo">{children}</main>

                <NavInferior />

                {/* Service Worker: só na nuvem (Vercel). No localhost ele é desligado para não atrapalhar o desenvolvimento. */}
                <script
                    dangerouslySetInnerHTML={{
                        __html: `
                          if ("serviceWorker" in navigator) {
                            if (location.hostname === "localhost" || location.hostname === "127.0.0.1") {
                              navigator.serviceWorker.getRegistrations().then((regs) => regs.forEach((r) => r.unregister()));
                            } else {
                              window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js"));
                            }
                          }
                        `,
                    }}
                />
            </body>
        </html>
    );
}
