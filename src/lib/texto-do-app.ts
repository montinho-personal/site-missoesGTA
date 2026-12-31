// O texto das fichas vem do app com anotações internas. Aqui elas viram texto para o leitor (usado por scripts/importar-app.ts).
const DATA = String.raw`(?: (?:em|de) \d{1,2}\/\d{1,2}| \(\d{1,2}\/\d{1,2}\))?`;
const QUEM = "(?:o Montinho|você)";
const TROCAS: [RegExp, string][] = [
  [new RegExp(`\\b(?:o|um) reel que ${QUEM} mandou${DATA}`, "g"), "um vídeo em rede social"],
  [new RegExp(`\\b(?:O|Um) reel que ${QUEM} mandou${DATA}`, "g"), "Um vídeo em rede social"],
  [new RegExp(`\\bdo reel que ${QUEM} mandou${DATA}`, "g"), "de um vídeo em rede social"],
  [new RegExp(`\\b(?:o|um) reel mandado pelo Montinho${DATA}`, "g"), "um vídeo em rede social"],
  [new RegExp(`\\bO reel ('[^']+') que o Montinho mandou${DATA}`, "g"), "O vídeo $1, de rede social,"],
  [new RegExp(`\\bo reel (do @\\w+) que o Montinho mandou${DATA}`, "g"), "um vídeo $1"],
  [new RegExp(`\\bNo reel do Montinho${DATA}`, "g"), "Num vídeo em rede social"],
  [new RegExp(`\\bO reel do Montinho${DATA}`, "g"), "Um vídeo em rede social"],
  [new RegExp(`\\bo reel do Montinho${DATA}`, "g"), "um vídeo em rede social"],
  [new RegExp(`\\breel do Montinho${DATA}`, "g"), "vídeo em rede social"],
  [new RegExp(`\\bReel mandado pelo Montinho${DATA}`, "g"), "Um vídeo em rede social"],
  [/\bPista do Montinho em (\d{1,2}\/\d{1,2}): um reel/g, "Pista de $1: um vídeo em rede social"],
  [/\bEm (\d{1,2}\/\d{1,2}) o Montinho gravou/g, "Em $1 a Redação gravou"],
  [/\bMandado pelo Montinho\b/g, "Vídeo em rede social"],
  [/\bna descrição que você mandou\b/g, "na descrição que circula"],
];
export const semInterno = (s: string) => TROCAS.reduce((t, [de, para]) => t.replace(de, para), s);
/** Sobrou anotação interna? O importador para e mostra o trecho. */
export const temInterno = (s: string) => /Montinho|que você mandou/.test(s);
