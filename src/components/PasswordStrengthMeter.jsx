import React from "react";
import { Check, X } from "lucide-react";
import { getPasswordStrength } from "@/lib/authValidation";

const STRENGTH_BAR = ["bg-red-500", "bg-red-400", "bg-yellow-500", "bg-green-500", "bg-green-600"];
const STRENGTH_TEXT = ["text-red-600", "text-red-500", "text-yellow-600", "text-green-600", "text-green-700"];

const CRITERIA = [
  { key: "length", label: "حداقل ۸ کاراکتر" },
  { key: "lowercase", label: "حرف کوچک انگلیسی" },
  { key: "uppercase", label: "حرف بزرگ انگلیسی" },
  { key: "number", label: "عدد" },
  { key: "special", label: "نماد ویژه (@#…)" },
  { key: "noSpace", label: "بدون فاصله" },
  { key: "noPersonalData", label: "بدون اطلاعات شخصی" },
];

export default function PasswordStrengthMeter({ password, personalData = {} }) {
  const { score, label, checks } = getPasswordStrength(password, personalData);

  if (!password) return null;

  return (
    <div className="space-y-2" aria-live="polite">
      <div className="flex items-center gap-2">
        <div className="flex-1 flex gap-1">
          {[0, 1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
                i <= score ? STRENGTH_BAR[score] : "bg-muted"
              }`}
            />
          ))}
        </div>
        <span className={`text-xs font-medium shrink-0 transition-colors duration-300 ${STRENGTH_TEXT[score]}`}>
          {label}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-1">
        {CRITERIA.map((c) => (
          <div key={c.key} className="flex items-center gap-1 text-xs transition-colors duration-200">
            {checks[c.key] ? (
              <Check className="w-3 h-3 text-green-500 shrink-0" />
            ) : (
              <X className="w-3 h-3 text-muted-foreground shrink-0" />
            )}
            <span className={checks[c.key] ? "text-green-600" : "text-muted-foreground"}>{c.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}