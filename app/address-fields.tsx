"use client";

import { useId } from "react";
import {
  ADDRESS_MAX, STATES, addressMismatch, checkAddress, formatAddress, stateOfPostcode,
  type AddressErrors, type AddressField, type AddressParts,
} from "@/lib/address";
import { inputClass, labelClass } from "@/lib/config";

import { useLang } from "./lang";

/** v1.56.0 — the delivery address, one checked field per line. Used by
    checkout, the order page and the account page. `oldText` is an address
    from the old single box: shown to copy from, never split by guesswork. */
export function AddressFields({ value, onChange, errors, optional = false, oldText }: {
  value: AddressParts; onChange: (v: AddressParts) => void; errors: AddressErrors;
  optional?: boolean; oldText?: string | null;
}) {
  const id = useId();
  const { t } = useLang();
  const star = optional ? "" : " *";
  const usual = addressMismatch(value);
  const done = Object.keys(checkAddress(value)).length === 0;

  const set = (k: AddressField, raw: string): void => {
    const next: AddressParts = { ...value, [k]: raw };
    if (k === "postcode") {
      next.postcode = raw.replace(/\D/g, "").slice(0, 5);
      /* Fill the state in, unless the customer chose a different one. */
      const auto = stateOfPostcode(next.postcode);
      if (auto && (!value.state || value.state === stateOfPostcode(value.postcode))) next.state = auto;
    }
    if (k === "postcode" || k === "state") next.confirmed = false;
    onChange(next);
  };

  const field = (k: AddressField, label: string, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <div className={k === "postcode" || k === "city" ? "" : "col-span-2"}>
      <label className={labelClass} htmlFor={`${id}-${k}`}>{label}</label>
      <input id={`${id}-${k}`} className={`${inputClass} ${errors[k] ? "border-red-700" : ""}`} value={value[k]}
        maxLength={ADDRESS_MAX[k]} aria-invalid={Boolean(errors[k])} aria-describedby={errors[k] ? `${id}-${k}-e` : undefined}
        onChange={(e) => set(k, e.target.value)} {...props} />
      {errors[k] && <p id={`${id}-${k}-e`} className="mt-1 text-xs font-medium text-red-700">{errors[k]}</p>}
    </div>
  );

  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-sm font-semibold text-elfia-ink">{t("Alamat penghantaran", "Delivery address")}{optional ? t(" (pilihan)", " (optional)") : ""}</legend>
      {oldText && (
        <p className="mb-3 bg-elfia-cream px-3 py-2.5 text-xs leading-relaxed text-elfia-body">
          {t(<>Alamat anda disimpan sebagai <span className="font-semibold">{oldText}</span>. Sila isi semula baris demi baris di bawah.</>,
            <>Your address was saved as <span className="font-semibold">{oldText}</span>. Please enter it line by line below.</>)}
        </p>
      )}
      <div className="grid grid-cols-2 gap-x-3 gap-y-4">
        {field("unit", t(`No. rumah atau unit, bangunan${star}`, `House or unit number, building${star}`), { placeholder: t("cth. 08-01-02, Residensi Melati", "e.g. 08-01-02, Residensi Melati"), autoComplete: "address-line1" })}
        {field("street", t(`Jalan atau kampung${star}`, `Street or kampung${star}`), { placeholder: t("cth. Persiaran Melati 6", "e.g. Persiaran Melati 6"), autoComplete: "address-line2" })}
        {field("area", t("Taman atau kawasan (pilihan)", "Taman or area (optional)"), { placeholder: t("cth. Taman Melati", "e.g. Taman Melati"), autoComplete: "address-line3" })}
        {field("postcode", t(`Poskod${star}`, `Postcode${star}`), { inputMode: "numeric", placeholder: t("cth. 81000", "e.g. 81000"), autoComplete: "postal-code" })}
        {field("city", t(`Bandar atau pekan${star}`, `City or town${star}`), { placeholder: t("cth. Kulai", "e.g. Kulai"), autoComplete: "address-level2" })}
        <div className="col-span-2">
          <label className={labelClass} htmlFor={`${id}-state`}>{t("Negeri", "State")}{star}</label>
          <select id={`${id}-state`} className={`${inputClass} ${errors.state ? "border-red-700" : ""}`} value={value.state}
            autoComplete="address-level1" aria-invalid={Boolean(errors.state)} aria-describedby={errors.state ? `${id}-state-e` : undefined}
            onChange={(e) => set("state", e.target.value)}>
            <option value="">{t("Pilih negeri", "Choose a state")}</option>
            {STATES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          {errors.state && <p id={`${id}-state-e`} className="mt-1 text-xs font-medium text-red-700">{errors.state}</p>}
          {usual && (
            <label className="mt-2 flex items-start gap-2.5 bg-elfia-cream px-3 py-2.5 text-xs leading-relaxed text-elfia-body">
              <input type="checkbox" className="mt-0.5 h-4 w-4 accent-elfia-deep" checked={value.confirmed === true}
                onChange={(e) => onChange({ ...value, confirmed: e.target.checked })} />
              <span>{errors.state ? "" : t(`Poskod ${value.postcode} biasanya di ${usual}. `, `Postcode ${value.postcode} is usually in ${usual}. `)}{t(`Tandakan jika ${value.state} memang betul.`, `Tick if ${value.state} is right.`)}</span>
            </label>
          )}
        </div>
      </div>
      {done && (
        <div className="mt-4 border border-elfia-line bg-elfia-cream px-3 py-2.5 text-xs leading-relaxed text-elfia-body" data-testid="address-preview">
          <p className="font-semibold text-elfia-ink">{t("Label bungkusan anda akan tertulis", "Your parcel label will say")}</p>
          <p className="mt-1 break-words whitespace-pre-line">{formatAddress(value)}</p>
        </div>
      )}
    </fieldset>
  );
}

/** Put the cursor on the first field that needs fixing. */
export const focusFirstError = (form: HTMLElement | null): void => {
  setTimeout(() => form?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(), 50);
};
