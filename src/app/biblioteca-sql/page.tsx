import type { Metadata } from 'next';
import { SqlLibraryWorkbench } from '@/components/SqlLibraryWorkbench';

export const metadata: Metadata = {
  title: 'Biblioteca SQL | QA Workbench',
  description:
    'Cadastre, organize e reutilize comandos SQL Server do dia a dia de QA para folha de pagamento e eSocial com persistência no Supabase.',
};

export default function BibliotecaSqlPage() {
  return <SqlLibraryWorkbench />;
}
