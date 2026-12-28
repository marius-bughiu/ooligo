import type { LocaleCode } from "./config";

// The first phrase is also the visible match reason. Keep the vocabulary
// on the build side so a directory only ships its own translations.
type Task = "meeting-scheduling" | "email-marketing" | "churn-prediction" | "customer-health-scoring";

export const catalogTasks = {
  en: {
    "meeting-scheduling": ["Meeting scheduling", "Schedule meetings"],
    "email-marketing": ["Email marketing", "E-mail marketing"],
    "churn-prediction": ["Churn prediction", "Predict churn"],
    "customer-health-scoring": ["Customer health scoring", "Score customer health", "Customer health score"],
  },
  es: {
    "meeting-scheduling": ["Agendar reuniones", "Programar reuniones", "Programación de reuniones"],
    "email-marketing": ["Marketing por correo electrónico", "Marketing por email"],
    "churn-prediction": ["Predicción de abandono", "Predicción de churn"],
    "customer-health-scoring": ["Puntuación de salud del cliente", "Puntaje de salud del cliente"],
  },
  "pt-BR": {
    "meeting-scheduling": ["Agendamento de reuniões", "Agendar reuniões"],
    "email-marketing": ["E-mail marketing", "Marketing por e-mail"],
    "churn-prediction": ["Previsão de churn", "Previsão de cancelamento"],
    "customer-health-scoring": ["Pontuação de saúde do cliente", "Score de saúde do cliente"],
  },
  ja: {
    "meeting-scheduling": ["会議の日程調整", "会議日程調整", "ミーティングの日程調整"],
    "email-marketing": ["メールマーケティング"],
    "churn-prediction": ["解約予測", "チャーン予測"],
    "customer-health-scoring": ["顧客ヘルススコア", "顧客のヘルススコア", "ヘルススコアリング"],
  },
  fr: {
    "meeting-scheduling": ["Planification de réunions", "Planifier des réunions"],
    "email-marketing": ["Marketing par email", "Marketing par e-mail"],
    "churn-prediction": ["Prédiction du churn", "Prédiction de l’attrition"],
    "customer-health-scoring": ["Score de santé client", "Score de santé du client"],
  },
  de: {
    "meeting-scheduling": ["Meetings planen", "Meetingplanung", "Terminplanung für Meetings"],
    "email-marketing": ["E-Mail-Marketing"],
    "churn-prediction": ["Abwanderungsprognose", "Churn-Prognose"],
    "customer-health-scoring": ["Kundengesundheit bewerten", "Customer Health Score"],
  },
} satisfies Record<LocaleCode, Record<Task, [string, ...string[]]>>;
