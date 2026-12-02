"use client";
import { createContext, useContext } from "react";
export const LanguageContext = createContext("en");
const dictionaries: Record<string, Record<string, string>> = {};
const loaders: Record<
  string,
  () => Promise<{ default: Record<string, string> }>
> = {
  zh: () => import("./locales/zh.json"),
  ru: () => import("./locales/ru.json"),
  es: () => import("./locales/es.json"),
  ar: () => import("./locales/ar.json"),
  fr: () => import("./locales/fr.json"),
};
export async function loadLocale(lang: string) {
  if (loaders[lang] && !dictionaries[lang])
    dictionaries[lang] = (await loaders[lang]()).default;
}
const aliases: Record<string, string> = {
  "Sort by": "Best Match",
  "Vehicle Overview": "Overview",
  "Vehicle Gallery": "Gallery",
  "Inquire About This Vehicle": "Interested in this vehicle?",
  "Frequently Asked Questions": "FAQ",
  "Additional information": "More Information",
  "Email Address": "Your Email",
  "Phone Number": "Your Phone",
  "Your Message": "Message",
  Vehicle: "Interested Vehicle",
  Company: "Company Name",
  Budget: "Budget (USD)",
  "All Questions": "All",
  "Share vehicle": "Share",
  "Featured Vehicles": "Featured Used Vehicles",
  "View all vehicles": "View All Inventory",
  "Contact Us": "Quick Contact",
  "Business Hours": "Business Hours",
  "Search name, OEM number...": "Search part name, OEM number...",
  "Clear filters": "Clear",
  "No vehicles found": "No vehicles found matching your criteria.",
};
const extra: Record<string, Record<string, string>> = {
  "Send an Inquiry": {
    zh: "发送询盘",
    ru: "Отправить запрос",
    es: "Enviar consulta",
    ar: "إرسال استفسار",
    fr: "Envoyer une demande",
  },
  "Load more": {
    zh: "加载更多",
    ru: "Загрузить ещё",
    es: "Cargar más",
    ar: "تحميل المزيد",
    fr: "Voir plus",
  },
  "No parts available": {
    zh: "暂无配件",
    ru: "Запчастей пока нет",
    es: "No hay repuestos",
    ar: "لا تتوفر قطع غيار",
    fr: "Aucune pièce disponible",
  },
  "Inquiry sent": {
    zh: "询盘已发送",
    ru: "Запрос отправлен",
    es: "Consulta enviada",
    ar: "تم إرسال الاستفسار",
    fr: "Demande envoyée",
  },
  "Sending…": {
    zh: "正在发送…",
    ru: "Отправка…",
    es: "Enviando…",
    ar: "جارٍ الإرسال…",
    fr: "Envoi…",
  },
  "Thank you! Your inquiry has been received. Our team will contact you shortly.":
    {
      zh: "谢谢！我们已收到您的询盘，团队将尽快与您联系。",
      ru: "Спасибо! Мы получили ваш запрос и скоро свяжемся с вами.",
      es: "¡Gracias! Hemos recibido su consulta y pronto le contactaremos.",
      ar: "شكراً! تم استلام استفسارك وسيتواصل معك فريقنا قريباً.",
      fr: "Merci ! Votre demande a été reçue. Notre équipe vous contactera prochainement.",
    },
  "Ready to find your next vehicle?": {
    zh: "准备好寻找您的下一辆车了吗？",
    ru: "Готовы найти свой автомобиль?",
    es: "¿Listo para encontrar su vehículo?",
    ar: "هل أنت مستعد للعثور على سيارتك؟",
    fr: "Prêt à trouver votre véhicule ?",
  },
  "Talk to our team for availability, pricing and shipping.": {
    zh: "联系我们，了解库存、报价和运输安排。",
    ru: "Свяжитесь с нами для уточнения наличия, цен и доставки.",
    es: "Contacte al equipo para disponibilidad, precios y envío.",
    ar: "تواصل معنا لمعرفة التوفر والأسعار والشحن.",
    fr: "Contactez-nous pour les disponibilités, tarifs et expédition.",
  },
  "Quality vehicles. Trusted partnerships.": {
    zh: "优质车辆，值得信赖的伙伴。",
    ru: "Качественные автомобили. Надёжное партнёрство.",
    es: "Vehículos de calidad. Socios de confianza.",
    ar: "سيارات عالية الجودة وشراكات موثوقة.",
    fr: "Des véhicules de qualité. Des partenaires fiables.",
  },
  "From China to the world.": {
    zh: "从中国，走向世界。",
    ru: "Из Китая — по всему миру.",
    es: "De China al mundo.",
    ar: "من الصين إلى العالم.",
    fr: "De la Chine au monde entier.",
  },
};
export function translator(lang: string) {
  return (text: string): string => {
    text = String(text ?? "");
    if (lang === "en") return text;
    const required = text.endsWith(" *");
    const base = required ? text.slice(0, -2) : text;
    const result =
      extra[base]?.[lang] ||
      dictionaries[lang]?.[base] ||
      dictionaries[lang]?.[aliases[base]] ||
      base;
    return result + (required ? " *" : "");
  };
}
export function useT() {
  return translator(useContext(LanguageContext));
}
