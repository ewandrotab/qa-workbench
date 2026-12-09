import type { Metadata } from 'next';
import { PromptsWorkbench } from '@/components/PromptsWorkbench';

export const metadata: Metadata = {
  title: 'Biblioteca de Prompts QA | QA Workbench',
  description:
    'Catálogo de prompts de IA generativa para Qualidade de Software: análise de requisitos, cenários, BDD, bugs, riscos e cadastro personalizado.',
};

export default function BibliotecaPromptsPage() {
  return <PromptsWorkbench />;
}
