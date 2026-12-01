import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "QA Workbench — Ferramentas de Folha e Conciliação",
  description: "Conjunto de ferramentas para testes funcionais de folha de pagamento, conciliação de encargos e cálculo de afastamentos",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900 text-base">
        {children}
      </body>
    </html>
  );
}
