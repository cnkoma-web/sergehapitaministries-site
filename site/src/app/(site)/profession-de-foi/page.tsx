import type { Metadata } from "next";
import Newsletter from "@/components/layout/Newsletter";
import Footer from "@/components/layout/Footer";

const title = "Ma profession de foi | Serge Hapita Ministries";
const description =
  "Découvrez la profession de foi officielle de Serge Hapita et les convictions qui fondent son enseignement et son ministère.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/profession-de-foi" },
  openGraph: {
    type: "website",
    title,
    description,
    url: "/profession-de-foi",
    siteName: "Serge Hapita Ministries",
    locale: "fr_FR",
  },
  twitter: { card: "summary_large_image", title, description },
};

const paragraphs = [
  "Je crois en Dieu le Père, en Jésus-Christ son Fils, et au Saint-Esprit. Je crois que Jésus-Christ, par sa mort et sa résurrection, a accompli l'œuvre de notre rédemption et rendu possible une vie nouvelle pour tous ceux qui croient en lui.",
  "Je crois que celui qui reçoit Jésus-Christ reçoit la vie de Dieu et devient une nouvelle création, né de Dieu, appelé à vivre dans la conscience de sa nouvelle identité et dans la communion avec son Père céleste.",
  "Je crois que la Parole de Dieu est la vérité, qu'elle révèle la volonté du Père, notre identité en Christ et les réalités spirituelles qui nous appartiennent en lui. Elle constitue le fondement de ma foi, de mon enseignement et de ma manière de vivre.",
  "Je crois que la foi est la réponse de l'homme à la Parole de Dieu. Elle reçoit ce que Dieu a donné, s'exprime par la confession de sa Parole et se manifeste par des actes conformes à ce que nous croyons.",
  "Je crois que le Saint-Esprit habite en celui qui est né de Dieu, qu'il le conduit dans la vérité, lui révèle les profondeurs de Dieu et le rend capable de manifester la vie et la puissance de Christ.",
  "Je crois que le chrétien est appelé à connaître Dieu intimement comme son Père (Jean 17:3), afin de marcher dans son héritage en Christ et de manifester sa nature divine sur la terre.",
  "Je crois que l'Évangile de Jésus-Christ est la puissance de Dieu pour le salut de quiconque croit (Romains 1:16). Ce salut est l'œuvre de Dieu qui délivre, restaure et préserve l'homme.",
  "Ma conviction est que la vie reçue en Jésus-Christ doit être connue, vécue et manifestée.",
] as const;

export default function ProfessionDeFoiPage() {
  return (
    <div className="v2-faith-page">
      <section className="v2-faith-hero" aria-labelledby="faith-title">
        <div className="v2-faith-orbit one" aria-hidden="true" />
        <div className="v2-faith-orbit two" aria-hidden="true" />
        <div className="v2-wrap v2-faith-hero-inner">
          <h1 id="faith-title">Ma profession de foi</h1>
        </div>
      </section>

      <main className="v2-faith-document">
        <div className="v2-faith-reading">
          {paragraphs.map((paragraph, index) => (
            <p key={paragraph} className={index === paragraphs.length - 1 ? "v2-faith-conclusion" : undefined}>
              {paragraph}
            </p>
          ))}
        </div>
      </main>

      <Newsletter />
      <Footer variant="light" />
    </div>
  );
}

