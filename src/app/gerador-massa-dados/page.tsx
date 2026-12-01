import type { Metadata } from 'next';
import { GeradorMassaDados } from '@/components/GeradorMassaDados';

export const metadata: Metadata = {
  title: 'Gerador de Massa de Dados | QA Workbench',
  description:
    'Gerador de nomes brasileiros, CPF, PIS e CNPJ com dígitos verificadores válidos para testes funcionais.',
};

export default function GeradorMassaDadosPage() {
  return <GeradorMassaDados />;
}
