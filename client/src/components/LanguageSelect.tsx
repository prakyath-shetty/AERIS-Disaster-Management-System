import { Globe2 } from "lucide-react";
import { useLanguage } from "../context/useLanguage";

export default function LanguageSelect() {
  const { language, setLanguage, t } = useLanguage();
  return (
    <label className="language-control" aria-label={t("language")}>
      <Globe2 size={15} aria-hidden="true" />
      <select
        className="language-select"
        value={language}
        onChange={(event) => setLanguage(event.target.value as "en" | "kn" | "hi")}
        aria-label={t("language")}
      >
        <option value="en">English</option>
        <option value="kn">ಕನ್ನಡ</option>
        <option value="hi">हिन्दी</option>
      </select>
    </label>
  );
}
