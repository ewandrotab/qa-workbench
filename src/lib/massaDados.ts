export type GenderOption = 'aleatorio' | 'masculino' | 'feminino';

const NOMES_MASCULINOS = [
  'Lucas',
  'Gabriel',
  'Matheus',
  'Rafael',
  'Gustavo',
  'Felipe',
  'Bruno',
  'Rodrigo',
  'Thiago',
  'Eduardo',
  'Vinícius',
  'Leonardo',
  'Pedro',
  'Henrique',
  'Daniel',
  'Marcelo',
  'André',
  'Caio',
  'Diego',
  'Fernando',
  'Guilherme',
  'Igor',
  'João',
  'Leandro',
  'Murilo',
  'Renato',
  'Ricardo',
  'Samuel',
  'Victor',
  'Alexandre',
];

const NOMES_FEMININOS = [
  'Mariana',
  'Juliana',
  'Camila',
  'Fernanda',
  'Beatriz',
  'Larissa',
  'Amanda',
  'Letícia',
  'Gabriela',
  'Carolina',
  'Patrícia',
  'Aline',
  'Bruna',
  'Natália',
  'Vanessa',
  'Renata',
  'Tatiana',
  'Isabela',
  'Helena',
  'Clara',
  'Ana',
  'Paula',
  'Sofia',
  'Luiza',
  'Bianca',
  'Daniela',
  'Priscila',
  'Raquel',
  'Sabrina',
  'Vitória',
];

const SOBRENOMES = [
  'Silva',
  'Santos',
  'Oliveira',
  'Souza',
  'Rodrigues',
  'Ferreira',
  'Alves',
  'Pereira',
  'Lima',
  'Gomes',
  'Costa',
  'Ribeiro',
  'Martins',
  'Carvalho',
  'Almeida',
  'Lopes',
  'Soares',
  'Fernandes',
  'Vieira',
  'Barbosa',
  'Rocha',
  'Dias',
  'Nascimento',
  'Andrade',
  'Moreira',
  'Nunes',
  'Marques',
  'Machado',
  'Mendes',
  'Cardoso',
];

const EMPRESA_PREFIXOS = [
  'TechSul',
  'Nova Era',
  'Horizonte',
  'Vanguarda',
  'Aliança',
  'BrasilCorp',
  'Sinergia',
  'Atlântico',
  'Pioneira',
  'Conquista',
  'Impulso',
  'Estrela',
  'Integrada',
  'Planalto',
  'Meridian',
  'Soluções',
  'Vértice',
  'NorteSul',
  'Progresso',
  'Alfa',
];

const EMPRESA_RAMOS = [
  'Tecnologia',
  'Comércio',
  'Serviços',
  'Logística',
  'Engenharia',
  'Consultoria',
  'Sistemas',
  'Alimentos',
  'Distribuidora',
  'Indústria',
  'Gestão Empresarial',
  'Transportes',
  'Recursos Humanos',
  'Telecomunicações',
];

const EMPRESA_SUFIXOS = ['Ltda', 'S.A.', 'ME', 'EPP', 'Ltda.'];

function randomInt(maxExclusive: number): number {
  return Math.floor(Math.random() * maxExclusive);
}

function pickRandom<T>(arr: readonly T[]): T {
  return arr[randomInt(arr.length)];
}

export function generateBrazilianName(gender: GenderOption): string {
  const resolvedGender =
    gender === 'aleatorio'
      ? randomInt(2) === 0
        ? 'masculino'
        : 'feminino'
      : gender;

  const firstPool =
    resolvedGender === 'masculino' ? NOMES_MASCULINOS : NOMES_FEMININOS;
  const firstName = pickRandom(firstPool);
  const surname1 = pickRandom(SOBRENOMES);
  let surname2 = pickRandom(SOBRENOMES);
  if (surname2 === surname1) {
    surname2 = pickRandom(SOBRENOMES);
  }

  return `${firstName} ${surname1} ${surname2}`;
}

export function generateCompanyName(): string {
  const prefixo = pickRandom(EMPRESA_PREFIXOS);
  const ramo = pickRandom(EMPRESA_RAMOS);
  const sufixo = pickRandom(EMPRESA_SUFIXOS);
  return `${prefixo} ${ramo} ${sufixo}`;
}

function calcMod11Digit(digits: number[], weights: number[]): number {
  let sum = 0;
  for (let i = 0; i < weights.length; i += 1) {
    sum += digits[i] * weights[i];
  }
  const rem = sum % 11;
  return rem < 2 ? 0 : 11 - rem;
}

export function generateCPF(formatted = true): string {
  const digits: number[] = [];
  for (let i = 0; i < 9; i += 1) {
    digits.push(randomInt(10));
  }
  if (digits.every((d) => d === digits[0])) {
    digits[8] = (digits[8] + 1) % 10;
  }

  const d1 = calcMod11Digit(digits, [10, 9, 8, 7, 6, 5, 4, 3, 2]);
  digits.push(d1);
  const d2 = calcMod11Digit(digits, [11, 10, 9, 8, 7, 6, 5, 4, 3, 2]);
  digits.push(d2);

  const raw = digits.join('');
  return formatted ? formatCPF(raw) : raw;
}

export function formatCPF(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 11);
  if (digits.length !== 11) return raw;
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9, 11)}`;
}

export function isValidCPF(cpf: string): boolean {
  const digits = cpf.replace(/\D/g, '').split('').map(Number);
  if (digits.length !== 11) return false;
  if (digits.every((d) => d === digits[0])) return false;

  const d1 = calcMod11Digit(digits.slice(0, 9), [10, 9, 8, 7, 6, 5, 4, 3, 2]);
  if (d1 !== digits[9]) return false;

  const d2 = calcMod11Digit(digits.slice(0, 10), [11, 10, 9, 8, 7, 6, 5, 4, 3, 2]);
  return d2 === digits[10];
}

export function generateCNPJ(formatted = true): string {
  const digits: number[] = [];
  for (let i = 0; i < 8; i += 1) {
    digits.push(randomInt(10));
  }
  // Filial 0001
  digits.push(0, 0, 0, 1);

  const w1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const d1 = calcMod11Digit(digits, w1);
  digits.push(d1);

  const w2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const d2 = calcMod11Digit(digits, w2);
  digits.push(d2);

  const raw = digits.join('');
  return formatted ? formatCNPJ(raw) : raw;
}

export function formatCNPJ(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 14);
  if (digits.length !== 14) return raw;
  return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8, 12)}-${digits.slice(12, 14)}`;
}

export function isValidCNPJ(cnpj: string): boolean {
  const digits = cnpj.replace(/\D/g, '').split('').map(Number);
  if (digits.length !== 14) return false;
  if (digits.every((d) => d === digits[0])) return false;

  const d1 = calcMod11Digit(
    digits.slice(0, 12),
    [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
  );
  if (d1 !== digits[12]) return false;

  const d2 = calcMod11Digit(
    digits.slice(0, 13),
    [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
  );
  return d2 === digits[13];
}

export function generatePIS(formatted = true): string {
  const digits: number[] = [1 + randomInt(2)]; // Inicia com 1 ou 2 (padrão comum PIS/PASEP)
  for (let i = 1; i < 10; i += 1) {
    digits.push(randomInt(10));
  }

  const weights = [3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const dv = calcMod11Digit(digits, weights);
  digits.push(dv);

  const raw = digits.join('');
  return formatted ? formatPIS(raw) : raw;
}

export function formatPIS(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 11);
  if (digits.length !== 11) return raw;
  return `${digits.slice(0, 3)}.${digits.slice(3, 8)}.${digits.slice(8, 10)}-${digits.slice(10, 11)}`;
}

export function isValidPIS(pis: string): boolean {
  const digits = pis.replace(/\D/g, '').split('').map(Number);
  if (digits.length !== 11) return false;
  if (digits.every((d) => d === 0)) return false;

  const weights = [3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const dv = calcMod11Digit(digits.slice(0, 10), weights);
  return dv === digits[10];
}
