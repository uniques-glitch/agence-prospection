// Modèles d'emails : demande de soutien par lettre d'intention.
// Source : document « Emails aux marques : demande de soutien ».
// Les éléments entre accolades sont remplacés pour chaque marque.
// Un élément qui reste entre accolades bloque la validation de l'email.

export type Step = "email1" | "relance1" | "relance2";

export interface Template {
  subject: string;
  body: string;
}

export const SEGMENT_TEMPLATES: Record<"A" | "B", Record<Step, Template>> = {
  A: {
    email1: {
      subject: "{Marque} et le projet {App}",
      body: `Bonjour {Prénom},

J'ai vu {détail}. C'est le type de marque que nous voulons mettre en avant sur {App}.

{App} est une application de shopping en photos et en vidéos : on achète un vêtement directement depuis la publication. Le fil ne dépend pas du budget publicitaire, donc une jeune marque y est vue autant qu'une grande.

L'application existe en version démo. Pour financer la suite, nous devons montrer aux banques que des marques veulent y vendre. Accepteriez-vous de nous soutenir par une courte lettre d'intention ? Elle ne vous engage à rien, et les marques qui nous soutiennent auront des mois offerts au lancement.

Puis-je vous envoyer le modèle ?

Tiago`,
    },
    relance1: {
      subject: "Re: {Marque} et le projet {App}",
      body: `Bonjour {Prénom},

Je reviens vers vous au sujet de {App}. Chaque lettre de marque compte dans notre dossier de financement, et celle de {Marque} aurait du poids : {détail} montre exactement ce que nous voulons mettre en avant.

La lettre tient en quelques lignes. Je peux vous envoyer un modèle prêt à signer, ou vous montrer la démo en 15 minutes si vous préférez voir l'application avant.

Tiago`,
    },
    relance2: {
      subject: "Re: {Marque} et le projet {App}",
      body: `Bonjour {Prénom},

C'est mon dernier message. Si ce n'est pas le moment, je ne vous relancerai pas. Si vous voulez soutenir le projet plus tard, il suffit de répondre « oui » à cet email et je vous envoie le modèle.

Tiago`,
    },
  },
  B: {
    email1: {
      subject: "un soutien de {Marque} pour lancer {App}",
      body: `Bonjour {Prénom},

{Marque} publie déjà des photos et des vidéos produits soignées, par exemple {détail}.

Nous développons {App}, une application de shopping où l'achat se fait directement depuis la publication, sans renvoi vers un site. Le fil est classé selon la qualité des visuels et les goûts de chacun, pas selon les dépenses publicitaires.

L'application existe en version démo. Pour financer son développement complet, nous préparons un dossier pour les banques avec des lettres d'intention de marques. Ces lettres n'engagent ni à payer ni à signer un contrat. Accepteriez-vous que {Marque} en fasse partie ? Les marques qui nous soutiennent auront des mois offerts au lancement.

Tiago`,
    },
    relance1: {
      subject: "Re: un soutien de {Marque} pour lancer {App}",
      body: `Bonjour {Prénom},

Pour préciser ma demande : la lettre dit seulement que {Marque} envisage de vendre sur {App} une fois l'application lancée. Elle ne vous engage à rien.

Je peux vous envoyer le modèle, ou vous présenter la démo en 20 minutes. Qu'est-ce qui vous arrange ?

Tiago`,
    },
    relance2: {
      subject: "Re: un soutien de {Marque} pour lancer {App}",
      body: `Bonjour {Prénom},

C'est mon dernier message. Si quelqu'un d'autre chez {Marque} décide de ce type de partenariat, pouvez-vous me donner son nom ?

Tiago`,
    },
  },
};

// Segment C : un seul message, envoyé à la main par Tiago ou un fondateur.
export const SEGMENT_C_TEMPLATE: Template = {
  subject: "{Marque} et le projet {App}",
  body: `Bonjour {Prénom},

Je lance avec mon équipe {App}, une application de shopping en photos et en vidéos, au style sobre et haut de gamme. L'achat se fait directement depuis la publication, et le fil est classé selon la qualité des contenus, pas selon les dépenses publicitaires.

Nous préparons le financement du développement complet. Le soutien de {Marque}, par une simple lettre d'intention sans engagement, pèserait beaucoup dans notre dossier. Accepteriez-vous un échange de 20 minutes pour voir la démo ?

Tiago, {App}`,
};

export const FOOTER = `--
Tiago
Chargé commercial, {App}

{Raison sociale}, SIREN {SIREN}, {Ville du siège}
Vous recevez ce message parce que votre fonction chez {Marque} est liée au développement de la marque. Nous avons trouvé votre adresse professionnelle sur {source}. Nous l'utilisons seulement pour vous présenter le projet {App} et la gardons 3 ans au plus. Détails : {Lien confidentialité}.
Pour ne plus recevoir de message, répondez « stop » ou cliquez ici : {Lien désinscription}.`;

export function templatesForSegment(segment: string): Partial<Record<Step, Template>> {
  if (segment === "A" || segment === "B") return SEGMENT_TEMPLATES[segment];
  return { email1: SEGMENT_C_TEMPLATE };
}

// Remplace {Clé} par sa valeur. Une valeur vide laisse la clé en place.
export function fillPlaceholders(text: string, values: Record<string, string | null | undefined>): string {
  return text.replace(/\{([^{}\n]+)\}/g, (match, key: string) => {
    const value = values[key.trim()];
    return value && value.trim() !== "" ? value.trim() : match;
  });
}

// Liste les éléments entre accolades qui restent à remplir.
export function missingPlaceholders(text: string): string[] {
  const found = text.match(/\{[^{}\n]+\}/g) ?? [];
  return [...new Set(found)];
}
