export const TEXTS = {
  fr: {
    title: (app: string) => `Soutenir le projet ${app}`,
    intro: (brand: string, app: string) =>
      `Merci de prendre deux minutes pour ${brand}. ${app} est une application de shopping en photos et en vidéos : on achète un vêtement directement depuis la publication, et le fil est classé selon la qualité des visuels, pas selon les dépenses publicitaires.`,
    why: "L'application existe en version démo. Pour financer son développement complet, nous présentons aux banques des lettres de marques qui envisagent d'y vendre. Cette lettre ne vous engage à rien : ni paiement, ni contrat. Les marques qui nous soutiennent auront des mois offerts au lancement.",
    video: "La démo en vidéo",
    letter: "La lettre",
    preview: "Elle se remplit avec les informations ci-dessous.",
    company: "Société (raison sociale)",
    firstName: "Prénom",
    lastName: "Nom",
    role: "Fonction",
    email: "Email professionnel",
    city: "Ville",
    consent:
      "Je suis habilité(e) à signer au nom de cette société. J'accepte que cette lettre soit présentée aux banques et partenaires financiers du projet.",
    sign: "Signer la lettre",
    signing: "Signature…",
    thanks: "Merci, votre lettre est signée.",
    thanksText: "Elle compte beaucoup pour notre dossier. Vous pouvez l'imprimer ou l'enregistrer en PDF. Nous vous tiendrons au courant de la suite du projet.",
    print: "Voir et imprimer la lettre",
    signedOn: (date: string, name: string, email: string) => `Signée électroniquement le ${date} par ${name} (${email}).`,
    privacy: "Vos informations servent seulement à établir cette lettre et à vous tenir informé(e) du projet.",
    errors: {
      missing: "Merci de remplir tous les champs.",
      email: "Adresse email invalide.",
      consent: "Merci de cocher la case de confirmation.",
      unknown: "Ce lien n'est plus valable.",
    },
  },
  en: {
    title: (app: string) => `Support the ${app} project`,
    intro: (brand: string, app: string) =>
      `Thank you for taking two minutes for ${brand}. ${app} is a shopping app built on photos and videos: people buy a piece directly from the post, and the feed is ranked by the quality of the visuals, not by ad spend.`,
    why: "The app exists as a demo. To fund its full development, we are showing banks letters from brands that are considering selling on it. This letter commits you to nothing: no payment, no contract. Supporting brands will get free months at launch.",
    video: "The demo on video",
    letter: "The letter",
    preview: "It is filled in with the information below.",
    company: "Company (legal name)",
    firstName: "First name",
    lastName: "Last name",
    role: "Position",
    email: "Business email",
    city: "City",
    consent:
      "I am authorised to sign on behalf of this company. I agree that this letter may be shown to the project's banks and financial partners.",
    sign: "Sign the letter",
    signing: "Signing…",
    thanks: "Thank you, your letter is signed.",
    thanksText: "It means a lot for our funding file. You can print it or save it as a PDF. We will keep you posted on the project.",
    print: "View and print the letter",
    signedOn: (date: string, name: string, email: string) => `Signed electronically on ${date} by ${name} (${email}).`,
    privacy: "Your information is only used to produce this letter and to keep you informed about the project.",
    errors: {
      missing: "Please fill in all fields.",
      email: "Invalid email address.",
      consent: "Please tick the confirmation box.",
      unknown: "This link is no longer valid.",
    },
  },
};

export type Lang = keyof typeof TEXTS;
export const langOf = (l: string): Lang => (l === "en" ? "en" : "fr");
