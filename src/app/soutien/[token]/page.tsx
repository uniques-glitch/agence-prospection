import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { query } from "@/lib/db";
import { getLetter, letterText, videoEmbed } from "@/lib/letters";
import { getSettings } from "@/lib/settings";
import { langOf, TEXTS } from "../texts";
import SignForm from "./SignForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function SupportPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const rows = await query<{ id: number; name: string; company: string | null; language: string }>(
    "SELECT id, name, company, language FROM brands WHERE support_token = $1",
    [token],
  );
  const brand = rows[0];
  if (!brand) notFound();
  const lang = langOf(brand.language);
  const t = TEXTS[lang];
  const settings = await getSettings();
  const app = settings.app_name || (lang === "en" ? "our app" : "notre application");
  const embed = settings.video_demo ? videoEmbed(settings.video_demo) : null;
  const letter = await getLetter(brand.id);
  const preview = letterText(lang, {
    company: brand.company || brand.name,
    firstName: lang === "en" ? "[first name]" : "[prénom]",
    lastName: lang === "en" ? "[last name]" : "[nom]",
    role: lang === "en" ? "[position]" : "[fonction]",
    city: lang === "en" ? "[city]" : "[ville]",
    appName: app,
    holders: settings.porteurs_projet || (lang === "en" ? "its founders" : "ses fondateurs"),
    date: lang === "en" ? "[date]" : "[date]",
  });

  return (
    <div className="support" lang={lang}>
      <h1>{t.title(app)}</h1>
      <p>{t.intro(brand.name, app)}</p>
      <p>{t.why}</p>
      {settings.video_demo && (
        <>
          <h2>{t.video}</h2>
          {embed ? (
            <div className="video">
              <iframe src={embed} title={t.video} allow="fullscreen; picture-in-picture" allowFullScreen />
            </div>
          ) : (
            <p><a href={settings.video_demo} target="_blank" rel="noreferrer">{t.video}</a></p>
          )}
        </>
      )}
      {letter ? (
        <section className="card">
          <h2 style={{ marginTop: 0 }}>{t.thanks}</h2>
          <p>{t.thanksText}</p>
          <Link href={`/soutien/${token}/lettre`}>{t.print}</Link>
        </section>
      ) : (
        <>
          <h2>{t.letter}</h2>
          <p className="muted">{t.preview}</p>
          <pre className="preview">{preview}</pre>
          <h2>{t.sign}</h2>
          <SignForm token={token} lang={lang} company={brand.company || brand.name} />
        </>
      )}
    </div>
  );
}
