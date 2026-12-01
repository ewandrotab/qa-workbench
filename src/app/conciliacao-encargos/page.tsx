import type { Metadata } from 'next';
import { ConciliacaoWorkbench } from '@/components/ConciliacaoWorkbench';

export const metadata: Metadata = {
  title: 'Conciliação de Encargos | QA Workbench',
  description:
    'Análise de divergências e alocação de centavos por funcionário (FPAS, RAT e Terceiros)',
};

export default function ConciliacaoEncargosPage() {
  return <ConciliacaoWorkbench />;
}
