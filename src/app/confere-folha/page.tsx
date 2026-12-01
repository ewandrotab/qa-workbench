import type { Metadata } from 'next';
import { ConfereFolhaWorkbench } from '@/components/ConfereFolhaWorkbench';

export const metadata: Metadata = {
  title: 'Confere Folha | QA Workbench',
  description:
    'Do evento ao resultado. Conferência passo a passo de eventos de folha de pagamento com precisão contábil.',
};

export default function ConfereFolhaPage() {
  return <ConfereFolhaWorkbench />;
}
