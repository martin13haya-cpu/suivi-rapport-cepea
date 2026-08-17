"use client";

import { ChangeEvent, useMemo, useState } from "react";
import { AuthSession, signIn, signUp } from "./lib/supabase";

type Question = {
  id: number;
  section: string;
  text: string;
  points: number;
};

const centres = [
  { name: "Tanguiéta", progress: 68, status: "En cours" },
  { name: "Ouaké", progress: 54, status: "En cours" },
  { name: "Kérou", progress: 82, status: "À jour" },
  { name: "Kouandé", progress: 46, status: "À relancer" },
  { name: "Natitingou", progress: 73, status: "En cours" },
];

const initialQuestions: Question[] = [
  { id: 1, section: "Manuel de procédure", text: "Le registre de caisse est-il à jour ?", points: 8 },
  { id: 2, section: "Manuel de procédure", text: "Le registre clients/fournisseurs est-il à jour ?", points: 5 },
  { id: 3, section: "Manuel de procédure", text: "Toutes les dépenses sont-elles précédées d’une expression de besoin ?", points: 5 },
  { id: 4, section: "Procédure de traitement des opérations comptables", text: "Les pièces sont-elles classées par ordre chronologique ?", points: 5 },
  { id: 5, section: "Section production", text: "Le registre d’approvisionnement est-il à jour ?", points: 5 },
  { id: 6, section: "Section production", text: "Le registre de stock des matières premières est-il tenu ?", points: 5 },
  { id: 7, section: "Suivi des obligations fiscales", text: "Les fiches de paie sont-elles établies ?", points: 5 },
];

type Tab = "dashboard" | "centres" | "questionnaires" | "print";

const nav: { id: Tab; label: string }[] = [
  { id: "dashboard", label: "Tableau de bord" },
  { id: "centres", label: "CEPEA" },
  { id: "questionnaires", label: "Questionnaires" },
  { id: "print", label: "Formulaire imprimable" },
];

const sessionKey = "cepea-auth-session";

function savedSession() {
  if (typeof window === "undefined") return null;
  const saved = window.localStorage.getItem(sessionKey);
  return saved ? JSON.parse(saved) as AuthSession : null;
}

export default function Dashboard() {
  const [session, setSession] = useState<AuthSession | null>(savedSession);
  const [activeTab, setActiveTab] = useState<Tab>("dashboard");
  const [questions, setQuestions] = useState<Question[]>(() => {
    if (typeof window === "undefined") return initialQuestions;
    const stored = window.localStorage.getItem("cepea-questionnaire");
    return stored ? JSON.parse(stored) as Question[] : initialQuestions;
  });
  const [logo, setLogo] = useState(() => {
    if (typeof window === "undefined") return "/psariz-logo.png";
    return window.localStorage.getItem("cepea-logo") ?? "/psariz-logo.png";
  });
  const [saved, setSaved] = useState(false);

  const totalPoints = useMemo(
    () => questions.reduce((total, question) => total + question.points, 0),
    [questions],
  );

  function saveSettings() {
    window.localStorage.setItem("cepea-questionnaire", JSON.stringify(questions));
    window.localStorage.setItem("cepea-logo", logo);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2500);
  }

  function addQuestion() {
    setQuestions((current) => [
      ...current,
      {
        id: Date.now(),
        section: "Nouvelle rubrique",
        text: "Nouvelle question à compléter",
        points: 5,
      },
    ]);
  }

  function updateQuestion(id: number, field: keyof Omit<Question, "id">, value: string | number) {
    setQuestions((current) =>
      current.map((question) => question.id === id ? { ...question, [field]: value } : question),
    );
  }

  function importLogo(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setLogo(reader.result as string);
    reader.readAsDataURL(file);
  }

  function completeAuthentication(newSession: AuthSession) {
    window.localStorage.setItem(sessionKey, JSON.stringify(newSession));
    setSession(newSession);
  }

  function signOut() {
    window.localStorage.removeItem(sessionKey);
    setSession(null);
  }

  if (!session) return <AuthScreen onAuthenticated={completeAuthentication} />;

  return (
    <>
      <div className="app-shell min-h-screen bg-[#f5f7fb] text-slate-800">
        <div className="flex min-h-screen">
          <aside className="hidden w-72 shrink-0 flex-col bg-[#0b2c4d] px-5 py-7 text-white lg:flex">
            <div className="flex items-center gap-3 px-3">
              <img src={logo} alt="Logo PSARIZ SARL" className="h-11 w-11 rounded-xl bg-white object-contain p-1" />
              <div><p className="text-sm font-semibold tracking-wide">SUVI RAPPORT</p><p className="text-xs text-sky-200">CEPEA</p></div>
            </div>
            <nav className="mt-12 space-y-2" aria-label="Navigation principale">
              {nav.map((item) => (
                <button key={item.id} onClick={() => setActiveTab(item.id)} className={`w-full rounded-xl px-4 py-3 text-left text-sm font-medium transition ${activeTab === item.id ? "bg-white/15 text-white" : "text-sky-100 hover:bg-white/10 hover:text-white"}`}>
                  {item.label}
                </button>
              ))}
            </nav>
            <div className="mt-auto rounded-xl border border-white/10 bg-white/5 p-4"><p className="text-sm font-medium">Configuration</p><p className="mt-1 text-xs leading-5 text-sky-200">Les modifications sont enregistrées dans ce navigateur.</p></div>
          </aside>

          <section className="min-w-0 flex-1">
            <header className="flex h-20 items-center justify-between border-b border-slate-200 bg-white px-5 sm:px-8">
              <div className="flex items-center gap-3"><img src={logo} alt="" className="h-10 w-10 rounded-lg bg-white object-contain p-1 lg:hidden" /><div><p className="text-sm text-slate-500">Suivi des performances</p><p className="font-semibold text-[#0b2c4d]">{nav.find((item) => item.id === activeTab)?.label}</p></div></div>
              <div className="flex items-center gap-3"><button onClick={saveSettings} className="rounded-xl border border-[#0e8b78] px-3 py-2 text-sm font-semibold text-[#0e8b78] hover:bg-[#edf8f6]">Enregistrer</button><button onClick={signOut} className="hidden text-sm font-medium text-slate-500 hover:text-slate-800 sm:block">Déconnexion</button><div className="grid h-10 w-10 place-items-center rounded-full bg-[#dcefe9] text-sm font-bold text-[#0e7566]">{session.user.email?.slice(0, 2).toUpperCase() || "AD"}</div></div>
            </header>

            <div className="mx-auto max-w-7xl p-5 sm:p-8">
              {saved && <p className="mb-5 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">Les paramètres ont été enregistrés dans ce navigateur.</p>}
              {activeTab === "dashboard" && <DashboardOverview onNewReport={() => setActiveTab("print")} />}
              {activeTab === "centres" && <Centres />}
              {activeTab === "questionnaires" && <QuestionnaireEditor questions={questions} totalPoints={totalPoints} onAdd={addQuestion} onDelete={(id) => setQuestions((current) => current.filter((question) => question.id !== id))} onUpdate={updateQuestion} logo={logo} onLogoChange={importLogo} />}
              {activeTab === "print" && <PrintSetup onPrint={() => window.print()} logo={logo} totalPoints={totalPoints} />}
            </div>
          </section>
        </div>
      </div>
      <PrintableForm logo={logo} questions={questions} totalPoints={totalPoints} />
    </>
  );
}

function AuthScreen({ onAuthenticated }: { onAuthenticated: (session: AuthSession) => void }) {
  const [mode, setMode] = useState<"sign-in" | "sign-up">("sign-in");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setLoading(true);
    try {
      const result = mode === "sign-in" ? await signIn(email, password) : await signUp(email, password, fullName);
      if ("access_token" in result) {
        onAuthenticated(result);
      } else {
        setMessage("Votre compte a été créé. Consultez votre e-mail pour le confirmer, puis connectez-vous.");
        setMode("sign-in");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Impossible de poursuivre.");
    } finally {
      setLoading(false);
    }
  }

  return <main className="grid min-h-screen place-items-center bg-[#f5f7fb] p-5"><section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-sm"><div className="flex items-center gap-3"><img src="/psariz-logo.png" alt="PSARIZ SARL" className="h-14 w-14 object-contain" /><div><p className="font-semibold text-[#0b2c4d]">SUVI RAPPORT CEPEA</p><p className="text-sm text-slate-500">Accès sécurisé</p></div></div><h1 className="mt-7 text-2xl font-bold text-[#0b2c4d]">{mode === "sign-in" ? "Connexion" : "Créer un compte"}</h1><p className="mt-2 text-sm text-slate-500">{mode === "sign-in" ? "Connectez-vous pour accéder aux évaluations." : "Créez votre compte avec une adresse e-mail professionnelle."}</p><form onSubmit={submit} className="mt-6 space-y-4">{mode === "sign-up" && <label className="block text-sm font-medium text-slate-700">Nom complet<input required value={fullName} onChange={(event) => setFullName(event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-[#0e8b78]" /></label>}<label className="block text-sm font-medium text-slate-700">E-mail<input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-[#0e8b78]" /></label><label className="block text-sm font-medium text-slate-700">Mot de passe<input type="password" required minLength={6} value={password} onChange={(event) => setPassword(event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-[#0e8b78]" /></label>{message && <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800">{message}</p>}<button disabled={loading} className="w-full rounded-xl bg-[#0e8b78] px-4 py-3 text-sm font-semibold text-white disabled:opacity-60">{loading ? "Veuillez patienter…" : mode === "sign-in" ? "Se connecter" : "Créer mon compte"}</button></form><button onClick={() => { setMode(mode === "sign-in" ? "sign-up" : "sign-in"); setMessage(""); }} className="mt-5 w-full text-sm font-medium text-[#0e8b78] hover:underline">{mode === "sign-in" ? "Créer un compte" : "J’ai déjà un compte"}</button></section></main>;
}

function DashboardOverview({ onNewReport }: { onNewReport: () => void }) {
  return <><div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-sm font-medium text-[#0e8b78]">Vue d’ensemble</p><h1 className="mt-1 text-2xl font-bold text-[#0b2c4d] sm:text-3xl">Bonjour, Administrateur</h1><p className="mt-2 text-sm text-slate-500">Voici la situation des rapports CEPEA à ce jour.</p></div><button onClick={onNewReport} className="rounded-xl bg-[#0e8b78] px-4 py-3 text-sm font-semibold text-white hover:bg-[#0c7566]">Préparer un formulaire</button></div><div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[["CEPEA suivis", "5", "bg-sky-50"], ["Rapports attendus", "24", "bg-amber-50"], ["Rapports reçus", "17", "bg-emerald-50"], ["À relancer", "7", "bg-rose-50"]].map(([label, number, color]) => <article key={label} className={`rounded-2xl border border-slate-200 p-5 shadow-sm ${color}`}><p className="text-sm font-medium text-slate-500">{label}</p><p className="mt-4 text-3xl font-bold text-[#0b2c4d]">{number}</p></article>)}</div><section className="mt-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><h2 className="font-semibold text-[#0b2c4d]">Prochaine étape</h2><p className="mt-2 text-sm text-slate-600">Modifiez le questionnaire avant la prochaine évaluation, puis imprimez le formulaire avec le logo de votre structure.</p></section></>;
}

function Centres() {
  return <><div><p className="text-sm font-medium text-[#0e8b78]">Centres suivis</p><h1 className="mt-1 text-2xl font-bold text-[#0b2c4d]">CEPEA</h1><p className="mt-2 text-sm text-slate-500">Sélectionnez un centre pour consulter son suivi.</p></div><div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{centres.map((centre) => <article key={centre.name} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-start justify-between"><h2 className="font-semibold text-[#0b2c4d]">CEPEA {centre.name}</h2><span className={`rounded-full px-2.5 py-1 text-xs font-medium ${centre.status === "À relancer" ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"}`}>{centre.status}</span></div><p className="mt-5 text-3xl font-bold text-[#0b2c4d]">{centre.progress}%</p><div className="mt-3 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-[#0e8b78]" style={{ width: `${centre.progress}%` }} /></div><button className="mt-5 text-sm font-semibold text-[#0e8b78]">Voir la fiche</button></article>)}</div></>;
}

function QuestionnaireEditor({ questions, totalPoints, onAdd, onDelete, onUpdate, logo, onLogoChange }: { questions: Question[]; totalPoints: number; onAdd: () => void; onDelete: (id: number) => void; onUpdate: (id: number, field: keyof Omit<Question, "id">, value: string | number) => void; logo: string; onLogoChange: (event: ChangeEvent<HTMLInputElement>) => void }) {
  return <div><div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-sm font-medium text-[#0e8b78]">Préparer les prochaines évaluations</p><h1 className="mt-1 text-2xl font-bold text-[#0b2c4d]">Questionnaire de suivi</h1><p className="mt-2 text-sm text-slate-500">Modifiez les questions et leur valeur avant de lancer une nouvelle campagne.</p></div><button onClick={onAdd} className="rounded-xl bg-[#0e8b78] px-4 py-3 text-sm font-semibold text-white hover:bg-[#0c7566]">+ Ajouter une question</button></div><div className="mt-7 grid gap-7 xl:grid-cols-[minmax(0,1fr)_280px]"><section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="flex justify-between border-b border-slate-100 px-5 py-4"><p className="font-semibold text-[#0b2c4d]">{questions.length} questions</p><p className={`font-semibold ${totalPoints === 100 ? "text-emerald-700" : "text-amber-700"}`}>Total : {totalPoints}/100</p></div><div className="divide-y divide-slate-100">{questions.map((question, index) => <div key={question.id} className="p-5"><div className="mb-3 flex items-center justify-between"><span className="text-sm font-semibold text-[#0e8b78]">Question {index + 1}</span><button onClick={() => onDelete(question.id)} className="text-sm text-rose-600 hover:underline">Supprimer</button></div><div className="grid gap-3"><input value={question.section} onChange={(event) => onUpdate(question.id, "section", event.target.value)} aria-label="Rubrique" className="rounded-lg border border-slate-200 px-3 py-2 text-sm" /><textarea value={question.text} onChange={(event) => onUpdate(question.id, "text", event.target.value)} aria-label="Question" rows={2} className="rounded-lg border border-slate-200 px-3 py-2 text-sm" /><label className="flex items-center gap-3 text-sm text-slate-600">Valeur <input type="number" min="0" max="100" value={question.points} onChange={(event) => onUpdate(question.id, "points", Number(event.target.value))} className="w-20 rounded-lg border border-slate-200 px-3 py-2" /> points</label></div></div>)}</div></section><aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="font-semibold text-[#0b2c4d]">Logo du formulaire</h2><img src={logo} alt="Aperçu du logo" className="mt-4 h-28 w-full rounded-xl border border-slate-100 object-contain p-2" /><label className="mt-4 block cursor-pointer rounded-xl border border-dashed border-[#0e8b78] px-4 py-3 text-center text-sm font-semibold text-[#0e8b78] hover:bg-[#edf8f6]">Importer un logo<input type="file" accept="image/png,image/jpeg,image/webp" onChange={onLogoChange} className="sr-only" /></label><p className="mt-3 text-xs leading-5 text-slate-500">PNG, JPG ou WEBP. Le logo apparaîtra sur la version imprimée.</p></aside></div></div>;
}

function PrintSetup({ onPrint, logo, totalPoints }: { onPrint: () => void; logo: string; totalPoints: number }) {
  return <div className="max-w-3xl"><p className="text-sm font-medium text-[#0e8b78]">Prêt à imprimer</p><h1 className="mt-1 text-2xl font-bold text-[#0b2c4d]">Formulaire de suivi des CEPEA</h1><div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><div className="flex items-center gap-5 border-b border-slate-100 pb-5"><img src={logo} alt="Logo du formulaire" className="h-20 w-24 object-contain" /><div><p className="font-semibold text-[#0b2c4d]">RAPPORT DE SUIVI DES CEPEA</p><p className="mt-1 text-sm text-slate-500">Questionnaire actuel : {totalPoints}/100 points</p></div></div><p className="mt-5 text-sm leading-6 text-slate-600">L’impression reprend les informations générales, les colonnes Oui / Non / Note / Observation, les observations générales et les signatures du modèle Word.</p><button onClick={onPrint} className="mt-6 rounded-xl bg-[#0e8b78] px-4 py-3 text-sm font-semibold text-white hover:bg-[#0c7566]">Imprimer le formulaire</button></div></div>;
}

function PrintableForm({ logo, questions, totalPoints }: { logo: string; questions: Question[]; totalPoints: number }) {
  const grouped = questions.reduce<Record<string, Question[]>>((groups, question) => ({ ...groups, [question.section]: [...(groups[question.section] ?? []), question] }), {});
  return <section className="print-form"><header className="print-header"><img src={logo} alt="PSARIZ SARL" /><div><p>FORMULAIRE</p><h1>RAPPORT DE SUIVI DES CEPEA</h1></div><div><p>Réf : __________</p><p>Version : __________</p><p>Page : ____ / ____</p></div></header><div className="print-meta"><span>Date du suivi : __________________</span><span>Période de suivi : __________________</span><span>Service inspecté : __________________</span></div><h2>INFORMATIONS GÉNÉRALES SUR L’ENTITÉ</h2><div className="print-info"><span>Dénomination : ______________________________</span><span>Adresse : ______________________________</span><span>RCCM : ____________________________________</span><span>Téléphone : ___________________________</span><span>IFU : _______________________________________</span><span>Email : ________________________________</span></div><table><thead><tr><th>ÉLÉMENTS À INSPECTER</th><th>OUI</th><th>NON</th><th>NOTE</th><th>OBSERVATION</th></tr></thead>{Object.entries(grouped).map(([section, sectionQuestions]) => <tbody key={section}><tr className="section-row"><td colSpan={5}>{section.toUpperCase()}</td></tr>{sectionQuestions.map((question) => <tr key={question.id}><td>{question.text}</td><td>□</td><td>□</td><td>/ {question.points}</td><td></td></tr>)}</tbody>)}<tfoot><tr><td colSpan={3}>TOTAL</td><td>{totalPoints}/100</td><td></td></tr></tfoot></table><h2>OBSERVATIONS GÉNÉRALES</h2><div className="print-notes"></div><h2>ÉQUIPE DE SUIVI</h2><table><thead><tr><th>N°</th><th>NOM ET PRÉNOM(S)</th><th>FONCTION</th><th>SIGNATURE</th></tr></thead><tbody>{[1, 2, 3].map((number) => <tr key={number}><td>{number}</td><td></td><td></td><td></td></tr>)}</tbody></table></section>;
}
