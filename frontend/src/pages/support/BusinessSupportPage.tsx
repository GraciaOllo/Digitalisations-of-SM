import { FormEvent, useEffect, useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Building2, Calculator, Check, ClipboardCheck, GraduationCap, Headphones, Lightbulb, Mail, MessageCircle, RotateCcw, Save, Target, TrendingUp } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../../stores/auth.store';
import { api } from '../../lib/api';

type DomainId = 'structure' | 'sales' | 'operations' | 'competition';
type BusinessType = 'informal' | 'registered';
type Assessment = { businessType: BusinessType; scores: Partial<Record<DomainId, number>>; completedActions: string[] };

const domainIds: DomainId[] = ['structure', 'sales', 'operations', 'competition'];
const storagePrefix = 'kodo_business_support';
const learningPrefix = 'kodo_learning';

type TrainingLesson = { title: string; content: string; question: string; choices: string[]; answer: number };
type TrainingCourse = { id: string; title: string; duration: string; lessons: TrainingLesson[] };
type LearningState = { guideSteps: string[]; completedLessons: string[]; weeklyTasks: string[] };
type CompanyRecords = { rccmNumber: string; taxpayerId: string; legalForm: string; whatsappPhone: string };

const trainingCourses: Record<'fr' | 'en', TrainingCourse[]> = {
  fr: [
    {
      id: 'digital-basics',
      title: 'Les bases du numérique en entreprise',
      duration: '3 leçons • 10 min',
      lessons: [
        { title: 'Organiser ses fichiers', content: 'Créez des dossiers par année et par thème (ventes, achats, clients). Utilisez des noms explicites et une sauvegarde séparée pour retrouver et protéger vos documents.', question: 'Quelle pratique aide le plus à retrouver rapidement un document ?', choices: ['Un nom clair et des dossiers cohérents', 'Tout enregistrer sur le bureau', 'Utiliser un nom différent à chaque fois'], answer: 0 },
        { title: 'Protéger ses comptes', content: 'Utilisez un mot de passe unique et difficile à deviner pour chaque compte important. Activez la validation en deux étapes lorsque c’est possible et ne partagez jamais vos codes de connexion.', question: 'Que faire si un service propose la validation en deux étapes ?', choices: ['La désactiver pour gagner du temps', 'L’activer sur les comptes importants', 'Partager le code avec son équipe'], answer: 1 },
        { title: 'Sauvegarder ses données', content: 'Gardez une copie de vos fichiers essentiels dans un espace distinct de votre appareil principal. Vérifiez périodiquement que vous pouvez bien restaurer un document.', question: 'Pourquoi tester une restauration de sauvegarde ?', choices: ['Pour vérifier que les copies sont utilisables', 'Pour libérer le clavier', 'Cela remplace les mots de passe'], answer: 0 },
      ],
    },
    {
      id: 'digital-sales',
      title: 'Vendre et gérer ses clients avec le numérique',
      duration: '3 leçons • 12 min',
      lessons: [
        { title: 'Tenir un fichier client utile', content: 'Notez les coordonnées utiles, les préférences et la date du dernier échange. Limitez les informations collectées à ce qui sert réellement votre activité.', question: 'Quel élément aide à assurer un suivi commercial ?', choices: ['La date du dernier échange', 'Le mot de passe du client', 'Des informations sans lien avec le service'], answer: 0 },
        { title: 'Répondre et relancer', content: 'Répondez avec un message clair, un prix ou une prochaine étape. Programmez une relance courtoise après un devis, sans multiplier les messages.', question: 'Après l’envoi d’un devis, quelle est la bonne pratique ?', choices: ['Relancer avec courtoisie à une date définie', 'Envoyer le même message chaque heure', 'Ne jamais noter le devis'], answer: 0 },
        { title: 'Mesurer ses ventes', content: 'Suivez le nombre de demandes reçues, les devis envoyés et les ventes conclues. Ces chiffres montrent quelles offres et quels canaux méritent vos efforts.', question: 'Quel indicateur montre les devis transformés en ventes ?', choices: ['Le taux de conversion des devis', 'La taille des fichiers', 'Le nombre de contacts dans le téléphone'], answer: 0 },
      ],
    },
    {
      id: 'online-presence',
      title: 'Présence en ligne et visibilité',
      duration: '3 leçons • 10 min',
      lessons: [
        { title: 'Présenter clairement son offre', content: 'Expliquez en quelques phrases ce que vous proposez, à qui cela s’adresse, où vous êtes situé et comment vous contacter. Utilisez des photos fidèles à vos produits ou services.', question: 'Que doit trouver rapidement un client sur votre page ?', choices: ['Votre offre et un moyen de contact', 'Uniquement des animations', 'Votre mot de passe Wi-Fi'], answer: 0 },
        { title: 'Publier avec régularité', content: 'Préparez un petit calendrier réaliste : conseils, démonstrations, nouveautés et retours clients publiés avec leur accord. Répondez aux questions dans des délais raisonnables.', question: 'Quel calendrier de publication privilégier ?', choices: ['Un rythme réaliste et régulier', 'Publier sans vérifier les informations', 'Publier uniquement une fois par an'], answer: 0 },
        { title: 'Reconnaître les risques en ligne', content: 'Vérifiez les liens avant de cliquer, méfiez-vous des demandes urgentes de paiement ou de codes et confirmez les transactions par un canal connu.', question: 'Un message demande un code de validation en urgence. Que faire ?', choices: ['Le transmettre immédiatement', 'Vérifier la demande par un canal connu', 'Publier le code dans un groupe'], answer: 1 },
      ],
    },
  ],
  en: [
    {
      id: 'digital-basics',
      title: 'Digital basics for business',
      duration: '3 lessons • 10 min',
      lessons: [
        { title: 'Organize your files', content: 'Create folders by year and topic (sales, purchases, customers). Use clear names and keep a separate backup so documents are easier to find and protect.', question: 'What helps you find a document quickly?', choices: ['Clear names and consistent folders', 'Saving everything to the desktop', 'Changing file names randomly'], answer: 0 },
        { title: 'Protect your accounts', content: 'Use a unique, hard-to-guess password for every important account. Enable two-step verification where available and never share login codes.', question: 'A service offers two-step verification. What should you do?', choices: ['Disable it for convenience', 'Enable it on important accounts', 'Share the code with your team'], answer: 1 },
        { title: 'Back up your data', content: 'Keep a copy of important files separate from your main device. Periodically check that you can restore a document.', question: 'Why test a backup restore?', choices: ['To confirm the copies are usable', 'To free up your keyboard', 'It replaces passwords'], answer: 0 },
      ],
    },
    {
      id: 'digital-sales',
      title: 'Digital customer and sales management',
      duration: '3 lessons • 12 min',
      lessons: [
        { title: 'Keep a useful customer record', content: 'Record useful contact details, preferences and the date of the last interaction. Only collect information that is useful to your business.', question: 'What helps you follow up with a customer?', choices: ['The date of your last interaction', 'The customer’s password', 'Information unrelated to your service'], answer: 0 },
        { title: 'Respond and follow up', content: 'Reply with a clear message, price or next step. Schedule a polite follow-up after a quote without sending excessive messages.', question: 'What is good practice after sending a quote?', choices: ['Follow up politely at a planned time', 'Send the same message every hour', 'Do not record the quote'], answer: 0 },
        { title: 'Measure your sales', content: 'Track enquiries received, quotes sent and sales completed. These figures show which offers and channels deserve more attention.', question: 'Which metric shows quotes converted to sales?', choices: ['Quote conversion rate', 'File size', 'Number of contacts in your phone'], answer: 0 },
      ],
    },
    {
      id: 'online-presence',
      title: 'Online presence and visibility',
      duration: '3 lessons • 10 min',
      lessons: [
        { title: 'Explain your offer clearly', content: 'Explain what you offer, who it is for, where you are based and how to reach you. Use accurate photos of your products or services.', question: 'What should a customer find quickly on your page?', choices: ['Your offer and a way to contact you', 'Animations only', 'Your Wi-Fi password'], answer: 0 },
        { title: 'Publish consistently', content: 'Prepare a realistic schedule: tips, demonstrations, updates and customer feedback shared with permission. Respond to questions in a reasonable time.', question: 'What publishing schedule should you choose?', choices: ['A realistic, consistent rhythm', 'Post without checking facts', 'Post only once a year'], answer: 0 },
        { title: 'Recognize online risks', content: 'Check links before opening them, be cautious of urgent payment or code requests, and confirm transactions through a known channel.', question: 'A message urgently asks for a verification code. What do you do?', choices: ['Send it immediately', 'Verify through a known channel', 'Post it in a group'], answer: 1 },
      ],
    },
  ],
};

const tutorialIds = ['profile', 'customers', 'billing', 'operations'] as const;

const content = {
  fr: {
    eyebrow: 'Accompagnement PME',
    title: 'Votre diagnostic de croissance',
    intro: 'Faites le point sur votre activité et obtenez des priorités concrètes pour mieux structurer votre entreprise et soutenir sa croissance.',
    profileTitle: 'Votre situation',
    profileQuestion: 'Comment décrivez-vous votre activité ?',
    informal: 'Activité informelle ou en cours de formalisation',
    registered: 'Entreprise déjà enregistrée',
    assessmentTitle: 'Auto-évaluation',
    assessmentHelp: 'Pour chaque sujet, choisissez la note qui vous ressemble : 1 = à améliorer, 5 = très bien maîtrisé.',
    scale: ['À construire', 'Débutant', 'En progrès', 'Bien maîtrisé', 'Très bien maîtrisé'],
    domains: {
      structure: { title: 'Structuration interne', question: 'Vos tâches, responsabilités, documents et chiffres clés sont-ils organisés ?' },
      sales: { title: 'Chiffre d’affaires et ventes', question: 'Suivez-vous vos ventes, vos devis, vos revenus et vos objectifs commerciaux ?' },
      operations: { title: 'Efficacité opérationnelle', question: 'Vos opérations quotidiennes sont-elles suivies et réalisées sans trop de tâches manuelles ou de retards ?' },
      competition: { title: 'Compétitivité et clients', question: 'Fidélisez-vous vos clients, recherchez-vous de nouveaux marchés et vous différenciez-vous de la concurrence ?' },
    },
    scoreTitle: 'Niveau de maturité',
    scoreUnit: 'sur 100',
    scoreIncomplete: 'Répondez aux 4 domaines pour obtenir votre diagnostic.',
    scoreLow: 'Priorité à la structuration',
    scoreMid: 'Des bases à consolider',
    scoreHigh: 'Prêt à accélérer',
    planTitle: 'Votre plan d’action prioritaire',
    planIntro: 'Commencez par les domaines qui ont besoin du plus de soutien. Cochez les actions réalisées pour suivre vos progrès.',
    actionDone: 'Action réalisée',
    actions: {
      structure: [
        'Séparez les finances de l’activité de vos dépenses personnelles et notez chaque entrée et sortie.',
        'Créez un registre simple des clients, fournisseurs, ventes et dépenses.',
        'Formalisez les rôles et les étapes principales de votre activité.',
      ],
      sales: [
        'Fixez un objectif de ventes mensuel et suivez-le chaque semaine.',
        'Enregistrez chaque devis et relancez les prospects qui n’ont pas répondu.',
        'Identifiez vos produits ou services les plus rentables et mettez-les en avant.',
      ],
      operations: [
        'Listez les tâches répétitives et définissez une méthode simple pour les réaliser.',
        'Suivez les niveaux de stock et planifiez les réapprovisionnements.',
        'Attribuez un responsable et une échéance à chaque action importante.',
      ],
      competition: [
        'Demandez régulièrement un retour à vos clients et consignez leurs besoins.',
        'Repérez un nouveau segment ou canal de vente à tester ce mois-ci.',
        'Comparez votre offre, vos prix et votre service aux alternatives du marché.',
      ],
    },
    focusLabel: 'Focus recommandé',
    allComplete: 'Excellent travail : gardez le rythme et fixez un nouvel objectif de croissance.',
    completeAssess: 'Complétez le diagnostic pour débloquer votre plan personnalisé.',
    saved: 'Vos réponses et votre progression sont enregistrées sur cet appareil.',
    reset: 'Réinitialiser le diagnostic',
    resetConfirm: 'Effacer les réponses et actions enregistrées pour cette entreprise ?',
    resetDone: 'Diagnostic réinitialisé.',
    formalizeNote: 'Pour une activité informelle, commencez par garder une trace claire de vos ventes, dépenses et clients, puis renseignez-vous auprès des services compétents sur les démarches de formalisation adaptées.',
    guideTitle: 'Guide de démarrage Kôdo',
    guideIntro: 'Suivez ces étapes courtes pour installer de bonnes habitudes de gestion dans votre espace.',
    guideSteps: [
      { title: 'Organisez votre équipe', text: 'Créez ou complétez les fiches des personnes qui participent à votre activité.' },
      { title: 'Enregistrez vos clients', text: 'Créez une fiche client avant de préparer un devis ou une facture.' },
      { title: 'Suivez les ventes et les dépenses', text: 'Émettez vos devis et factures, puis consultez régulièrement votre chiffre d’affaires.' },
      { title: 'Organisez le travail', text: 'Utilisez les opérations pour planifier les tâches, les projets et les rendez-vous.' },
    ],
    guideProgress: 'étapes terminées',
    toolsTitle: 'Outils de productivité',
    toolsIntro: 'Des outils simples pour estimer vos résultats et organiser votre semaine.',
    calculatorTitle: 'Estimateur de marge',
    calculatorIntro: 'Saisissez vos ventes et vos coûts sur une même période.',
    revenue: 'Ventes / chiffre d’affaires (FCFA)',
    costs: 'Coûts et dépenses (FCFA)',
    margin: 'Marge estimée',
    marginRate: 'Taux de marge sur ventes',
    weeklyTitle: 'Ma liste de priorités',
    taskPlaceholder: 'Ex. Relancer les clients après un devis',
    addTask: 'Ajouter une priorité',
    removeTask: 'Supprimer',
    emptyTasks: 'Ajoutez une priorité pour commencer à organiser votre semaine.',
    helpTitle: 'Besoin d’une assistance directe ?',
    helpIntro: 'Contactez l’équipe pour une question sur Kôdo ou pour demander un accompagnement.',
    helpEmail: 'Écrire à l’assistance',
    helpWhatsApp: 'Contacter par WhatsApp',
    helpNotConfigured: 'Les coordonnées d’assistance ne sont pas encore configurées. Demandez à l’administrateur de renseigner VITE_SUPPORT_EMAIL ou VITE_SUPPORT_WHATSAPP_NUMBER.',
    trainingTitle: 'Mini-formations TIC',
    trainingIntro: 'Des modules courts, interactifs et pratiques pour utiliser le numérique dans votre activité.',
    startCourse: 'Commencer',
    lesson: 'Leçon',
    of: 'sur',
    checkAnswer: 'Vérifier ma réponse',
    correctAnswer: 'Bonne réponse ! Vous pouvez passer à la suite.',
    wrongAnswer: 'Ce n’est pas encore la bonne réponse. Relisez la leçon et réessayez.',
    chooseAnswer: 'Choisissez une réponse avant de vérifier.',
    nextLesson: 'Leçon suivante',
    courseComplete: 'Formation terminée !',
    courseProgress: 'leçons terminées',
    selectCourse: 'Choisir une formation',
    savedLearning: 'Votre progression est enregistrée sur cet appareil.',
    untitledTask: 'Nouvelle priorité',
    hours: 'h',
    rate: 'FCFA/h',
    negativeMargin: 'Vos coûts dépassent vos ventes pour cette période.',
    recordsTitle: 'Documents et références de l’entreprise',
    recordsIntro: 'Conservez ici les références des documents officiels de votre entreprise inscrite sur Kôdo.',
    rccm: 'Numéro du registre de commerce (RCCM)',
    taxpayerId: 'Numéro d’identifiant fiscal (NIU / IFU)',
    legalForm: 'Forme juridique',
    whatsappPhone: 'Numéro WhatsApp professionnel',
    recordsSave: 'Enregistrer les références',
    recordsSaved: 'Références enregistrées.',
    recordsNote: 'Kôdo conserve vos références pour le suivi de votre activité ; la plateforme ne délivre pas les documents officiels.',
    recordsManagerOnly: 'La modification des références est réservée au propriétaire ou à l’administrateur de l’entreprise.',
    recordsLoadError: 'Impossible de charger les références de l’entreprise.',
  },
  en: {
    eyebrow: 'SME support',
    title: 'Your growth assessment',
    intro: 'Review your business and get practical priorities to structure your operations and support sustainable growth.',
    profileTitle: 'Your situation',
    profileQuestion: 'How would you describe your business?',
    informal: 'Informal business or currently formalizing',
    registered: 'Registered business',
    assessmentTitle: 'Self-assessment',
    assessmentHelp: 'For each area, choose the score that fits: 1 = needs work, 5 = very well managed.',
    scale: ['To build', 'Beginner', 'Progressing', 'Well managed', 'Strongly managed'],
    domains: {
      structure: { title: 'Internal structure', question: 'Are your tasks, responsibilities, records and key figures organized?' },
      sales: { title: 'Revenue and sales', question: 'Do you track sales, quotes, revenue and commercial goals?' },
      operations: { title: 'Operational efficiency', question: 'Are daily operations tracked and completed without excessive manual work or delays?' },
      competition: { title: 'Competitiveness and customers', question: 'Do you retain customers, explore new markets and differentiate your offer?' },
    },
    scoreTitle: 'Business maturity',
    scoreUnit: 'out of 100',
    scoreIncomplete: 'Rate all 4 areas to get your assessment.',
    scoreLow: 'Prioritize structuring',
    scoreMid: 'Strengthen your foundations',
    scoreHigh: 'Ready to accelerate',
    planTitle: 'Your priority action plan',
    planIntro: 'Start with the areas needing the most support. Check off completed actions to track progress.',
    actionDone: 'Action completed',
    actions: {
      structure: [
        'Separate business finances from personal spending and record every transaction.',
        'Create a simple record of customers, suppliers, sales and expenses.',
        'Define roles and document the main steps in your business.',
      ],
      sales: [
        'Set a monthly sales target and review it every week.',
        'Record each quote and follow up with prospects who have not responded.',
        'Identify your most profitable products or services and promote them.',
      ],
      operations: [
        'List repetitive tasks and define a simple, consistent way to complete them.',
        'Track stock levels and plan replenishment.',
        'Assign an owner and deadline to each important action.',
      ],
      competition: [
        'Regularly ask customers for feedback and record what they need.',
        'Identify one new customer segment or sales channel to test this month.',
        'Compare your offer, pricing and service with alternatives in the market.',
      ],
    },
    focusLabel: 'Recommended focus',
    allComplete: 'Great work: keep the momentum and set a new growth goal.',
    completeAssess: 'Complete the assessment to unlock your personalized action plan.',
    saved: 'Your answers and progress are saved on this device.',
    reset: 'Reset assessment',
    resetConfirm: 'Clear saved answers and actions for this business?',
    resetDone: 'Assessment reset.',
    formalizeNote: 'For an informal business, start by keeping clear records of sales, expenses and customers, then ask the relevant local services about suitable formalization steps.',
    guideTitle: 'Kôdo quick-start guide',
    guideIntro: 'Follow these short steps to build good management habits in your workspace.',
    guideSteps: [
      { title: 'Organize your team', text: 'Create or complete records for the people who contribute to your business.' },
      { title: 'Record your customers', text: 'Create a customer record before preparing a quote or invoice.' },
      { title: 'Track sales and expenses', text: 'Create quotes and invoices, then review your revenue regularly.' },
      { title: 'Organize your work', text: 'Use Operations to plan tasks, projects and appointments.' },
    ],
    guideProgress: 'steps completed',
    toolsTitle: 'Productivity tools',
    toolsIntro: 'Simple tools to estimate results and organize your week.',
    calculatorTitle: 'Margin estimator',
    calculatorIntro: 'Enter your sales and costs for the same period.',
    revenue: 'Sales / revenue (XAF)',
    costs: 'Costs and expenses (XAF)',
    margin: 'Estimated margin',
    marginRate: 'Margin rate on sales',
    weeklyTitle: 'My priority list',
    taskPlaceholder: 'e.g. Follow up with customers after a quote',
    addTask: 'Add priority',
    removeTask: 'Remove',
    emptyTasks: 'Add a priority to start organizing your week.',
    helpTitle: 'Need direct assistance?',
    helpIntro: 'Contact the team with a Kôdo question or to request business support.',
    helpEmail: 'Email support',
    helpWhatsApp: 'Contact on WhatsApp',
    helpNotConfigured: 'Support contacts are not configured yet. Ask an administrator to set VITE_SUPPORT_EMAIL or VITE_SUPPORT_WHATSAPP_NUMBER.',
    trainingTitle: 'ICT mini-courses',
    trainingIntro: 'Short, interactive and practical modules to use digital tools in your business.',
    startCourse: 'Start course',
    lesson: 'Lesson',
    of: 'of',
    checkAnswer: 'Check my answer',
    correctAnswer: 'Correct! You can continue.',
    wrongAnswer: 'Not quite. Review the lesson and try again.',
    chooseAnswer: 'Choose an answer before checking.',
    nextLesson: 'Next lesson',
    courseComplete: 'Course completed!',
    courseProgress: 'lessons completed',
    selectCourse: 'Select a course',
    savedLearning: 'Your progress is saved on this device.',
    untitledTask: 'New priority',
    hours: 'h',
    rate: 'XAF/h',
    negativeMargin: 'Your costs exceed your sales for this period.',
    recordsTitle: 'Company records and references',
    recordsIntro: 'Keep references for your registered company’s official documents here.',
    rccm: 'Trade and Personal Property Credit Register (RCCM) number',
    taxpayerId: 'Taxpayer identification number (NIU / IFU)',
    legalForm: 'Legal form',
    whatsappPhone: 'Business WhatsApp number',
    recordsSave: 'Save company references',
    recordsSaved: 'Company references saved.',
    recordsNote: 'Kôdo stores these references to support your business management; the platform does not issue official documents.',
    recordsManagerOnly: 'Only the company owner or an administrator can edit these references.',
    recordsLoadError: 'Unable to load company records.',
  },
};

function readAssessment(key: string): Assessment {
  const raw = localStorage.getItem(key);
  if (!raw) return { businessType: 'informal', scores: {}, completedActions: [] };
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) throw new Error('Invalid saved assessment');
    const value = parsed as Partial<Assessment>;
    const scores = Object.fromEntries(
      Object.entries(value.scores || {}).filter(([, score]) => typeof score === 'number' && score >= 1 && score <= 5),
    ) as Assessment['scores'];
    const businessType = value.businessType === 'registered' ? 'registered' : 'informal';
    const completedActions = Array.isArray(value.completedActions)
      ? value.completedActions.filter((item): item is string => typeof item === 'string')
      : [];
    return { businessType, scores, completedActions };
  } catch {
    return { businessType: 'informal', scores: {}, completedActions: [] };
  }
}

function readLearningState(key: string): LearningState {
  const raw = localStorage.getItem(key);
  if (!raw) return { guideSteps: [], completedLessons: [], weeklyTasks: [] };
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) throw new Error('Invalid learning progress');
    const value = parsed as Partial<LearningState>;
    return {
      guideSteps: Array.isArray(value.guideSteps) ? value.guideSteps.filter((id): id is string => typeof id === 'string') : [],
      completedLessons: Array.isArray(value.completedLessons) ? value.completedLessons.filter((id): id is string => typeof id === 'string') : [],
      weeklyTasks: Array.isArray(value.weeklyTasks) ? value.weeklyTasks.filter((task): task is string => typeof task === 'string') : [],
    };
  } catch {
    return { guideSteps: [], completedLessons: [], weeklyTasks: [] };
  }
}

export default function BusinessSupportPage() {
  const { i18n } = useTranslation();
  const user = useAuthStore((state) => state.user);
  const canEditCompany = ['owner', 'admin', 'super_admin'].includes(user?.role || '');
  const locale = i18n.language.startsWith('en') ? 'en' : 'fr';
  const copy = content[locale];
  const storageKey = `${storagePrefix}:${user?.companyId || 'default'}`;
  const learningKey = `${learningPrefix}:${user?.companyId || 'default'}`;
  const [storedAssessment, setStoredAssessment] = useState<{ key: string; value: Assessment }>(() => ({
    key: storageKey,
    value: readAssessment(storageKey),
  }));
  const assessment = storedAssessment.key === storageKey ? storedAssessment.value : readAssessment(storageKey);
  const [storedLearning, setStoredLearning] = useState<{ key: string; value: LearningState }>(() => ({
    key: learningKey,
    value: readLearningState(learningKey),
  }));
  const learning = storedLearning.key === learningKey ? storedLearning.value : readLearningState(learningKey);
  const [notice, setNotice] = useState('');
  const [salesInput, setSalesInput] = useState('');
  const [costInput, setCostInput] = useState('');
  const [newTask, setNewTask] = useState('');
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [lessonIndex, setLessonIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [quizFeedback, setQuizFeedback] = useState<'correct' | 'wrong' | 'choose' | ''>('');
  const [companyRecords, setCompanyRecords] = useState<CompanyRecords>({ rccmNumber: '', taxpayerId: '', legalForm: '', whatsappPhone: '' });
  const [recordsLoaded, setRecordsLoaded] = useState(false);
  const [savingRecords, setSavingRecords] = useState(false);
  const [recordsMessage, setRecordsMessage] = useState('');
  const [recordsError, setRecordsError] = useState('');
  const courses = trainingCourses[locale];
  const activeCourse = courses.find((course) => course.id === selectedCourseId);
  const activeLesson = activeCourse?.lessons[lessonIndex];
  const salesValue = Number(salesInput) || 0;
  const costsValue = Number(costInput) || 0;
  const marginValue = salesValue - costsValue;
  const marginPercent = salesValue > 0 ? Math.round((marginValue / salesValue) * 100) : null;

  useEffect(() => {
    if (storedAssessment.key !== storageKey) {
      setStoredAssessment({ key: storageKey, value: readAssessment(storageKey) });
    }
  }, [storageKey]);

  useEffect(() => {
    if (storedLearning.key !== learningKey) {
      setStoredLearning({ key: learningKey, value: readLearningState(learningKey) });
    }
  }, [learningKey]);

  useEffect(() => {
    let active = true;
    setRecordsLoaded(false);
    api<CompanyRecords>('/companies/current')
      .then((records) => {
        if (!active) return;
        setCompanyRecords({
          rccmNumber: records.rccmNumber || '',
          taxpayerId: records.taxpayerId || '',
          legalForm: records.legalForm || '',
          whatsappPhone: records.whatsappPhone || '',
        });
        setRecordsLoaded(true);
      })
      .catch(() => {
        if (active) {
          setRecordsError(copy.recordsLoadError);
          setRecordsLoaded(true);
        }
      });
    return () => { active = false; };
  }, [storageKey, copy.recordsLoadError]);

  useEffect(() => {
    if (storedAssessment.key === storageKey) {
      localStorage.setItem(storageKey, JSON.stringify(storedAssessment.value));
    }
  }, [storedAssessment, storageKey]);

  useEffect(() => {
    if (storedLearning.key === learningKey) {
      localStorage.setItem(learningKey, JSON.stringify(storedLearning.value));
    }
  }, [storedLearning, learningKey]);

  const answeredCount = domainIds.filter((id) => assessment.scores[id] !== undefined).length;
  const average = answeredCount === domainIds.length
    ? Math.round((domainIds.reduce((total, id) => total + (assessment.scores[id] || 0), 0) / (domainIds.length * 5)) * 100)
    : null;
  const priorityDomains = useMemo(() => {
    if (answeredCount !== domainIds.length) return [];
    return [...domainIds].sort((a, b) => (assessment.scores[a] || 0) - (assessment.scores[b] || 0)).slice(0, 3);
  }, [assessment.scores, answeredCount]);
  const scoreMessage = average === null ? copy.scoreIncomplete : average < 45 ? copy.scoreLow : average < 75 ? copy.scoreMid : copy.scoreHigh;

  function updateAssessment(updater: (current: Assessment) => Assessment) {
    setStoredAssessment((current) => ({
      key: storageKey,
      value: updater(current.key === storageKey ? current.value : readAssessment(storageKey)),
    }));
    setNotice('');
  }

  function updateLearning(updater: (current: LearningState) => LearningState) {
    setStoredLearning((current) => ({
      key: learningKey,
      value: updater(current.key === learningKey ? current.value : readLearningState(learningKey)),
    }));
  }

  function addWeeklyTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const task = newTask.trim();
    if (!task) return;
    updateLearning((current) => ({ ...current, weeklyTasks: [...current.weeklyTasks, task] }));
    setNewTask('');
  }

  function selectCourse(course: TrainingCourse) {
    setSelectedCourseId(course.id);
    const nextLesson = course.lessons.findIndex((_, index) => !learning.completedLessons.includes(`${course.id}:${index}`));
    setLessonIndex(nextLesson === -1 ? course.lessons.length - 1 : nextLesson);
    setSelectedAnswer(null);
    setQuizFeedback('');
  }

  function checkLessonAnswer() {
    if (!activeCourse || !activeLesson || selectedAnswer === null) {
      setQuizFeedback('choose');
      return;
    }
    if (selectedAnswer === activeLesson.answer) {
      const lessonId = `${activeCourse.id}:${lessonIndex}`;
      updateLearning((current) => ({
        ...current,
        completedLessons: current.completedLessons.includes(lessonId)
          ? current.completedLessons
          : [...current.completedLessons, lessonId],
      }));
      setQuizFeedback('correct');
    } else {
      setQuizFeedback('wrong');
    }
  }

  function advanceLesson() {
    if (!activeCourse) return;
    setLessonIndex((current) => Math.min(current + 1, activeCourse.lessons.length - 1));
    setSelectedAnswer(null);
    setQuizFeedback('');
  }

  async function saveCompanyRecords(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingRecords(true);
    setRecordsError('');
    setRecordsMessage('');
    try {
      const saved = await api<CompanyRecords>('/companies/current/records', {
        method: 'PATCH',
        body: JSON.stringify(companyRecords),
      });
      setCompanyRecords(saved);
      setRecordsMessage(copy.recordsSaved);
    } catch (cause) {
      setRecordsError(cause instanceof Error ? cause.message : copy.recordsLoadError);
    } finally {
      setSavingRecords(false);
    }
  }

  const supportEmail = import.meta.env.VITE_SUPPORT_EMAIL?.trim();
  const supportWhatsApp = (import.meta.env.VITE_SUPPORT_WHATSAPP_NUMBER || '237698062900').replace(/\D/g, '');

  function toggleAction(actionId: string) {
    updateAssessment((current) => ({
      ...current,
      completedActions: current.completedActions.includes(actionId)
        ? current.completedActions.filter((id) => id !== actionId)
        : [...current.completedActions, actionId],
    }));
  }

  function resetAssessment() {
    if (!window.confirm(copy.resetConfirm)) return;
    setStoredAssessment({ key: storageKey, value: { businessType: 'informal', scores: {}, completedActions: [] } });
    setNotice(copy.resetDone);
  }

  return (
    <div className="space-y-6">
      <header className="overflow-hidden rounded-[28px] bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950 p-6 text-white shadow-xl shadow-teal-950/10 sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-teal-100"><Lightbulb size={13} />{copy.eyebrow}</p>
            <h1 className="mt-4 text-3xl font-black tracking-tight sm:text-4xl">{copy.title}</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300">{copy.intro}</p>
          </div>
          <div className="min-w-[220px] rounded-2xl border border-white/10 bg-white/[0.08] p-4">
            <div className="flex items-center justify-between gap-3 text-xs font-semibold text-teal-100"><span>{copy.assessmentTitle}</span><span>{answeredCount}/4</span></div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-teal-300 transition-all" style={{ width: `${answeredCount / domainIds.length * 100}%` }} /></div>
            <p className="mt-2 text-xs text-slate-300">{average === null ? copy.scoreIncomplete : `${average} ${copy.scoreUnit}`}</p>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap gap-2">
          <a href="#assessment" className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-slate-900 hover:bg-teal-50"><Target size={15} />{locale === 'fr' ? 'Faire mon bilan' : 'Start my assessment'}<ArrowRight size={14} /></a>
          <a href="#guide" className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10"><BookOpen size={15} />{locale === 'fr' ? 'Guide de démarrage' : 'Quick-start guide'}</a>
          <a href="#training" className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10"><GraduationCap size={15} />{copy.trainingTitle}</a>
          <button type="button" onClick={resetAssessment} className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-3 py-2 text-sm font-semibold text-slate-200 hover:bg-white/10"><RotateCcw size={15} />{copy.reset}</button>
        </div>
      </header>

      <nav aria-label={locale === 'fr' ? 'Rubriques de l’accompagnement' : 'Support sections'} className="flex gap-2 overflow-x-auto pb-1">
        {[
          { id: 'assessment', label: locale === 'fr' ? 'Mon bilan' : 'My assessment', Icon: Target },
          { id: 'guide', label: locale === 'fr' ? 'Guide' : 'Guide', Icon: BookOpen },
          { id: 'productivity', label: locale === 'fr' ? 'Outils pratiques' : 'Practical tools', Icon: Calculator },
          { id: 'training', label: locale === 'fr' ? 'Formations' : 'Training', Icon: GraduationCap },
          { id: 'assistance', label: locale === 'fr' ? 'Aide directe' : 'Get help', Icon: Headphones },
        ].map(({ id, label, Icon }) => <a key={id} href={`#${id}`} className="inline-flex shrink-0 items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 transition hover:border-teal-300 hover:text-teal-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"><Icon size={14} />{label}</a>)}
      </nav>

      <section id="guide" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex items-center gap-2"><BookOpen size={19} className="text-teal-700" /><div><h2 className="text-lg font-bold">{copy.guideTitle}</h2><p className="text-sm text-slate-500">{copy.guideIntro}</p></div></div>
        <div className="mb-3 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><div className="h-full rounded-full bg-teal-600 transition-all" style={{ width: `${(learning.guideSteps.length / tutorialIds.length) * 100}%` }} /></div>
        <p className="mb-3 text-xs text-slate-500">{learning.guideSteps.length}/{tutorialIds.length} {copy.guideProgress}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {copy.guideSteps.map((step, index) => {
            const done = learning.guideSteps.includes(tutorialIds[index]);
            const paths = ['/employees', '/customers', '/billing', '/operations'];
            const labels = locale === 'fr' ? ['Ouvrir le profil équipe', 'Ouvrir les clients', 'Ouvrir la facturation', 'Ouvrir les opérations'] : ['Open team profile', 'Open customers', 'Open billing', 'Open operations'];
            return <div key={tutorialIds[index]} className="flex gap-3 rounded-xl border border-slate-100 p-3 dark:border-slate-800">
              <button type="button" aria-label={step.title} aria-pressed={done} onClick={() => updateLearning((current) => ({ ...current, guideSteps: done ? current.guideSteps.filter((id) => id !== tutorialIds[index]) : [...current.guideSteps, tutorialIds[index]] }))} className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${done ? 'border-teal-700 bg-teal-700 text-white' : 'border-slate-300 text-transparent dark:border-slate-600'}`}><Check size={14} /></button>
              <div><h3 className="text-sm font-bold">{step.title}</h3><p className="mt-1 text-xs leading-5 text-slate-500">{step.text}</p><Link to={paths[index]} className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-teal-700 hover:underline dark:text-teal-300">{labels[index]}<ArrowRight size={13} /></Link></div>
            </div>;
          })}
        </div>
      </section>

      <section id="company-records" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex items-center gap-2"><Building2 size={19} className="text-teal-700" /><div><h2 className="text-lg font-bold">{copy.recordsTitle}</h2><p className="text-sm text-slate-500">{copy.recordsIntro}</p></div></div>
        <form onSubmit={saveCompanyRecords} className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <label className="space-y-1.5 text-sm font-semibold">{copy.rccm}<input className="field w-full" maxLength={100} disabled={!canEditCompany || !recordsLoaded} value={companyRecords.rccmNumber} onChange={(event) => setCompanyRecords((current) => ({ ...current, rccmNumber: event.target.value }))} /></label>
            <label className="space-y-1.5 text-sm font-semibold">{copy.taxpayerId}<input className="field w-full" maxLength={100} disabled={!canEditCompany || !recordsLoaded} value={companyRecords.taxpayerId} onChange={(event) => setCompanyRecords((current) => ({ ...current, taxpayerId: event.target.value }))} /></label>
            <label className="space-y-1.5 text-sm font-semibold">{copy.legalForm}<input className="field w-full" maxLength={100} disabled={!canEditCompany || !recordsLoaded} value={companyRecords.legalForm} onChange={(event) => setCompanyRecords((current) => ({ ...current, legalForm: event.target.value }))} placeholder="SARL, SA, établissement..." /></label>
            <label className="space-y-1.5 text-sm font-semibold">{copy.whatsappPhone}<input type="tel" className="field w-full" maxLength={30} disabled={!canEditCompany || !recordsLoaded} value={companyRecords.whatsappPhone} onChange={(event) => setCompanyRecords((current) => ({ ...current, whatsappPhone: event.target.value }))} placeholder="+237 6XX XX XX XX" /></label>
          </div>
          {recordsError && <p role="alert" className="text-sm font-semibold text-rose-700 dark:text-rose-300">{recordsError}</p>}
          {recordsMessage && <p role="status" className="text-sm font-semibold text-teal-700 dark:text-teal-300">{recordsMessage}</p>}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="max-w-2xl text-xs leading-5 text-slate-500">{canEditCompany ? copy.recordsNote : copy.recordsManagerOnly}</p>
            {canEditCompany && <button type="submit" disabled={!recordsLoaded || savingRecords} className="inline-flex items-center gap-2 rounded-xl bg-teal-800 px-4 py-2.5 text-sm font-bold text-white hover:bg-teal-700 disabled:opacity-50"><Save size={15} />{copy.recordsSave}</button>}
          </div>
        </form>
      </section>

      <section id="productivity" className="scroll-mt-24">
        <div className="mb-4 flex items-center gap-2"><Calculator size={19} className="text-teal-700" /><div><h2 className="text-lg font-bold">{copy.toolsTitle}</h2><p className="text-sm text-slate-500">{copy.toolsIntro}</p></div></div>
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="font-bold">{copy.calculatorTitle}</h3><p className="mt-1 text-xs text-slate-500">{copy.calculatorIntro}</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="space-y-1.5 text-xs font-semibold">{copy.revenue}<input type="number" min="0" step="1" className="field w-full" value={salesInput} onChange={(event) => setSalesInput(event.target.value)} inputMode="decimal" /></label>
              <label className="space-y-1.5 text-xs font-semibold">{copy.costs}<input type="number" min="0" step="1" className="field w-full" value={costInput} onChange={(event) => setCostInput(event.target.value)} inputMode="decimal" /></label>
            </div>
            <div className="mt-4 rounded-xl bg-teal-50 p-4 dark:bg-teal-950">
              <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">{copy.margin}</div>
              <div className={`mt-1 text-2xl font-black ${marginValue < 0 ? 'text-rose-700 dark:text-rose-300' : 'text-teal-800 dark:text-teal-200'}`}>{marginValue.toLocaleString(locale === 'fr' ? 'fr-FR' : 'en-US')} FCFA</div>
              <div className="mt-1 text-xs text-slate-500">{copy.marginRate}: {marginPercent === null ? '—' : `${marginPercent}%`}</div>
              {marginValue < 0 && <p role="status" className="mt-2 text-xs font-semibold text-rose-700 dark:text-rose-300">{copy.negativeMargin}</p>}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="font-bold">{copy.weeklyTitle}</h3>
            <form onSubmit={addWeeklyTask} className="mt-3 flex gap-2">
              <input className="field min-w-0 flex-1" value={newTask} onChange={(event) => setNewTask(event.target.value)} placeholder={copy.taskPlaceholder} maxLength={120} />
              <button type="submit" disabled={!newTask.trim()} className="rounded-xl bg-teal-800 px-3 py-2 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50">{copy.addTask}</button>
            </form>
            {learning.weeklyTasks.length === 0 ? <p className="mt-4 text-sm text-slate-500">{copy.emptyTasks}</p> : <ul className="mt-3 space-y-2">{learning.weeklyTasks.map((task, index) => <li key={`${task}-${index}`} className="flex items-start justify-between gap-3 rounded-lg border border-slate-100 p-3 text-sm dark:border-slate-800"><span>{task}</span><button type="button" aria-label={copy.removeTask} onClick={() => updateLearning((current) => ({ ...current, weeklyTasks: current.weeklyTasks.filter((_, taskIndex) => taskIndex !== index) }))} className="shrink-0 text-xs font-semibold text-rose-700 hover:underline dark:text-rose-300">{copy.removeTask}</button></li>)}</ul>}
          </div>
        </div>
      </section>

      <section id="assistance" className="scroll-mt-24 flex flex-col gap-4 rounded-2xl border border-teal-200 bg-teal-50 p-5 sm:flex-row sm:items-center sm:justify-between dark:border-teal-900 dark:bg-teal-950">
        <div className="flex gap-3"><Headphones size={22} className="mt-0.5 shrink-0 text-teal-800 dark:text-teal-200" /><div><h2 className="font-bold">{copy.helpTitle}</h2><p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{copy.helpIntro}</p>{!supportEmail && !supportWhatsApp && <p className="mt-2 text-xs text-slate-500">{copy.helpNotConfigured}</p>}</div></div>
        <div className="flex shrink-0 flex-wrap gap-2">
          {supportEmail && <a href={`mailto:${supportEmail}?subject=${encodeURIComponent(locale === 'fr' ? 'Demande d’assistance Kôdo' : 'Kôdo support request')}`} className="inline-flex items-center gap-2 rounded-xl bg-teal-800 px-3 py-2 text-sm font-bold text-white hover:bg-teal-700"><Mail size={15} />{copy.helpEmail}</a>}
          {supportWhatsApp && <a href={`https://wa.me/${supportWhatsApp}?text=${encodeURIComponent(locale === 'fr' ? 'Bonjour, j’ai besoin d’assistance sur Kôdo.' : 'Hello, I need help with Kôdo.')}`} className="inline-flex items-center gap-2 rounded-xl border border-teal-800 px-3 py-2 text-sm font-bold text-teal-900 hover:bg-teal-100 dark:text-teal-100 dark:hover:bg-teal-900"><MessageCircle size={15} />{copy.helpWhatsApp} +237 698 062 900</a>}
        </div>
      </section>

      <section id="training" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex items-center gap-2"><GraduationCap size={21} className="text-teal-700" /><div><h2 className="text-lg font-bold">{copy.trainingTitle}</h2><p className="text-sm text-slate-500">{copy.trainingIntro}</p></div></div>
        <div className="grid gap-3 md:grid-cols-3">
          {courses.map((course) => {
            const completed = course.lessons.filter((_, index) => learning.completedLessons.includes(`${course.id}:${index}`)).length;
            const selected = selectedCourseId === course.id;
            return <button key={course.id} type="button" onClick={() => selectCourse(course)} aria-pressed={selected} className={`rounded-xl border p-4 text-left transition ${selected ? 'border-teal-700 bg-teal-50 dark:bg-teal-950' : 'border-slate-200 hover:border-teal-400 dark:border-slate-700'}`}>
              <span className="text-xs font-bold uppercase tracking-wide text-teal-700">{course.duration}</span><span className="mt-2 block font-bold">{course.title}</span><span className="mt-2 block text-xs text-slate-500">{completed}/{course.lessons.length} {copy.courseProgress}</span><span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-teal-800 dark:text-teal-200">{copy.startCourse}<ArrowRight size={13} /></span>
            </button>;
          })}
        </div>
        {activeCourse && activeLesson && <div className="mt-5 rounded-xl border border-teal-100 bg-slate-50 p-4 dark:border-teal-900 dark:bg-slate-950">
          <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-bold">{activeCourse.title}</h3><span className="text-xs font-semibold text-slate-500">{copy.lesson} {lessonIndex + 1} {copy.of} {activeCourse.lessons.length}</span></div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"><div className="h-full rounded-full bg-teal-600" style={{ width: `${((lessonIndex + 1) / activeCourse.lessons.length) * 100}%` }} /></div>
          <h4 className="mt-4 text-sm font-bold">{activeLesson.title}</h4><p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{activeLesson.content}</p>
          <fieldset className="mt-4 space-y-2"><legend className="mb-2 text-sm font-semibold">{activeLesson.question}</legend>{activeLesson.choices.map((choice, index) => <label key={choice} className={`flex cursor-pointer items-start gap-2 rounded-lg border p-2.5 text-sm ${selectedAnswer === index ? 'border-teal-700 bg-teal-50 dark:bg-teal-950' : 'border-slate-200 dark:border-slate-700'}`}><input type="radio" name={`lesson-${activeCourse.id}-${lessonIndex}`} checked={selectedAnswer === index} onChange={() => { setSelectedAnswer(index); setQuizFeedback(''); }} className="mt-1 accent-teal-700" />{choice}</label>)}</fieldset>
          {quizFeedback && <p role="status" className={`mt-3 text-sm font-semibold ${quizFeedback === 'correct' ? 'text-teal-700 dark:text-teal-300' : 'text-amber-700 dark:text-amber-300'}`}>{quizFeedback === 'correct' ? copy.correctAnswer : quizFeedback === 'wrong' ? copy.wrongAnswer : copy.chooseAnswer}</p>}
          <div className="mt-4 flex flex-wrap gap-2">
            {quizFeedback !== 'correct' && <button type="button" onClick={checkLessonAnswer} className="rounded-xl bg-teal-800 px-4 py-2 text-sm font-bold text-white hover:bg-teal-700">{copy.checkAnswer}</button>}
            {quizFeedback === 'correct' && lessonIndex < activeCourse.lessons.length - 1 && <button type="button" onClick={advanceLesson} className="rounded-xl bg-teal-800 px-4 py-2 text-sm font-bold text-white hover:bg-teal-700">{copy.nextLesson}<ArrowRight size={15} className="ml-1 inline" /></button>}
            {quizFeedback === 'correct' && lessonIndex === activeCourse.lessons.length - 1 && <p className="rounded-xl bg-teal-100 px-4 py-2 text-sm font-bold text-teal-900 dark:bg-teal-900 dark:text-teal-100">{copy.courseComplete}</p>}
          </div>
        </div>}
        <p className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-4 text-xs text-slate-500 dark:border-slate-800"><Lightbulb size={14} className="text-amber-500" />{copy.savedLearning}</p>
      </section>

      <div id="assessment" className="scroll-mt-24 grid gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(280px,0.65fr)]">
        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
            <div className="mb-4 flex items-center gap-2"><span className="grid h-9 w-9 place-items-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-950 dark:text-teal-300"><Target size={18} /></span><div><h2 className="text-lg font-bold">{copy.profileTitle}</h2><p className="text-xs text-slate-500">{locale === 'fr' ? 'Cela nous aide à adapter les conseils à votre situation.' : 'This helps tailor guidance to your situation.'}</p></div></div>
            <p className="mb-3 text-sm text-slate-600 dark:text-slate-300">{copy.profileQuestion}</p>
            <div className="flex flex-wrap gap-3">
              {(['informal', 'registered'] as const).map((type) => (
                <button key={type} type="button" onClick={() => updateAssessment((current) => ({ ...current, businessType: type }))} aria-pressed={assessment.businessType === type} className={`rounded-xl border px-4 py-2.5 text-left text-sm font-semibold transition ${assessment.businessType === type ? 'border-teal-700 bg-teal-50 text-teal-900 dark:bg-teal-950 dark:text-teal-100' : 'border-slate-200 hover:border-teal-300 dark:border-slate-700'}`}>
                  {copy[type]}
                </button>
              ))}
            </div>
          </section>

          <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
            <div>
              <div className="flex items-center justify-between gap-3"><h2 className="text-lg font-bold">{copy.assessmentTitle}</h2><span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800 dark:bg-teal-950 dark:text-teal-200">{answeredCount}/4</span></div>
              <p className="mt-1 text-sm text-slate-500">{copy.assessmentHelp}</p>
            </div>
            {domainIds.map((id) => (
              <fieldset key={id} className="rounded-xl border border-slate-100 p-4 dark:border-slate-800">
                <legend className="px-1 text-sm font-bold">{copy.domains[id].title}</legend>
                <p className="mb-3 text-sm text-slate-600 dark:text-slate-300">{copy.domains[id].question}</p>
                <div className="grid grid-cols-5 gap-2">
                  {copy.scale.map((label, index) => {
                    const score = index + 1;
                    const selected = assessment.scores[id] === score;
                    return (
                      <button key={score} type="button" onClick={() => updateAssessment((current) => ({ ...current, scores: { ...current.scores, [id]: score } }))} aria-pressed={selected} aria-label={`${score}/5: ${label}`} className={`rounded-lg border px-2 py-2 text-center transition ${selected ? 'border-teal-700 bg-teal-700 text-white' : 'border-slate-200 text-slate-600 hover:border-teal-400 dark:border-slate-700 dark:text-slate-300'}`}>
                        <span className="block text-sm font-bold">{score}</span>
                        <span className="mt-1 hidden text-[10px] leading-3 sm:block">{label}</span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            ))}
          </section>
        </div>

        <aside className="space-y-5">
          <section className="rounded-2xl bg-slate-900 p-5 text-white dark:bg-slate-950">
            <div className="flex items-center gap-2 text-sm font-semibold text-teal-200"><TrendingUp size={17} />{copy.scoreTitle}</div>
            <div className="mt-4 flex items-end gap-2">
              <span className="text-5xl font-black">{average ?? '—'}</span>
              <span className="pb-1 text-sm text-slate-300">{average !== null && copy.scoreUnit}</span>
            </div>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/15">
              <div className="h-full rounded-full bg-teal-400 transition-all" style={{ width: `${average ?? 0}%` }} />
            </div>
            <p className="mt-3 text-sm leading-5 text-slate-300">{scoreMessage}</p>
            {average !== null && <p className="mt-2 text-xs text-slate-400">{answeredCount}/4 {locale === 'fr' ? 'domaines évalués' : 'areas assessed'}</p>}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2"><ClipboardCheck size={18} className="text-teal-700" /><h2 className="text-lg font-bold">{copy.planTitle}</h2></div>
            {average === null ? <p className="mt-3 text-sm leading-6 text-slate-500">{copy.completeAssess}</p> : <>
              <p className="mt-2 text-sm leading-6 text-slate-500">{copy.planIntro}</p>
              {assessment.businessType === 'informal' && <div className="mt-4 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-900 dark:bg-amber-950 dark:text-amber-100">{copy.formalizeNote}</div>}
              <div className="mt-4 space-y-4">
                {priorityDomains.map((id, index) => (
                  <div key={id}>
                    <h3 className="mb-2 flex items-center gap-2 text-sm font-bold"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-teal-100 text-xs text-teal-900 dark:bg-teal-950 dark:text-teal-100">{index + 1}</span>{copy.domains[id].title}</h3>
                    <ul className="space-y-2">
                      {copy.actions[id].map((action, actionIndex) => {
                        const actionId = `${id}-${actionIndex}`;
                        const done = assessment.completedActions.includes(actionId);
                        return (
                          <li key={actionId}>
                            <label className={`flex cursor-pointer gap-2.5 rounded-lg border p-2.5 text-xs leading-5 ${done ? 'border-teal-200 bg-teal-50 text-teal-900 dark:border-teal-900 dark:bg-teal-950 dark:text-teal-100' : 'border-slate-100 text-slate-700 dark:border-slate-800 dark:text-slate-300'}`}>
                              <input type="checkbox" checked={done} onChange={() => toggleAction(actionId)} className="mt-1 accent-teal-700" />
                              <span>{action}</span>
                            </label>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            </>}
            <p className="mt-4 flex items-start gap-2 border-t border-slate-100 pt-4 text-xs leading-5 text-slate-500 dark:border-slate-800"><Lightbulb size={15} className="mt-0.5 shrink-0 text-amber-500" />{copy.saved}</p>
            {notice && <p role="status" className="mt-2 text-sm font-semibold text-teal-700 dark:text-teal-300">{notice}</p>}
          </section>
        </aside>
      </div>
      {average !== null && priorityDomains.every((id) => assessment.completedActions.filter((actionId) => actionId.startsWith(`${id}-`)).length === copy.actions[id].length) && <p className="flex items-center gap-2 rounded-xl bg-teal-50 p-4 text-sm font-semibold text-teal-900 dark:bg-teal-950 dark:text-teal-100"><Check size={16} />{copy.allComplete}<ArrowRight size={16} className="ml-auto" /></p>}
    </div>
  );
}
