import type { Metadata } from 'next';
import { CalculadoraAfastamentos } from '@/components/CalculadoraAfastamentos';

export const metadata: Metadata = {
  title: 'Calculadora de Afastamentos | QA Workbench',
  description:
    'Cálculo de múltiplos períodos de afastamento, decomposição por competência (MM/AAAA) e cópia para o Jira',
};

export default function CalculadoraAfastamentosPage() {
  return <CalculadoraAfastamentos />;
}
