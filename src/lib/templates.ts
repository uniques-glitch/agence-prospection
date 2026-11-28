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

La lettre tient en quelques lignes et se signe en ligne en deux minutes : {Lien lettre}

Si vous préférez voir l'application avant, je peux vous montrer la démo en 15 minutes.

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

Elle se signe en ligne en deux minutes : {Lien lettre}

Je peux aussi vous présenter la démo en 20 minutes, si vous le souhaitez.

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

// Versions anglaises, pour les marques hors de France. Mêmes éléments entre accolades.
export const SEGMENT_TEMPLATES_EN: Record<"A" | "B", Record<Step, Template>> = {
  A: {
    email1: {
      subject: "{Marque} and the {App} project",
      body: `Hello {Prénom},

I came across {détail}. This is exactly the kind of brand we want to showcase on {App}.

{App} is a shopping app built on photos and videos: people buy a piece directly from the post. The feed does not depend on advertising budgets, so a young brand gets the same visibility as a big one.

The app exists as a demo. To fund the next stage, we need to show banks that brands want to sell on it. Would you support us with a short letter of intent? It commits you to nothing, and supporting brands will get free months at launch.

May I send you the template?

Tiago`,
    },
    relance1: {
      subject: "Re: {Marque} and the {App} project",
      body: `Hello {Prénom},

I'm following up about {App}. Every brand letter counts in our funding file, and one from {Marque} would carry weight: {détail} shows exactly what we want to put forward.

The letter is only a few lines long and can be signed online in two minutes: {Lien lettre}

If you'd like to see the app first, I can show you the demo in 15 minutes.

Tiago`,
    },
    relance2: {
      subject: "Re: {Marque} and the {App} project",
      body: `Hello {Prénom},

This is my last message. If now is not the right time, I won't follow up again. If you'd like to support the project later, just reply "yes" to this email and I'll send you the template.

Tiago`,
    },
  },
  B: {
    email1: {
      subject: "Support from {Marque} to launch {App}",
      body: `Hello {Prénom},

{Marque} already publishes carefully crafted product photos and videos, for example {détail}.

We are building {App}, a shopping app where people buy directly from the post, with no redirect to another site. The feed is ranked by the quality of the visuals and each person's taste, not by ad spend.

The app exists as a demo. To fund its full development, we are preparing a file for banks that includes letters of intent from brands. These letters involve no payment and no contract. Would {Marque} agree to be part of it? Supporting brands will get free months at launch.

Tiago`,
    },
    relance1: {
      subject: "Re: Support from {Marque} to launch {App}",
      body: `Hello {Prénom},

To clarify my request: the letter only states that {Marque} is considering selling on {App} once the app launches. It commits you to nothing.

It can be signed online in two minutes: {Lien lettre}

I can also present the demo in 20 minutes if you wish.

Tiago`,
    },
    relance2: {
      subject: "Re: Support from {Marque} to launch {App}",
      body: `Hello {Prénom},

This is my last message. If someone else at {Marque} handles this kind of partnership, could you give me their name?

Tiago`,
    },
  },
};

export const SEGMENT_C_TEMPLATE_EN: Template = {
  subject: "{Marque} and the {App} project",
  body: `Hello {Prénom},

With my team, I am launching {App}, a shopping app built on photos and videos, with a clean, high-end style. People buy directly from the post, and the feed is ranked by the quality of the content, not by ad spend.

We are preparing the funding for full development. Support from {Marque}, through a simple letter of intent with no commitment, would carry a lot of weight in our file. Would you be open to a 20-minute call to see the demo?

Tiago, {App}`,
};

export const FOOTER_EN = `--
Tiago
Business Development, {App}

{Raison sociale}, SIREN {SIREN}, {Ville du siège}, France
You are receiving this message because your role at {Marque} relates to the brand's development. We found your business address on {source}. We use it only to present the {App} project and keep it for 3 years at most. Details: {Lien confidentialité}.
To stop receiving messages, reply "stop" or click here: {Lien désinscription}.`;

export function templatesForSegment(segment: string, language = "fr"): Partial<Record<Step, Template>> {
  const en = language === "en";
  if (segment === "A" || segment === "B") return (en ? SEGMENT_TEMPLATES_EN : SEGMENT_TEMPLATES)[segment];
  return { email1: en ? SEGMENT_C_TEMPLATE_EN : SEGMENT_C_TEMPLATE };
}

export function footerFor(language = "fr"): string {
  return language === "en" ? FOOTER_EN : FOOTER;
}

// Sans prénom connu, « Bonjour {Prénom}, » devient « Bonjour, » (« Hello, » en anglais).
export function withoutMissingFirstName(text: string, firstName: string | null | undefined): string {
  if (firstName && firstName.trim()) return text;
  return text.replace(/^(Bonjour|Hello) \{Prénom\},/m, "$1,");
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
