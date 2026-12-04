// Lista de medicamentos de uso comum entre idosos, usada para sugerir o
// nome enquanto o usuário digita (evita erros de digitação).
// A função buscarMedicamentos() é o ponto onde uma API externa
// (ex.: base da Anvisa) pode ser conectada no futuro.
export const MEDICAMENTOS_COMUNS = [
  "AAS (Ácido acetilsalicílico)", "Alendronato de sódio", "Alprazolam", "Amiodarona", "Amoxicilina",
  "Anlodipino", "Atenolol", "Atorvastatina", "Azitromicina", "Bromoprida", "Captopril", "Carbonato de cálcio",
  "Carvedilol", "Cefalexina", "Ciprofloxacino", "Citalopram", "Clonazepam", "Clopidogrel", "Colecalciferol (Vitamina D)",
  "Dapagliflozina", "Dexametasona", "Diazepam", "Digoxina", "Dipirona", "Domperidona", "Donepezila", "Empagliflozina",
  "Enalapril", "Escitalopram", "Espironolactona", "Fluoxetina", "Furosemida", "Gabapentina", "Glibenclamida",
  "Gliclazida", "Hidroclorotiazida", "Ibuprofeno", "Indapamida", "Insulina NPH", "Insulina Regular", "Ivermectina",
  "Levodopa + Benserazida", "Levotiroxina", "Loratadina", "Losartana", "Memantina", "Metformina", "Metildopa",
  "Metoprolol", "Nifedipino", "Nimesulida", "Olmesartana", "Omeprazol", "Ondansetrona", "Pantoprazol",
  "Paracetamol", "Prednisona", "Pregabalina", "Propranolol", "Quetiapina", "Ranitidina", "Risperidona",
  "Rivaroxabana", "Rivastigmina", "Rosuvastatina", "Sertralina", "Sinvastatina", "Sitagliptina", "Tansulosina",
  "Tramadol", "Valsartana", "Varfarina", "Vitamina B12", "Zolpidem",
];

const normalizar = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function buscarMedicamentos(termo: string, limite = 5): string[] {
  const t = normalizar(termo.trim());
  if (t.length < 2) return [];
  const comeca = MEDICAMENTOS_COMUNS.filter((m) => normalizar(m).startsWith(t));
  const contem = MEDICAMENTOS_COMUNS.filter((m) => !normalizar(m).startsWith(t) && normalizar(m).includes(t));
  return [...comeca, ...contem].filter((m) => normalizar(m) !== t).slice(0, limite);
}
